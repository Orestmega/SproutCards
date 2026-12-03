import Dexie from 'dexie';
import type { Table } from 'dexie';
import { newId } from '../core/id';
import type { Tombstone } from '../core/sync';
import type { Card, Deck, Progress, ReviewLog, Settings } from '../core/types';

/** The settings table holds exactly one row. */
export type SettingsRow = Settings & {
  id: 'app';
  /** When the settings were last changed (ms); used by sync. */
  updatedAt?: number;
};

/** Small values of the device itself, by key (for example where the last sync stopped). */
export interface MetaRow {
  key: string;
  value: unknown;
}

export const DB_NAME = 'sproutcards';

/**
 * IndexedDB schema.
 *
 * HOW TO CHANGE IT WITHOUT LOSING USER DATA: never edit an existing `version(n)` block. Add
 * `this.version(n + 1).stores({ ...only the tables/indexes that changed }).upgrade(tx => ...)`
 * that converts old rows, and add a test that opens a database created at version n.
 * Dexie keeps the old data and runs the upgrade on the user's device when the app updates.
 */
export class AppDatabase extends Dexie {
  decks!: Table<Deck, string>;
  cards!: Table<Card, string>;
  progress!: Table<Progress, string>;
  reviewLogs!: Table<ReviewLog, number>;
  settings!: Table<SettingsRow, string>;
  /** Deletions not to forget, so they reach the other devices (sync). */
  deletions!: Table<Tombstone, string>;
  meta!: Table<MetaRow, string>;

  constructor(name: string = DB_NAME) {
    super(name);
    this.version(1).stores({
      decks: 'id, createdAt',
      cards: 'id, deckId',
      // `dueAt` for "what is due today"; the compound index for one deck in one direction.
      progress: 'id, cardId, deckId, dueAt, [deckId+direction]',
      reviewLogs: '++id, at, cardId, deckId',
      settings: 'id',
    });
    // Version 2 (2026-12): sync between devices. Every record learns when it was last changed
    // (`updatedAt`, indexed: "what changed since the last sync"), answers get an id that is the same
    // on every device (`uid`), deletions are remembered (`deletions`). Old rows get these from what
    // they already have, so nothing is lost and nothing looks newer than it is.
    this.version(2)
      .stores({
        decks: 'id, createdAt, updatedAt',
        cards: 'id, deckId, updatedAt',
        progress: 'id, cardId, deckId, dueAt, [deckId+direction], updatedAt',
        reviewLogs: '++id, at, cardId, deckId, uid, updatedAt',
        deletions: 'id, deletedAt',
        meta: 'key',
      })
      .upgrade(async (tx) => {
        await tx
          .table<Deck>('decks')
          .toCollection()
          .modify((deck) => {
            deck.updatedAt ??= deck.createdAt;
          });
        await tx
          .table<Card>('cards')
          .toCollection()
          .modify((card) => {
            card.updatedAt ??= card.createdAt;
          });
        await tx
          .table<Progress>('progress')
          .toCollection()
          .modify((progress) => {
            progress.updatedAt ??= progress.lastReviewedAt;
          });
        await tx
          .table<ReviewLog>('reviewLogs')
          .toCollection()
          .modify((log) => {
            log.uid ??= newId();
            log.updatedAt ??= log.at;
          });
      });
  }
}

let shared: AppDatabase | undefined;

/** The app-wide database (created on first use). Tests create their own with `new AppDatabase(name)`. */
export function getDb(): AppDatabase {
  shared ??= new AppDatabase();
  return shared;
}
