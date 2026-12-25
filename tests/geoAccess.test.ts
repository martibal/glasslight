import { describe, expect, it } from 'vitest';
import { boardOpen, boughtFrom, canBuy, chapterOpen, purchaseId, twoOpen, type GeoChapter, type GeoState } from '../src/menu/geoAccess';

// Rosett-like layout: Ett lys chapters 1..8 (indices 0..79), To lys chapters 1..6 (80..139).
const ch = (start: number, n: number): GeoChapter[] => Array.from({ length: n }, (_, j) => ({ chapter: j + 1, keys: Array.from({ length: 10 }, (_, k) => start + j * 10 + k) }));
const state = (medals: Record<number, number> = {}, extra: Partial<GeoState> = {}): GeoState => ({
  chapters: [ch(0, 8), ch(80, 6)],
  medals: Object.fromEntries(Object.entries(medals).map(([k, v]) => [String(k), v])),
  started: new Set(),
  bought: new Set(),
  ...extra,
});
const one = (s: GeoState, c: number) => s.chapters[0][c - 1]!;
const two = (s: GeoState, c: number) => s.chapters[1][c - 1]!;
const solve = (from: number, to: number, m = 3) => Object.fromEntries(Array.from({ length: to - from }, (_, i) => [from + i, m]));

describe('geometry access', () => {
  it('opens Ett lys chapter 1 and its first board only', () => {
    const s = state();
    expect(chapterOpen(s, 0, one(s, 1))).toBe(true);
    expect(chapterOpen(s, 0, one(s, 2))).toBe(false);
    expect(boardOpen(s, 0)).toBe(true);
    expect(boardOpen(s, 1)).toBe(false);
    expect(boardOpen(s, 10)).toBe(false);
  });

  it('opens the next board after a medal, and the next chapter at 20 stars', () => {
    expect(boardOpen(state({ 0: 1 }), 1)).toBe(true);
    const seven = state(solve(0, 7, 3)); // 21 stars, not solved
    expect(chapterOpen(seven, 0, one(seven, 2))).toBe(true);
    const bronze = state(solve(0, 9, 2)); // 18 stars, 9 of 10
    expect(chapterOpen(bronze, 0, one(bronze, 2))).toBe(false);
  });

  it('opens To lys after Ett lys chapter 3', () => {
    expect(twoOpen(state(solve(0, 29)))).toBe(false);
    const s = state(solve(0, 30, 1));
    expect(twoOpen(s)).toBe(true);
    expect(chapterOpen(s, 1, two(s, 1))).toBe(true);
    expect(boardOpen(s, 80)).toBe(true);
  });

  it('never closes what a player has earned', () => {
    const s = state({ 55: 2, 90: 1 }, { started: new Set([56]) });
    expect(chapterOpen(s, 0, one(s, 6))).toBe(true);
    expect(boardOpen(s, 56)).toBe(true);
    expect(twoOpen(s)).toBe(true);
  });

  it('sells the first locked chapter only, and a bought chapter is open', () => {
    const s = state();
    expect(canBuy(s, 0, one(s, 2))).toBe(true);
    expect(canBuy(s, 0, one(s, 3))).toBe(false);
    const b = state({}, { bought: boughtFrom([{ id: purchaseId(2, 0, 2), kind: 'geo_chapter', amount: -90 }], 2) });
    expect(chapterOpen(b, 0, one(b, 2))).toBe(true);
    expect(boardOpen(b, 10)).toBe(true);
    expect(canBuy(b, 0, one(b, 3))).toBe(true);
  });
});
