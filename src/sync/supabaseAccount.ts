/**
 * The account service on Supabase. Loaded on demand (a separate chunk), so people without an account
 * never download it. The server side is `supabase/migrations/` (one table, owner-only access).
 */
import { createClient } from '@supabase/supabase-js';
import type { AuthError, Session, User } from '@supabase/supabase-js';
import { parseDeck, parseSummary } from '../core/community';
import type { SharedDeckSummary } from '../core/community';
import type { SyncRow } from '../core/sync';
import { AccountError } from './account';
import { OAUTH_PROVIDERS } from './account';
import type {
  AccountClient,
  AccountErrorCode,
  AccountEvent,
  AccountUser,
  OAuthProvider,
} from './account';

/** Where the session is kept in localStorage (also read by `hasSavedSession`). */
export const AUTH_STORAGE_KEY = 'sproutcards.auth';

/** Rows per request in both directions (keeps every request small). */
const CHUNK = 500;

interface RecordRow {
  kind: SyncRow['kind'];
  id: string;
  data: Record<string, unknown> | null;
  updated_at: number;
  deleted: boolean;
  seq: number;
}

function toUser(user: User | null | undefined): AccountUser | null {
  return user ? { id: user.id, email: user.email ?? '' } : null;
}

/** Translates Supabase's errors into the few cases the screens explain. */
function toAccountError(
  error: AuthError | Error | { message: string; code?: string },
): AccountError {
  const code = 'code' in error ? String(error.code ?? '') : '';
  const status = 'status' in error ? Number(error.status) : undefined;
  let kind: AccountErrorCode = 'unknown';
  if (code === 'invalid_credentials') kind = 'invalidCredentials';
  else if (code === 'P0001' && /too many shared decks/.test(error.message)) kind = 'limit';
  else if (code === 'email_not_confirmed') kind = 'emailNotConfirmed';
  else if (code === 'weak_password') kind = 'weakPassword';
  else if (code.startsWith('over_') || status === 429) kind = 'rateLimited';
  else if (
    (error as Error).name === 'AuthRetryableFetchError' ||
    status === 0 ||
    /fetch/i.test(error.message)
  )
    kind = 'network';
  return new AccountError(kind, error.message);
}

/** The address the emails bring the user back to: this app, without query or hash. */
function appUrl(): string {
  return `${location.origin}${location.pathname}`;
}

export function createSupabaseAccount(url: string, key: string): AccountClient {
  const supabase = createClient(url, key, {
    auth: {
      // the code comes back in the query string (?code=…), which the hash router leaves alone
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: AUTH_STORAGE_KEY,
    },
  });

  const fail = (error: AuthError | null) => {
    if (error) throw toAccountError(error);
  };

  return {
    async current() {
      const { data, error } = await supabase.auth.getSession();
      fail(error);
      return toUser(data.session?.user);
    },

    onChange(listener) {
      const { data } = supabase.auth.onAuthStateChange((event, session: Session | null) => {
        const map: Partial<Record<string, AccountEvent>> = {
          SIGNED_IN: 'signedIn',
          INITIAL_SESSION: session ? 'signedIn' : undefined,
          SIGNED_OUT: 'signedOut',
          PASSWORD_RECOVERY: 'recovery',
          USER_UPDATED: 'updated',
        };
        const mapped = map[event];
        // let Supabase finish its own work first (calling it from inside this listener can lock up)
        if (mapped) setTimeout(() => listener(mapped, toUser(session?.user)), 0);
      });
      return () => data.subscription.unsubscribe();
    },

    async signUp(email, password) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: appUrl() },
      });
      fail(error);
      // with email confirmation on there is no session yet; an address that already has an account
      // gets the same answer (Supabase does not tell who is registered)
      return { needsConfirmation: !data.session };
    },

    async signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      fail(error);
    },

    async providers() {
      try {
        // the public settings of the project say which sign-in services are switched on
        const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
        if (!response.ok) return [];
        const settings = (await response.json()) as { external?: Record<string, boolean> };
        return OAUTH_PROVIDERS.filter((p): p is OAuthProvider => settings.external?.[p] === true);
      } catch {
        return []; // offline: only email and password
      }
    },

    async signInWith(provider) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: appUrl() },
      });
      fail(error);
    },

    async signOut() {
      // only this device: other devices stay signed in
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      fail(error);
    },

    async sendPasswordReset(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: appUrl(),
      });
      fail(error);
    },

    async setPassword(password) {
      const { error } = await supabase.auth.updateUser({ password });
      fail(error);
    },

    async deleteAccount() {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) throw toAccountError(error);
      await supabase.auth.signOut({ scope: 'local' });
    },

    community(user) {
      /** The columns of a list row (not the cards: they are read only when a deck is opened). */
      const LIST = `id,owner_id,name,description,learning_lang,translation_lang,card_count,likes_count,created_at,profiles(display_name)`;
      return {
        async list({ sort, search, learningLang, cursor, limit }) {
          let query = supabase.from('shared_decks').select(LIST);
          if (search) query = query.textSearch('search', search, { config: 'simple' });
          if (learningLang) query = query.eq('learning_lang', learningLang);
          // keyset pages: rows after the cursor in the sort order (likes or time, then id)
          if (cursor?.sort === 'popular') {
            query = query.or(
              `likes_count.lt.${cursor.likes},and(likes_count.eq.${cursor.likes},id.lt.${cursor.id})`,
            );
          } else if (cursor?.sort === 'new') {
            const at = `"${cursor.createdAt}"`;
            query = query.or(`created_at.lt.${at},and(created_at.eq.${at},id.lt.${cursor.id})`);
          }
          query =
            sort === 'popular'
              ? query.order('likes_count', { ascending: false }).order('id', { ascending: false })
              : query.order('created_at', { ascending: false }).order('id', { ascending: false });
          const { data, error } = await query.limit(limit);
          if (error) throw toAccountError(error);
          return ((data ?? []) as unknown[])
            .map(parseSummary)
            .filter((d): d is SharedDeckSummary => d !== null);
        },

        async get(id) {
          const { data, error } = await supabase
            .from('shared_decks')
            .select(`${LIST},cards`)
            .eq('id', id)
            .maybeSingle();
          if (error) throw toAccountError(error);
          return data ? parseDeck(data) : null;
        },

        async likedAmong(ids) {
          if (ids.length === 0) return new Set();
          const { data, error } = await supabase
            .from('deck_likes')
            .select('deck_id')
            .in('deck_id', [...ids]);
          if (error) throw toAccountError(error);
          return new Set(((data ?? []) as { deck_id: string }[]).map((r) => r.deck_id));
        },

        async like(id) {
          const { error } = await supabase.from('deck_likes').insert({ deck_id: id });
          // liked already (two taps, two devices): that is fine
          if (error && error.code !== '23505') throw toAccountError(error);
        },

        async unlike(id) {
          const { error } = await supabase
            .from('deck_likes')
            .delete()
            .eq('deck_id', id)
            .eq('user_id', user.id);
          if (error) throw toAccountError(error);
        },

        async mine() {
          const { data, error } = await supabase
            .from('shared_decks')
            .select('id,source_deck_id,likes_count')
            .eq('owner_id', user.id);
          if (error) throw toAccountError(error);
          return (
            (data ?? []) as { id: string; source_deck_id: string; likes_count: number }[]
          ).map((r) => ({ id: r.id, sourceDeckId: r.source_deck_id, likes: r.likes_count }));
        },

        async publish(publication, author) {
          // the author's public name first (a shared deck belongs to a profile)
          const profile = await supabase
            .from('profiles')
            .upsert({ id: user.id, display_name: author }, { onConflict: 'id' });
          if (profile.error) throw toAccountError(profile.error);
          const { data, error } = await supabase
            .from('shared_decks')
            .upsert(
              {
                source_deck_id: publication.sourceDeckId,
                name: publication.name,
                description: publication.description,
                learning_lang: publication.learningLang,
                translation_lang: publication.translationLang,
                card_count: publication.cards.length,
                cards: publication.cards,
              },
              { onConflict: 'owner_id,source_deck_id' },
            )
            .select('id')
            .single();
          if (error) throw toAccountError(error);
          return (data as { id: string }).id;
        },

        async unpublish(id) {
          const { error } = await supabase.from('shared_decks').delete().eq('id', id);
          if (error) throw toAccountError(error);
        },
      };
    },

    backend(user) {
      return {
        async push(rows) {
          for (let i = 0; i < rows.length; i += CHUNK) {
            const chunk = rows.slice(i, i + CHUNK).map((row) => ({
              user_id: user.id,
              kind: row.kind,
              id: row.id,
              data: row.deleted ? null : row.data,
              updated_at: Math.round(row.updatedAt),
              deleted: row.deleted,
            }));
            // an older change is ignored by the server (trigger), so a plain upsert is safe
            const { error } = await supabase
              .from('sync_records')
              .upsert(chunk, { onConflict: 'user_id,kind,id' });
            if (error) throw toAccountError(error);
          }
        },

        async pull(cursor, limit) {
          const { data, error } = await supabase
            .from('sync_records')
            .select('kind,id,data,updated_at,deleted,seq')
            .gt('seq', cursor)
            .order('seq', { ascending: true })
            .limit(Math.min(limit, CHUNK));
          if (error) throw toAccountError(error);
          const list = (data ?? []) as RecordRow[];
          return {
            rows: list.map((r) => ({
              kind: r.kind,
              id: r.id,
              data: r.data,
              updatedAt: Number(r.updated_at),
              deleted: r.deleted,
            })),
            cursor: list.length > 0 ? Number(list[list.length - 1]?.seq) : cursor,
          };
        },
      };
    },
  };
}
