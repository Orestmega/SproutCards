// Storage operations. Every multi-table change runs in one transaction, so a failure leaves the
// data as it was (no half-deleted decks, no half-imported files).

import type { DeckBundle } from '../core/exchange';
import { remapBundleIds } from '../core/exchange';
import type { IdFactory } from '../core/id';
import { newId } from '../core/id';
import type {
  Card,
  Deck,
  Direction,
  Example,
  Progress,
  ReviewLog,
  Settings,
  UiLanguage,
} from '../core/types';
import { DEFAULT_SETTINGS } from '../core/types';
import { growthCounts } from '../core/garden';
import type { GrowthCounts } from '../core/garden';
import { isSyncRow, planPull, recordRow, deletionRow, tombstone, tombstoneId } from '../core/sync';
import type { LocalStamp, SyncKind, SyncRow, Tombstone } from '../core/sync';
import type { AppDatabase } from './db';

export interface NewDeck {
  name: string;
  learningLang: string;
  translationLang: string;
  description?: string;
  source?: string;
}

export interface DeckSummary {
  deck: Deck;
  cardCount: number;
  dueCount: number;
  /** How many words are at each stage of growth. */
  growth: GrowthCounts;
}

/** Raw numbers for the statistics screen; the arithmetic itself lives in `core/stats.ts`. */
export interface StatsSnapshot {
  decks: Deck[];
  /** Card ids of every deck. */
  cardIdsByDeck: Record<string, string[]>;
  progress: Progress[];
  /** Review log entries since the requested time. */
  logs: ReviewLog[];
  /** All reviews ever made (including those older than `logs`). */
  totalReviews: number;
}

export interface NewCard {
  term: string;
  translations: string[];
  examples?: Example[];
  notes?: string;
  reviewed?: boolean;
}

/** Trims text and removes empty translations; throws on content that could not be studied. */
function cleanCard(input: NewCard): Omit<Card, 'id' | 'deckId' | 'createdAt'> {
  const term = input.term.trim();
  const translations = input.translations.map((t) => t.trim()).filter((t) => t !== '');
  if (term === '') throw new Error('A card needs a term');
  if (translations.length === 0) throw new Error('A card needs at least one translation');
  const card: Omit<Card, 'id' | 'deckId' | 'createdAt'> = {
    term,
    translations,
    examples: (input.examples ?? []).filter((e) => e.text.trim() !== ''),
    reviewed: input.reviewed ?? true, // cards typed by the user themselves are verified by definition
  };
  const notes = input.notes?.trim();
  if (notes) card.notes = notes;
  return card;
}

export function createRepo(
  db: AppDatabase,
  makeId: IdFactory = newId,
  now: () => number = Date.now,
) {
  return {
    // ---- decks ----
    async createDeck(input: NewDeck): Promise<Deck> {
      const name = input.name.trim();
      if (name === '') throw new Error('A deck needs a name');
      const at = now();
      const deck: Deck = { ...input, name, id: makeId(), createdAt: at, updatedAt: at };
      await db.decks.add(deck);
      return deck;
    },

    /**
     * Catalog decks added before decks kept their names in every language: take them from the catalog
     * index now (only decks still without them; a renamed deck keeps its own name anyway).
     */
    async fillCatalogNames(
      entries: readonly { id: string; title: Partial<Record<UiLanguage, string>> }[],
    ): Promise<number> {
      const byId = new Map(entries.map((e) => [e.id, e.title]));
      const decks = (await db.decks.toArray()).filter((d) => d.catalogId && !d.names);
      for (const deck of decks) {
        const title = byId.get(deck.catalogId as string);
        if (title) await db.decks.update(deck.id, { names: { ...title }, updatedAt: now() });
      }
      return decks.length;
    },

    /** Whether some catalog deck still has no names in every language (then the index is worth reading). */
    async needsCatalogNames(): Promise<boolean> {
      return (await db.decks.toArray()).some((d) => d.catalogId && !d.names);
    },

    async updateDeck(id: string, changes: Partial<NewDeck>): Promise<void> {
      if (changes.name !== undefined && changes.name.trim() === '') {
        throw new Error('A deck needs a name');
      }
      const updated = await db.decks.update(id, { ...changes, updatedAt: now() });
      if (updated === 0) throw new Error(`Deck ${id} not found`);
    },

    listDecks(): Promise<Deck[]> {
      return db.decks.orderBy('createdAt').toArray();
    },

    getDeck(id: string): Promise<Deck | undefined> {
      return db.decks.get(id);
    },

    /**
     * Deletes a deck with its cards, progress and review history, all or nothing. Every deleted record
     * leaves a tombstone, so the deletion reaches the other devices too (sync).
     */
    async deleteDeck(id: string): Promise<void> {
      const tables = [db.decks, db.cards, db.progress, db.reviewLogs, db.deletions];
      await db.transaction('rw', tables, async () => {
        const at = now();
        const [cardIds, progressIds, logs] = await Promise.all([
          db.cards.where('deckId').equals(id).primaryKeys(),
          db.progress.where('deckId').equals(id).primaryKeys(),
          db.reviewLogs.where('deckId').equals(id).toArray(),
        ]);
        await db.deletions.bulkPut([
          tombstone('deck', id, at),
          ...cardIds.map((cardId) => tombstone('card', cardId, at)),
          ...progressIds.map((progressId) => tombstone('progress', progressId, at)),
          ...logs.flatMap((log) => (log.uid ? [tombstone('log', log.uid, at)] : [])),
        ]);
        await db.cards.where('deckId').equals(id).delete();
        await db.progress.where('deckId').equals(id).delete();
        await db.reviewLogs.where('deckId').equals(id).delete();
        await db.decks.delete(id);
      });
    },

    // ---- cards ----
    async addCard(deckId: string, input: NewCard): Promise<Card> {
      if (!(await db.decks.get(deckId))) throw new Error(`Deck ${deckId} not found`);
      const at = now();
      const card: Card = {
        ...cleanCard(input),
        id: makeId(),
        deckId,
        createdAt: at,
        updatedAt: at,
      };
      await db.cards.add(card);
      return card;
    },

    /** Several cards at once: all of them are added, or none. */
    async addNewCards(deckId: string, inputs: readonly NewCard[]): Promise<void> {
      await db.transaction('rw', [db.decks, db.cards], async () => {
        if (!(await db.decks.get(deckId))) throw new Error(`Deck ${deckId} not found`);
        await db.cards.bulkAdd(
          inputs.map((input, i) => {
            // one millisecond apart: the deck lists cards by this time, so they keep their order
            const at = now() + i;
            return { ...cleanCard(input), id: makeId(), deckId, createdAt: at, updatedAt: at };
          }),
        );
      });
    },

    async updateCard(id: string, input: NewCard): Promise<void> {
      const updated = await db.cards.update(id, { ...cleanCard(input), updatedAt: now() });
      if (updated === 0) throw new Error(`Card ${id} not found`);
    },

    /** Stars or un-stars a card; nothing else about it changes. */
    async setStarred(id: string, starred: boolean): Promise<void> {
      const updated = await db.cards.update(id, { starred, updatedAt: now() });
      if (updated === 0) throw new Error(`Card ${id} not found`);
    },

    getCard(id: string): Promise<Card | undefined> {
      return db.cards.get(id);
    },

    listCards(deckId: string): Promise<Card[]> {
      return db.cards.where('deckId').equals(deckId).sortBy('createdAt');
    },

    async deleteCard(id: string): Promise<void> {
      await db.transaction('rw', [db.cards, db.progress, db.deletions], async () => {
        const at = now();
        const progressIds = await db.progress.where('cardId').equals(id).primaryKeys();
        await db.deletions.bulkPut([
          tombstone('card', id, at),
          ...progressIds.map((progressId) => tombstone('progress', progressId, at)),
        ]);
        await db.progress.where('cardId').equals(id).delete();
        await db.cards.delete(id);
      });
    },

    // ---- progress and history ----
    listProgress(deckId: string, direction?: Direction): Promise<Progress[]> {
      return direction
        ? db.progress.where('[deckId+direction]').equals([deckId, direction]).toArray()
        : db.progress.where('deckId').equals(deckId).toArray();
    },

    /** Progress records that are due now, across all decks. */
    listDueProgress(at: number): Promise<Progress[]> {
      return db.progress.where('dueAt').belowOrEqual(at).toArray();
    },

    /** Saves a finished session: progress and review log together. */
    async saveSession(progress: Progress[], logs: ReviewLog[]): Promise<void> {
      const at = now();
      await db.transaction('rw', [db.progress, db.reviewLogs], async () => {
        await db.progress.bulkPut(progress.map((p) => ({ ...p, updatedAt: at })));
        // every answer gets an id that stays the same on every device (not from `makeId`, so the
        // ids of decks and cards in tests stay predictable)
        await db.reviewLogs.bulkAdd(
          logs.map((log) => ({ ...log, uid: log.uid ?? newId(), updatedAt: at })),
        );
      });
    },

    /** Per-deck numbers for lists: card count and review records due at `at` (card x direction pairs). */
    async deckSummaries(at: number): Promise<DeckSummary[]> {
      const decks = await this.listDecks();
      return Promise.all(
        decks.map(async (deck) => {
          const [cardIds, progress] = await Promise.all([
            db.cards.where('deckId').equals(deck.id).primaryKeys(),
            db.progress.where('deckId').equals(deck.id).toArray(),
          ]);
          return {
            deck,
            cardCount: cardIds.length,
            dueCount: progress.filter((p) => p.dueAt <= at).length,
            growth: growthCounts(cardIds.map(String), progress),
          };
        }),
      );
    },

    listLogs(since: number): Promise<ReviewLog[]> {
      return db.reviewLogs.where('at').aboveOrEqual(since).toArray();
    },

    async statsSnapshot(logsSince: number): Promise<StatsSnapshot> {
      const [decks, progress, logs, totalReviews] = await Promise.all([
        this.listDecks(),
        db.progress.toArray(),
        this.listLogs(logsSince),
        db.reviewLogs.count(),
      ]);
      const cardIdsByDeck: Record<string, string[]> = {};
      for (const deck of decks) {
        cardIdsByDeck[deck.id] = (await db.cards.where('deckId').equals(deck.id).primaryKeys()).map(
          String,
        );
      }
      return { decks, cardIdsByDeck, progress, logs, totalReviews };
    },

    /** Everything the garden needs in one read: decks, all cards, all progress, all review times. */
    async gardenSnapshot() {
      const [decks, cards, progress, logs] = await Promise.all([
        this.listDecks(),
        db.cards.toArray(),
        db.progress.toArray(),
        db.reviewLogs.toArray(),
      ]);
      return { decks, cards, progress, logs };
    },

    // ---- settings ----
    /** @param defaults used for everything not saved yet (e.g. the UI language guessed from the browser) */
    async getSettings(defaults: Settings = DEFAULT_SETTINGS): Promise<Settings> {
      const row = await db.settings.get('app');
      if (!row) return { ...defaults };
      // `cheats`: the bonuses of the removed cheat panel; an old saved value is dropped, never used
      // `updatedAt`: for sync only, not a setting
      const {
        id: _id,
        updatedAt: _updatedAt,
        cheats: _cheats,
        ...saved
      } = row as typeof row & { cheats?: unknown };
      return { ...defaults, ...saved }; // new settings added later get their defaults
    },

    async saveSettings(settings: Settings): Promise<void> {
      await db.settings.put({ ...settings, id: 'app', updatedAt: now() });
    },

    // ---- export / import ----
    async exportDeck(deckId: string): Promise<DeckBundle> {
      const deck = await db.decks.get(deckId);
      if (!deck) throw new Error(`Deck ${deckId} not found`);
      const [cards, progress] = await Promise.all([
        this.listCards(deckId),
        this.listProgress(deckId),
      ]);
      return { deck, cards, progress };
    },

    async exportAll(): Promise<DeckBundle[]> {
      const decks = await this.listDecks();
      return Promise.all(decks.map((d) => this.exportDeck(d.id)));
    },

    /**
     * Adds validated bundles as NEW decks (fresh ids, existing data is never overwritten).
     * All bundles are written in one transaction: either everything is imported or nothing.
     */
    async importBundles(bundles: readonly DeckBundle[]): Promise<Deck[]> {
      const at = now();
      const fresh = bundles.map((bundle) => {
        const b = remapBundleIds(bundle, makeId);
        return {
          deck: { ...b.deck, updatedAt: at },
          cards: b.cards.map((c) => ({ ...c, updatedAt: at })),
          progress: b.progress.map((p) => ({ ...p, updatedAt: at })),
        };
      });
      await db.transaction('rw', [db.decks, db.cards, db.progress], async () => {
        for (const b of fresh) {
          await db.decks.add(b.deck);
          await db.cards.bulkAdd(b.cards);
          await db.progress.bulkAdd(b.progress);
        }
      });
      return fresh.map((b) => b.deck);
    },

    /** Adds cards (e.g. from CSV) to an existing deck in one transaction. */
    async addCards(deckId: string, cards: readonly Card[]): Promise<void> {
      await db.transaction('rw', [db.decks, db.cards], async () => {
        if (!(await db.decks.get(deckId))) throw new Error(`Deck ${deckId} not found`);
        const at = now();
        await db.cards.bulkAdd(cards.map((c) => ({ ...c, deckId, updatedAt: at })));
      });
    },

    // ---- sync between devices (see core/sync.ts) ----
    /** A value of the device itself (for example where the last sync stopped). */
    async getMeta(key: string): Promise<unknown> {
      return (await db.meta.get(key))?.value;
    },

    async setMeta(key: string, value: unknown): Promise<void> {
      await db.meta.put({ key, value });
    },

    /** Everything changed on this device after `since` (ms), deletions included, as sync rows. */
    async syncChanges(since: number): Promise<SyncRow[]> {
      const [decks, cards, progress, logs, settings, deletions] = await Promise.all([
        db.decks.where('updatedAt').above(since).toArray(),
        db.cards.where('updatedAt').above(since).toArray(),
        db.progress.where('updatedAt').above(since).toArray(),
        db.reviewLogs.where('updatedAt').above(since).toArray(),
        db.settings.get('app'),
        db.deletions.where('deletedAt').above(since).toArray(),
      ]);
      const rows: SyncRow[] = [
        ...decks.map((d) => recordRow('deck', d.id, { ...d }, d.updatedAt ?? d.createdAt)),
        ...cards.map((c) => recordRow('card', c.id, { ...c }, c.updatedAt ?? c.createdAt)),
        ...progress.map((p) =>
          recordRow('progress', p.id, { ...p }, p.updatedAt ?? p.lastReviewedAt),
        ),
        // an answer's local row number means nothing on another device
        ...logs.flatMap(({ id: _local, ...log }) =>
          log.uid ? [recordRow('log', log.uid, { ...log }, log.updatedAt ?? log.at)] : [],
        ),
        ...deletions.map(deletionRow),
      ];
      if (settings?.updatedAt !== undefined && settings.updatedAt > since) {
        const { id: _id, updatedAt, ...values } = settings;
        rows.push(recordRow('settings', 'app', { ...values }, updatedAt));
      }
      return rows;
    },

    /**
     * Stores the rows that came from the server, in one transaction: a newer change replaces this
     * device's record, a newer deletion removes it, anything older is skipped. Rows that do not look
     * like records of this app are dropped. Returns how many rows changed something.
     */
    async applySyncRows(rows: readonly unknown[]): Promise<{ changed: number; skipped: number }> {
      const valid = rows.filter(isSyncRow).filter(looksRight);
      const tables = [db.decks, db.cards, db.progress, db.reviewLogs, db.settings, db.deletions];
      return db.transaction('rw', tables, async () => {
        const stamps = await localStamps(db, valid);
        const plan = planPull(valid, (kind, id) => stamps.get(tombstoneId(kind, id)));
        for (const row of plan.put) await putRow(db, row);
        for (const row of plan.remove) await removeRow(db, row);
        return { changed: plan.put.length + plan.remove.length, skipped: plan.skipped };
      });
    },
  };
}

export type Repo = ReturnType<typeof createRepo>;

/** The fields a record of each kind must have before it is written (rows come over the network). */
function looksRight(row: SyncRow): boolean {
  if (row.deleted || row.data === null) return true;
  const d = row.data;
  const str = (key: string) => typeof d[key] === 'string';
  const num = (key: string) => typeof d[key] === 'number';
  switch (row.kind) {
    case 'deck':
      return d.id === row.id && str('name') && str('learningLang') && str('translationLang');
    case 'card':
      return d.id === row.id && str('deckId') && str('term') && Array.isArray(d.translations);
    case 'progress':
      return d.id === row.id && str('cardId') && str('deckId') && num('dueAt');
    case 'log':
      return d.uid === row.id && str('cardId') && str('deckId') && num('at') && str('result');
    case 'settings':
      return row.id === 'app';
  }
}

/** What this device has for each row's record: a record (its time) or a tombstone. */
async function localStamps(db: AppDatabase, rows: readonly SyncRow[]) {
  const ids = (kind: SyncKind) => [
    ...new Set(rows.filter((r) => r.kind === kind).map((r) => r.id)),
  ];
  const [decks, cards, progress, logs, settings, deletions] = await Promise.all([
    db.decks.bulkGet(ids('deck')),
    db.cards.bulkGet(ids('card')),
    db.progress.bulkGet(ids('progress')),
    db.reviewLogs.where('uid').anyOf(ids('log')).toArray(),
    db.settings.get('app'),
    db.deletions.bulkGet(rows.map((r) => tombstoneId(r.kind, r.id))),
  ]);
  const stamps = new Map<string, LocalStamp>();
  const live = (kind: SyncKind, id: string, updatedAt: number) =>
    stamps.set(tombstoneId(kind, id), { updatedAt, deleted: false });
  for (const t of deletions) {
    if (t) stamps.set(t.id, { updatedAt: t.deletedAt, deleted: true });
  }
  for (const d of decks) if (d) live('deck', d.id, d.updatedAt ?? d.createdAt);
  for (const c of cards) if (c) live('card', c.id, c.updatedAt ?? c.createdAt);
  for (const p of progress) if (p) live('progress', p.id, p.updatedAt ?? p.lastReviewedAt);
  for (const l of logs) if (l.uid) live('log', l.uid, l.updatedAt ?? l.at);
  if (settings) live('settings', 'app', settings.updatedAt ?? 0);
  return stamps;
}

async function putRow(db: AppDatabase, row: SyncRow): Promise<void> {
  const data = { ...row.data, updatedAt: row.updatedAt };
  switch (row.kind) {
    case 'deck':
      await db.decks.put(data as unknown as Deck);
      break;
    case 'card':
      await db.cards.put(data as unknown as Card);
      break;
    case 'progress':
      await db.progress.put(data as unknown as Progress);
      break;
    case 'log': {
      // an answer is stored once: the same uid keeps its local row
      const { id: _remote, ...log } = data as unknown as ReviewLog;
      const existing = await db.reviewLogs.where('uid').equals(row.id).first();
      await db.reviewLogs.put({ ...log, uid: row.id, ...(existing ? { id: existing.id } : {}) });
      break;
    }
    case 'settings': {
      const current = await db.settings.get('app');
      const values = data as Partial<Settings>;
      await db.settings.put({ ...DEFAULT_SETTINGS, ...current, ...values, id: 'app' });
      break;
    }
  }
  await db.deletions.delete(tombstoneId(row.kind, row.id)); // re-created after a deletion
}

async function removeRow(db: AppDatabase, row: SyncRow): Promise<void> {
  switch (row.kind) {
    case 'deck':
      await db.decks.delete(row.id);
      break;
    case 'card':
      await db.cards.delete(row.id);
      break;
    case 'progress':
      await db.progress.delete(row.id);
      break;
    case 'log':
      await db.reviewLogs.where('uid').equals(row.id).delete();
      break;
    case 'settings':
      return; // settings are never deleted, only changed
  }
  const t: Tombstone = tombstone(row.kind, row.id, row.updatedAt);
  await db.deletions.put(t);
}
