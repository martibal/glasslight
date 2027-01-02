import { describe, expect, it } from 'vitest';
import { clean, hasProgress, unpaid } from '../src/save/geoBook';
import { newest, offer } from '../src/native/saveMirror';

describe('geometry book in the save', () => {
  it('keeps a well-formed book and drops a broken one', () => {
    const ok = { idx: 3, saves: { 3: { on: [1] } }, medals: { 0: 3, 1: 1 }, history: [] };
    expect(clean(ok)).toEqual(ok);
    expect(clean(ok)).not.toBe(ok);
    expect(clean({ ...ok, medals: { 0: 4 } })).toBeNull();
    expect(clean({ ...ok, medals: { x: 1 } })).toBeNull();
    expect(clean({ ...ok, idx: -1 })).toBeNull();
    expect(clean(null)).toBeNull();
    expect(clean([])).toBeNull();
    expect(hasProgress(clean({ idx: 0, saves: {}, medals: {} }))).toBe(false);
    expect(hasProgress(clean(ok))).toBe(true);
  });
  it('finds medals whose payout is missing, and only those', () => {
    const book = { idx: 0, saves: {}, medals: { 4: 3, 7: 2, 9: 1 } };
    const tx = [
      { id: 'geometry36:4:1', kind: 'geometry36' },
      { id: 'geometry36:4:3', kind: 'geometry36' },
      { id: 'board:k:3', kind: 'board' },
      { id: 'geometry36:90:2', kind: 'geometry36' },
    ];
    expect(unpaid(book, tx)).toEqual([
      [7, 2],
      [9, 1],
    ]);
  });
});

describe('the file copy', () => {
  const rec = (revision: number, tx: number) => ({ raw: String(revision), revision, tx, progress: tx > 0 });
  it('takes the newest record, a cut-off temporary file included', () => {
    expect(newest([rec(4, 1), null, rec(6, 1), rec(5, 9)])?.revision).toBe(6);
    expect(newest([null, null])).toBeNull();
  });
  it('offers the copy only when it is newer and holds more', () => {
    expect(offer(rec(9, 12), { revision: 7, tx: 10 })).toBe(true);
    expect(offer(rec(9, 10), { revision: 7, tx: 10 })).toBe(false);
    expect(offer(rec(6, 12), { revision: 7, tx: 10 })).toBe(false);
    expect(offer(null, { revision: 7, tx: 10 })).toBe(false);
    expect(offer(rec(9, 12), null)).toBe(false);
  });
});
