import { describe, expect, it } from 'vitest';
import { BANK_REVISION, moveBook, refunds, unpaid } from '../src/save/geoBook';

// Fase 5B: geometry boards by permanent id. ids[place] = id; before the move a place was the id.
const ids = ['2', '0', '1000', '1', '3']; // board 2 moved to place 0, board 0 to place 1, a new puzzle at 2, board 1 at 3

describe('geometry boards by permanent id', () => {
  it('moves medals, saved lights, history and the last places with the board, once', () => {
    const book = { idx: 1, saves: { 1: { on: [4] }, 2: { on: [] } }, medals: { 0: 3, 2: 1 }, history: [{ i: 0, rank: 3 }], last35: { 0: 1 }, menu: [0, 1, 6] };
    const once = moveBook(book, ids);
    expect(once.medals).toEqual({ 1: 3, 0: 1 });
    expect(once.saves).toEqual({ 3: { on: [4] }, 0: { on: [] } });
    expect(once.idx).toBe(3);
    expect(once.history).toEqual([{ i: 1, rank: 3 }]);
    expect(once.last35).toEqual({ 0: 3 });
    expect(once.menu).toEqual([0, 1, 4]);
    expect(once.bankRevision).toBe(BANK_REVISION);
    expect(moveBook(once, ids)).toEqual(once);
    expect(book.medals).toEqual({ 0: 3, 2: 1 });
  });
  it('a moved board is paid under its id, so it is not paid again; a new puzzle is', () => {
    const tx = [{ id: 'geometry36:0:3', kind: 'geometry36' }];
    const book = { idx: 0, saves: {}, medals: { 1: 3, 2: 2 } };
    expect(unpaid(book, tx, (i) => ids[i]!)).toEqual([[2, 2]]);
  });
  it('refunds a bought two-light chapter 5 or 6 once, with what was paid', () => {
    const tx = [
      { id: 'geo_chapter:2:1:5', kind: 'geo_chapter', amount: -320 },
      { id: 'geo_chapter:2:1:3', kind: 'geo_chapter', amount: -280 },
      { id: 'geo_chapter:1:0:6', kind: 'geo_chapter', amount: -300 },
    ];
    expect(refunds(tx)).toEqual([{ id: 'geo_refund:2:1:5', amount: 320, detail: '2:1:5' }]);
    expect(refunds([...tx, { id: 'geo_refund:2:1:5', kind: 'geo_refund', amount: 320 }])).toEqual([]);
  });
});
