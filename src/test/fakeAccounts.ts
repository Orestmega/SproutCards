// Test helpers: an account service in memory (accounts, sync storage, shared decks of the community).
import type { SharedDeck, SharedDeckSummary } from '../core/community';
import type { SyncRow } from '../core/sync';
import { AccountError } from '../sync/account';
import type { AccountClient, AccountEvent, AccountUser, OAuthProvider } from '../sync/account';

/** An account service in memory: users must confirm their email; a server keeps rows per user. */
export function fakeAccounts(providers: OAuthProvider[] = []) {
  const users = new Map<string, { id: string; password: string; confirmed: boolean }>();
  const rows = new Map<string, SyncRow & { user: string; seq: number }>();
  const resets: string[] = [];
  const oauth: OAuthProvider[] = [];
  let seq = 0;
  let current: AccountUser | null = null;
  // the community: shared decks of every user, likes per user
  type Stored = SharedDeck & { sourceDeckId: string };
  const shared = new Map<string, Stored>();
  const likes = new Set<string>(); // `${userId}|${deckId}`
  let created = 0;
  const listeners = new Set<(event: AccountEvent, user: AccountUser | null) => void>();
  const emit = (event: AccountEvent) => listeners.forEach((l) => l(event, current));

  const client: AccountClient = {
    current: async () => current,
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async signUp(email, password) {
      if (!users.has(email)) {
        users.set(email, { id: `u-${users.size + 1}`, password, confirmed: false });
      }
      return { needsConfirmation: true };
    },
    async signIn(email, password) {
      const user = users.get(email);
      if (!user || user.password !== password) throw new AccountError('invalidCredentials');
      if (!user.confirmed) throw new AccountError('emailNotConfirmed');
      current = { id: user.id, email };
      emit('signedIn');
    },
    providers: async () => providers,
    async signInWith(provider) {
      oauth.push(provider);
    },
    async signOut() {
      current = null;
      emit('signedOut');
    },
    async sendPasswordReset(email) {
      resets.push(email);
    },
    async setPassword(password) {
      const user = current && users.get(current.email);
      if (user) user.password = password;
    },
    async deleteAccount() {
      if (!current) return;
      const id = current.id;
      users.delete(current.email);
      for (const [key, row] of rows) if (row.user === id) rows.delete(key);
      // as on the server: the shared decks of the account go with it
      for (const [key, deck] of shared) if (deck.ownerId === id) shared.delete(key);
      current = null;
      emit('signedOut');
    },
    community(user) {
      const summary = ({ cards: _c, sourceDeckId: _s, ...rest }: Stored): SharedDeckSummary => rest;
      const words = (d: Stored) =>
        [d.name, d.description, ...d.cards.map((c) => c.term)].join(' ').toLowerCase().split(/\s+/);
      return {
        async list({ sort, search, learningLang, cursor, limit }) {
          const wanted = search ? search.split(' & ').map((w) => w.replace(':*', '')) : [];
          return [...shared.values()]
            .filter((d) => !learningLang || d.learningLang === learningLang)
            .filter((d) => wanted.every((w) => words(d).some((x) => x.startsWith(w))))
            .sort((a, b) =>
              sort === 'popular'
                ? b.likes - a.likes || b.id.localeCompare(a.id)
                : b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
            )
            .filter((d) => {
              if (!cursor) return true;
              if (cursor.sort === 'popular') {
                return d.likes < cursor.likes || (d.likes === cursor.likes && d.id < cursor.id);
              }
              return (
                d.createdAt < cursor.createdAt ||
                (d.createdAt === cursor.createdAt && d.id < cursor.id)
              );
            })
            .slice(0, limit)
            .map(summary);
        },
        async get(id) {
          const found = shared.get(id);
          if (!found) return null;
          const { sourceDeckId: _s, ...deck } = found;
          return deck;
        },
        async likedAmong(ids) {
          return new Set(ids.filter((id) => likes.has(`${user.id}|${id}`)));
        },
        async like(id) {
          const key = `${user.id}|${id}`;
          const deck = shared.get(id);
          if (!deck || likes.has(key)) return;
          likes.add(key);
          deck.likes++;
        },
        async unlike(id) {
          const key = `${user.id}|${id}`;
          const deck = shared.get(id);
          if (!deck || !likes.delete(key)) return;
          deck.likes--;
        },
        async mine() {
          return [...shared.values()]
            .filter((d) => d.ownerId === user.id)
            .map((d) => ({ id: d.id, sourceDeckId: d.sourceDeckId, likes: d.likes }));
        },
        async publish(publication, author) {
          const existing = [...shared.values()].find(
            (d) => d.ownerId === user.id && d.sourceDeckId === publication.sourceDeckId,
          );
          const id = existing?.id ?? `shared-${String(++created).padStart(3, '0')}`;
          shared.set(id, {
            id,
            ownerId: user.id,
            author,
            sourceDeckId: publication.sourceDeckId,
            name: publication.name,
            description: publication.description,
            learningLang: publication.learningLang,
            translationLang: publication.translationLang,
            cardCount: publication.cards.length,
            cards: publication.cards,
            likes: existing?.likes ?? 0,
            createdAt:
              existing?.createdAt ?? `2026-12-04T10:00:${String(created).padStart(2, '0')}Z`,
          });
          return id;
        },
        async unpublish(id) {
          if (shared.get(id)?.ownerId === user.id) shared.delete(id);
        },
      };
    },
    backend(user) {
      return {
        async push(list) {
          for (const row of list) {
            const key = `${user.id}|${row.kind}|${row.id}`;
            const stored = rows.get(key);
            if (stored && row.updatedAt <= stored.updatedAt) continue;
            rows.set(key, { ...row, user: user.id, seq: ++seq });
          }
        },
        async pull(cursor, limit) {
          const mine = [...rows.values()]
            .filter((r) => r.user === user.id && r.seq > cursor)
            .sort((a, b) => a.seq - b.seq)
            .slice(0, limit);
          return {
            rows: mine.map(({ user: _u, seq: _s, ...row }) => row),
            cursor: mine.at(-1)?.seq ?? cursor,
          };
        },
      };
    },
  };
  return {
    client,
    rows,
    shared,
    resets,
    oauth,
    /** A confirmed account, as if made earlier. */
    async existing(email = 'me@example.com', password = 'longenough') {
      await client.signUp(email, password);
      const user = users.get(email);
      if (user) user.confirmed = true;
    },
    confirm(email: string) {
      const user = users.get(email);
      if (user) user.confirmed = true;
    },
    /** As if the user opened the link of a password reset email. */
    comeBackFromResetEmail(email: string) {
      const user = users.get(email);
      if (!user) return;
      current = { id: user.id, email };
      emit('recovery');
    },
  };
}
