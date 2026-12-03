import { isSyncRow, planPull, tombstone, deletionRow } from './sync';
import type { LocalStamp, SyncRow } from './sync';

const row = (over: Partial<SyncRow> = {}): SyncRow => ({
  kind: 'card',
  id: 'c1',
  data: { id: 'c1' },
  updatedAt: 100,
  deleted: false,
  ...over,
});

const none = () => undefined;
const has = (stamp: LocalStamp) => () => stamp;

describe('planPull', () => {
  it('takes a record the device has never seen', () => {
    expect(planPull([row()], none)).toEqual({ put: [row()], remove: [], skipped: 0 });
  });

  it('the later change wins; equal times keep what the device has', () => {
    expect(
      planPull([row({ updatedAt: 200 })], has({ updatedAt: 100, deleted: false })).put,
    ).toHaveLength(1);
    expect(
      planPull([row({ updatedAt: 100 })], has({ updatedAt: 200, deleted: false })).skipped,
    ).toBe(1);
    expect(
      planPull([row({ updatedAt: 100 })], has({ updatedAt: 100, deleted: false })).skipped,
    ).toBe(1);
  });

  it('a newer deletion removes the record; an older one loses to a later edit', () => {
    const deletion = row({ deleted: true, data: null, updatedAt: 300 });
    expect(planPull([deletion], has({ updatedAt: 200, deleted: false })).remove).toEqual([
      deletion,
    ]);
    expect(
      planPull(
        [row({ deleted: true, data: null, updatedAt: 150 })],
        has({ updatedAt: 200, deleted: false }),
      ).skipped,
    ).toBe(1);
  });

  it('a record created again after its deletion comes back', () => {
    expect(
      planPull([row({ updatedAt: 500 })], has({ updatedAt: 300, deleted: true })).put,
    ).toHaveLength(1);
  });

  it('a deletion of something never seen is still remembered (so a late copy cannot bring it back)', () => {
    const deletion = row({ deleted: true, data: null });
    expect(planPull([deletion], none).remove).toEqual([deletion]);
  });

  it('the same record twice in one pull counts once, by its latest change', () => {
    const plan = planPull(
      [row({ updatedAt: 100 }), row({ updatedAt: 300, data: { id: 'c1', v: 2 } })],
      none,
    );
    expect(plan.put).toEqual([row({ updatedAt: 300, data: { id: 'c1', v: 2 } })]);
  });

  it('records of different kinds with the same id do not mix', () => {
    const plan = planPull([row({ kind: 'deck', id: 'x' }), row({ kind: 'card', id: 'x' })], none);
    expect(plan.put).toHaveLength(2);
  });
});

describe('rows', () => {
  it('a tombstone becomes a deletion row', () => {
    expect(deletionRow(tombstone('deck', 'd1', 42))).toEqual({
      kind: 'deck',
      id: 'd1',
      data: null,
      updatedAt: 42,
      deleted: true,
    });
  });

  it('only well-formed rows are accepted from the network', () => {
    expect(isSyncRow(row())).toBe(true);
    expect(isSyncRow(row({ deleted: true, data: null }))).toBe(true);
    for (const bad of [
      null,
      'text',
      { ...row(), kind: 'user' },
      { ...row(), id: '' },
      { ...row(), updatedAt: Number.NaN },
      { ...row(), updatedAt: '100' },
      { ...row(), deleted: 'no' },
      { ...row(), data: [1, 2] },
    ]) {
      expect(isSyncRow(bad), JSON.stringify(bad)).toBe(false);
    }
  });
});
