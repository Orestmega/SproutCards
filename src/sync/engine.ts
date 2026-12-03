/**
 * One round of sync for a signed-in user: send this device's changes, then take everything new from
 * the server. Where the last round stopped is kept in the device's `meta` table, so a round sends and
 * receives only what is new. The merge rules are in `core/sync.ts`; this file only moves the rows.
 */
import type { Repo } from '../db/repo';
import type { AccountUser, SyncBackend } from './account';

const PAGE = 500;

/** Keys in the `meta` table. */
export const META = {
  /** Whose account this device synced with last (another account starts from the beginning). */
  user: 'sync.user',
  /** Changes made on this device after this time (ms) are not sent yet. */
  pushedAt: 'sync.pushedAt',
  /** The server's number of the last row taken (`seq`). */
  cursor: 'sync.cursor',
  /** When the last round finished (ms), for the account screen. */
  lastSync: 'sync.lastSync',
} as const;

export interface SyncResult {
  sent: number;
  received: number;
}

export async function syncOnce(
  repo: Repo,
  backend: SyncBackend,
  user: AccountUser,
  now: () => number = Date.now,
): Promise<SyncResult> {
  // another account on this device: everything here goes to it, and all of its records come down
  if ((await repo.getMeta(META.user)) !== user.id) {
    await repo.setMeta(META.user, user.id);
    await repo.setMeta(META.pushedAt, 0);
    await repo.setMeta(META.cursor, 0);
  }
  const pushedAt = Number(await repo.getMeta(META.pushedAt)) || 0;

  // what changed here since the last round; a change made while this round runs is sent next time
  const startedAt = now();
  const outgoing = await repo.syncChanges(pushedAt);
  if (outgoing.length > 0) await backend.push(outgoing);
  await repo.setMeta(META.pushedAt, startedAt - 1);

  // everything new on the server, page by page (our own rows come back too and are skipped)
  let cursor = Number(await repo.getMeta(META.cursor)) || 0;
  let received = 0;
  for (;;) {
    const page = await backend.pull(cursor, PAGE);
    if (page.rows.length > 0) {
      received += (await repo.applySyncRows(page.rows)).changed;
    }
    cursor = page.cursor;
    await repo.setMeta(META.cursor, cursor);
    if (page.rows.length < PAGE) break;
  }
  await repo.setMeta(META.lastSync, now());
  return { sent: outgoing.length, received };
}
