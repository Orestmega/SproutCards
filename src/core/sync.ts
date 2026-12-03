/**
 * Sync between devices (accounts): the pure rules. No React, no browser, no network.
 *
 * Every record on a device knows when it was last changed (`updatedAt`), and a deleted record leaves a
 * tombstone (what, when). A sync sends the device's changes since the last sync as rows and takes the
 * other devices' rows back. For each record the newer change wins ("last write wins"):
 * - decks, cards, progress, settings: the row with the later `updatedAt`;
 * - a deletion is a row too (`deleted`), so it wins over older edits and loses to a later re-creation;
 * - answers (review logs) never change once given: each has its own `uid`, so the logs of two devices
 *   simply add up, nothing is counted twice.
 * Equal times keep what the device has (the same change seen twice).
 *
 * Known limit: the times come from the devices' clocks; a clock that is far off can make an older
 * change win. Fine for one person's devices.
 */

export type SyncKind = 'deck' | 'card' | 'progress' | 'log' | 'settings';

export const SYNC_KINDS: readonly SyncKind[] = ['deck', 'card', 'progress', 'log', 'settings'];

/** One record as it travels between a device and the server. */
export interface SyncRow {
  kind: SyncKind;
  /** The record's id (for answers: their `uid`; for settings: `app`). */
  id: string;
  /** The record itself; `null` for a deletion. */
  data: Record<string, unknown> | null;
  updatedAt: number;
  deleted: boolean;
}

/** What a device knows about one record: when it changed last and whether that change was a deletion. */
export interface LocalStamp {
  updatedAt: number;
  deleted: boolean;
}

/** A deletion remembered on the device, so it can reach the other devices. */
export interface Tombstone {
  /** `${kind}:${recordId}` */
  id: string;
  kind: SyncKind;
  recordId: string;
  deletedAt: number;
}

export function tombstoneId(kind: SyncKind, recordId: string): string {
  return `${kind}:${recordId}`;
}

export function tombstone(kind: SyncKind, recordId: string, deletedAt: number): Tombstone {
  return { id: tombstoneId(kind, recordId), kind, recordId, deletedAt };
}

/** Whether a row from another device should replace what this device has. */
export function remoteWins(local: LocalStamp | undefined, remote: SyncRow): boolean {
  if (!local) return true;
  return remote.updatedAt > local.updatedAt;
}

/** What to do with the rows that came from the server. */
export interface PullPlan {
  /** Records to store as they came (newer than this device's). */
  put: SyncRow[];
  /** Records to delete on this device (with their tombstones). */
  remove: SyncRow[];
  /** Rows this device already has newer: nothing to do. */
  skipped: number;
}

/**
 * Sorts the server's rows into what to store, what to delete and what to skip. `local` tells what the
 * device has for a record (a record or a tombstone), or `undefined` when it has never seen it.
 * A record that the device never had and that was deleted elsewhere is still remembered as deleted
 * (its tombstone), so a late copy from a third device cannot bring it back.
 */
export function planPull(
  rows: readonly SyncRow[],
  local: (kind: SyncKind, id: string) => LocalStamp | undefined,
): PullPlan {
  const plan: PullPlan = { put: [], remove: [], skipped: 0 };
  // the same record twice in one pull: only its latest change counts
  const latest = new Map<string, SyncRow>();
  for (const row of rows) {
    const key = tombstoneId(row.kind, row.id);
    const seen = latest.get(key);
    if (!seen || row.updatedAt > seen.updatedAt) latest.set(key, row);
  }
  for (const row of latest.values()) {
    if (!remoteWins(local(row.kind, row.id), row)) {
      plan.skipped++;
    } else if (row.deleted || row.data === null) {
      plan.remove.push(row);
    } else {
      plan.put.push(row);
    }
  }
  return plan;
}

/** The row for a record of this device. */
export function recordRow(
  kind: SyncKind,
  id: string,
  data: Record<string, unknown>,
  updatedAt: number,
): SyncRow {
  return { kind, id, data, updatedAt, deleted: false };
}

/** The row for a deletion on this device. */
export function deletionRow(t: Tombstone): SyncRow {
  return { kind: t.kind, id: t.recordId, data: null, updatedAt: t.deletedAt, deleted: true };
}

/**
 * Checks a row that came over the network before it is stored: a known kind, an id, a time, and data
 * that is an object (or a deletion). Anything else is dropped rather than written into the database.
 */
export function isSyncRow(value: unknown): value is SyncRow {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.kind === 'string' &&
    (SYNC_KINDS as readonly string[]).includes(row.kind) &&
    typeof row.id === 'string' &&
    row.id !== '' &&
    typeof row.updatedAt === 'number' &&
    Number.isFinite(row.updatedAt) &&
    typeof row.deleted === 'boolean' &&
    (row.data === null || (typeof row.data === 'object' && !Array.isArray(row.data)))
  );
}
