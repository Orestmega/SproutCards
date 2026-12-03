import Dexie from 'dexie';
import type { SyncRow } from '../core/sync';
import { AppDatabase } from '../db/db';
import { createRepo } from '../db/repo';
import type { AccountUser, SyncBackend } from './account';
import { META, syncOnce } from './engine';

/**
 * A server that behaves like `supabase/migrations/…_sync.sql`: one row per user, kind and id; an
 * update that is not newer is ignored; every accepted write gets the next number.
 */
function fakeServer() {
  let seq = 0;
  const rows = new Map<string, SyncRow & { user: string; seq: number }>();
  let pushes = 0;
  return {
    rows,
    get pushes() {
      return pushes;
    },
    backend(user: AccountUser): SyncBackend {
      return {
        async push(list) {
          pushes++;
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
            cursor: mine.length > 0 ? (mine[mine.length - 1]?.seq ?? cursor) : cursor,
          };
        },
      };
    },
  };
}

let count = 0;
const opened: Dexie[] = [];
function device() {
  const db = new AppDatabase(`engine-test-${++count}`);
  opened.push(db);
  const clock = { now: 1000 };
  return { db, clock, repo: createRepo(db, undefined, () => clock.now) };
}

afterEach(async () => {
  for (const db of opened.splice(0)) {
    db.close();
    await Dexie.delete(db.name);
  }
});

const me: AccountUser = { id: 'user-1', email: 'me@example.com' };
const deckInput = { name: 'Fruit', learningLang: 'en', translationLang: 'uk' };

describe('syncOnce', () => {
  it('a deck made on the phone appears on the laptop, and an edit there comes back', async () => {
    const server = fakeServer();
    const phone = device();
    const laptop = device();
    const deck = await phone.repo.createDeck(deckInput);
    await phone.repo.addCard(deck.id, { term: 'apple', translations: ['яблуко'] });

    expect(await syncOnce(phone.repo, server.backend(me), me, () => phone.clock.now)).toEqual({
      sent: 2,
      received: 0,
    });
    expect(await syncOnce(laptop.repo, server.backend(me), me, () => laptop.clock.now)).toEqual({
      sent: 0,
      received: 2,
    });
    expect((await laptop.repo.listDecks()).map((d) => d.name)).toEqual(['Fruit']);

    laptop.clock.now = 5000;
    await laptop.repo.updateDeck(deck.id, { name: 'Fruit and berries' });
    await syncOnce(laptop.repo, server.backend(me), me, () => laptop.clock.now);
    phone.clock.now = 6000;
    await syncOnce(phone.repo, server.backend(me), me, () => phone.clock.now);
    expect((await phone.repo.getDeck(deck.id))?.name).toBe('Fruit and berries');
  });

  it('a second round sends nothing new and takes nothing twice', async () => {
    const server = fakeServer();
    const phone = device();
    await phone.repo.createDeck(deckInput);
    // a little later (a change made in the very millisecond a round starts is sent again, to be safe)
    phone.clock.now = 1500;
    await syncOnce(phone.repo, server.backend(me), me, () => phone.clock.now);
    phone.clock.now = 2000;
    expect(await syncOnce(phone.repo, server.backend(me), me, () => phone.clock.now)).toEqual({
      sent: 0,
      received: 0,
    });
    expect(server.pushes).toBe(1); // nothing to send: no request at all
    expect(await phone.repo.getMeta(META.lastSync)).toBe(2000);
  });

  it('another account on the same device starts from the beginning and gets the decks of this device', async () => {
    const server = fakeServer();
    const phone = device();
    await phone.repo.createDeck(deckInput);
    await syncOnce(phone.repo, server.backend(me), me, () => phone.clock.now);
    const other: AccountUser = { id: 'user-2', email: 'other@example.com' };
    phone.clock.now = 3000;
    expect(
      await syncOnce(phone.repo, server.backend(other), other, () => phone.clock.now),
    ).toMatchObject({
      sent: 1,
    });
    // the accounts do not see each other's rows
    expect([...server.rows.values()].filter((r) => r.user === 'user-2')).toHaveLength(1);
    expect([...server.rows.values()].filter((r) => r.user === 'user-1')).toHaveLength(1);
  });

  it('many answers travel in pages', async () => {
    const server = fakeServer();
    const phone = device();
    const laptop = device();
    const log = {
      at: 1,
      cardId: 'c',
      deckId: 'd',
      direction: 'forward' as const,
      mode: 'flip' as const,
      result: 'correct' as const,
    };
    await phone.repo.saveSession(
      [],
      Array.from({ length: 1201 }, () => log),
    );
    await syncOnce(phone.repo, server.backend(me), me, () => phone.clock.now);
    expect(
      await syncOnce(laptop.repo, server.backend(me), me, () => laptop.clock.now),
    ).toMatchObject({
      received: 1201,
    });
    expect(await laptop.db.reviewLogs.count()).toBe(1201);
  });

  it('a failed push keeps the changes for the next round', async () => {
    const server = fakeServer();
    const phone = device();
    await phone.repo.createDeck(deckInput);
    const broken: SyncBackend = {
      push: () => Promise.reject(new Error('offline')),
      pull: () => Promise.reject(new Error('offline')),
    };
    await expect(syncOnce(phone.repo, broken, me)).rejects.toThrow('offline');
    expect(await syncOnce(phone.repo, server.backend(me), me, () => phone.clock.now)).toMatchObject(
      {
        sent: 1,
      },
    );
  });
});
