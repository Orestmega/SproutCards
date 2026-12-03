import Dexie from 'dexie';
import { DEFAULT_SETTINGS } from '../core/types';
import { AppDatabase } from './db';
import { createRepo } from './repo';

let count = 0;
const opened: Dexie[] = [];

/** A device: its own database and a clock that only moves when told. */
function device(start = 1000) {
  const db = new AppDatabase(`sync-test-${++count}`);
  opened.push(db);
  const clock = { now: start };
  const repo = createRepo(db, undefined, () => clock.now);
  return { db, repo, clock };
}

afterEach(async () => {
  for (const db of opened.splice(0)) {
    db.close();
    await Dexie.delete(db.name);
  }
});

const deckInput = { name: 'Fruit', learningLang: 'en', translationLang: 'uk' };

describe('the database upgrade for sync (version 1 to 2)', () => {
  it('keeps every record and gives it a change time; answers get their own id', async () => {
    const name = `sync-upgrade-${++count}`;
    // a database as the app stored it before sync (version 1, no change times)
    const old = new Dexie(name);
    old.version(1).stores({
      decks: 'id, createdAt',
      cards: 'id, deckId',
      progress: 'id, cardId, deckId, dueAt, [deckId+direction]',
      reviewLogs: '++id, at, cardId, deckId',
      settings: 'id',
    });
    await old
      .table('decks')
      .add({ id: 'd', name: 'Old', learningLang: 'en', translationLang: 'uk', createdAt: 10 });
    await old.table('cards').add({
      id: 'c',
      deckId: 'd',
      term: 'a',
      translations: ['б'],
      examples: [],
      reviewed: true,
      createdAt: 20,
    });
    await old.table('progress').add({
      id: 'c:forward',
      cardId: 'c',
      deckId: 'd',
      direction: 'forward',
      reps: 1,
      intervalDays: 1,
      dueAt: 99,
      lapses: 0,
      lastReviewedAt: 30,
    });
    await old.table('reviewLogs').bulkAdd([
      { at: 40, cardId: 'c', deckId: 'd', direction: 'forward', mode: 'learn', result: 'correct' },
      { at: 41, cardId: 'c', deckId: 'd', direction: 'forward', mode: 'learn', result: 'correct' },
    ]);
    old.close();

    const db = new AppDatabase(name);
    opened.push(db);
    expect(await db.decks.get('d')).toMatchObject({ name: 'Old', updatedAt: 10 });
    expect(await db.cards.get('c')).toMatchObject({ term: 'a', updatedAt: 20 });
    expect(await db.progress.get('c:forward')).toMatchObject({ reps: 1, updatedAt: 30 });
    const logs = await db.reviewLogs.toArray();
    expect(logs.map((l) => l.updatedAt)).toEqual([40, 41]);
    expect(new Set(logs.map((l) => l.uid)).size).toBe(2); // each answer its own id
    expect(await db.deletions.count()).toBe(0);
  });
});

describe('sync between two devices', () => {
  it('everything made on one device arrives on the other, and twice is the same as once', async () => {
    const a = device();
    const b = device();
    const deck = await a.repo.createDeck(deckInput);
    const card = await a.repo.addCard(deck.id, { term: 'apple', translations: ['яблуко'] });
    await a.repo.saveSession(
      [
        {
          id: `${card.id}:forward`,
          cardId: card.id,
          deckId: deck.id,
          direction: 'forward',
          reps: 1,
          intervalDays: 1,
          dueAt: 5000,
          lapses: 0,
          lastReviewedAt: 1000,
        },
      ],
      [
        {
          at: 1000,
          cardId: card.id,
          deckId: deck.id,
          direction: 'forward',
          mode: 'learn',
          result: 'correct',
        },
      ],
    );
    await a.repo.saveSettings({ ...DEFAULT_SETTINGS, dailyGoal: 40 });

    const rows = await a.repo.syncChanges(0);
    expect(rows.map((r) => r.kind).sort()).toEqual(['card', 'deck', 'log', 'progress', 'settings']);
    // the local row number of an answer stays on its device
    expect(rows.find((r) => r.kind === 'log')?.data).not.toHaveProperty('id');

    expect(await b.repo.applySyncRows(rows)).toEqual({ changed: 5, skipped: 0 });
    expect(await b.repo.applySyncRows(rows)).toEqual({ changed: 0, skipped: 5 });
    expect(await b.repo.listDecks()).toEqual([
      expect.objectContaining({ id: deck.id, name: 'Fruit' }),
    ]);
    expect(await b.repo.listCards(deck.id)).toEqual([expect.objectContaining({ term: 'apple' })]);
    expect(await b.repo.listProgress(deck.id)).toHaveLength(1);
    expect(await b.db.reviewLogs.count()).toBe(1);
    expect((await b.repo.getSettings()).dailyGoal).toBe(40);
  });

  it('answers given on both devices add up; none is counted twice', async () => {
    const a = device();
    const b = device();
    const log = {
      at: 1,
      cardId: 'c',
      deckId: 'd',
      direction: 'forward' as const,
      mode: 'flip' as const,
      result: 'correct' as const,
    };
    await a.repo.saveSession([], [log, log]);
    await b.repo.saveSession([], [log]);
    await b.repo.applySyncRows(await a.repo.syncChanges(0));
    await a.repo.applySyncRows(await b.repo.syncChanges(0));
    await b.repo.applySyncRows(await a.repo.syncChanges(0));
    expect(await a.db.reviewLogs.count()).toBe(3);
    expect(await b.db.reviewLogs.count()).toBe(3);
  });

  it('the later edit of the same card wins on both devices', async () => {
    const a = device(1000);
    const b = device(1000);
    const deck = await a.repo.createDeck(deckInput);
    const card = await a.repo.addCard(deck.id, { term: 'apple', translations: ['яблуко'] });
    await b.repo.applySyncRows(await a.repo.syncChanges(0));

    a.clock.now = 2000;
    await a.repo.updateCard(card.id, { term: 'apple', translations: ['яблуко', 'яблучко'] });
    b.clock.now = 3000; // later
    await b.repo.updateCard(card.id, { term: 'apple', translations: ['яблуко (фрукт)'] });

    const fromA = await a.repo.syncChanges(1500);
    const fromB = await b.repo.syncChanges(1500);
    await a.repo.applySyncRows(fromB);
    await b.repo.applySyncRows(fromA);
    expect((await a.repo.getCard(card.id))?.translations).toEqual(['яблуко (фрукт)']);
    expect((await b.repo.getCard(card.id))?.translations).toEqual(['яблуко (фрукт)']);
  });

  it('a deleted deck disappears with its cards on the other device and does not come back', async () => {
    const a = device(1000);
    const b = device(1000);
    const deck = await a.repo.createDeck(deckInput);
    const card = await a.repo.addCard(deck.id, { term: 'apple', translations: ['яблуко'] });
    const before = await a.repo.syncChanges(0);
    await b.repo.applySyncRows(before);

    a.clock.now = 2000;
    await a.repo.deleteDeck(deck.id);
    const deletion = await a.repo.syncChanges(1500);
    expect(deletion.every((r) => r.deleted)).toBe(true);
    await b.repo.applySyncRows(deletion);
    expect(await b.repo.listDecks()).toEqual([]);
    expect(await b.repo.getCard(card.id)).toBeUndefined();

    // an old copy arriving late (from a third device) is older than the deletion: skipped
    expect(await b.repo.applySyncRows(before)).toMatchObject({ changed: 0 });
    expect(await b.repo.listDecks()).toEqual([]);
  });

  it('only what changed after the last sync is sent', async () => {
    const a = device(1000);
    await a.repo.createDeck(deckInput);
    a.clock.now = 2000;
    await a.repo.createDeck({ ...deckInput, name: 'Animals' });
    const rows = await a.repo.syncChanges(1500);
    expect(rows.map((r) => r.data?.name)).toEqual(['Animals']);
  });

  it('rows that are not records of this app are dropped, the good ones still stored', async () => {
    const b = device();
    const good = {
      kind: 'deck',
      id: 'd1',
      data: { id: 'd1', ...deckInput, createdAt: 1 },
      updatedAt: 5,
      deleted: false,
    };
    const result = await b.repo.applySyncRows([
      good,
      { ...good, id: 'd2' }, // data for another id
      { kind: 'deck', id: 'd3', data: { id: 'd3' }, updatedAt: 5, deleted: false }, // no name
      { kind: 'user', id: 'x', data: {}, updatedAt: 5, deleted: false },
      'nonsense',
    ]);
    expect(result).toEqual({ changed: 1, skipped: 0 });
    expect((await b.repo.listDecks()).map((d) => d.id)).toEqual(['d1']);
  });
});
