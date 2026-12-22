import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/menu/chapterWindow.css', () => ({}));
import { gate, lines, windowState, type Chapter, type Rules } from '../src/menu/chapterWindow';

const chapters: Chapter[] = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
  family: 0,
  chapter: n,
  keys: Array.from({ length: 10 }, (_, i) => `c${n}b${i + 1}`),
}));
// G13's rule: a chapter is open when the previous one is open and done or has 20 stars
const stars = (r: Record<string, number>, c: Chapter) => c.keys.reduce((n, k) => n + (r[k] ?? 0), 0);
const rules: Rules = {
  open: (e, c) => {
    if (c.chapter === 1) return true;
    const prev = chapters[c.chapter - 2]!;
    return rules.open(e, prev) && (prev.keys.every((k) => (e.ranks[k] ?? 0) > 0) || stars(e.ranks, prev) >= gate(prev));
  },
  accessible: (e, k) => {
    const c = chapters.find((x) => x.keys.includes(k))!;
    const i = c.keys.indexOf(k);
    return rules.open(e, c) && (i === 0 || (e.ranks[c.keys[i - 1]!] ?? 0) > 0 || (e.ranks[k] ?? 0) > 0);
  },
};
const solve = (n: number, boards: number, rank = 3) =>
  Object.fromEntries(chapters[n - 1]!.keys.slice(0, boards).map((k) => [k, rank]));

describe('chapter window state', () => {
  it('starts with chapter 1 open, chapter 2 next and the rest locked', () => {
    const s = windowState(chapters, { ranks: {} }, rules, null);
    expect(s.panes.map((p) => p.kind)).toEqual(['open', 'next', 'locked', 'locked', 'locked', 'locked', 'locked']);
    expect(s.litPrefix).toBe(0);
    expect(s.focus).toBe(0);
    expect(s.panes[0]!.nextKey).toBe('c1b1');
  });

  it('lights completed chapters and fills the current one by solved boards', () => {
    const ranks = { ...solve(1, 10), ...solve(2, 10), ...solve(3, 4, 2) };
    const s = windowState(chapters, { ranks }, rules, null);
    expect(s.litPrefix).toBe(2);
    expect(s.panes[2]!.kind).toBe('open');
    expect(s.panes[2]!.fill).toBeCloseTo(0.4);
    expect(s.panes[2]!.nextKey).toBe('c3b5');
    expect(s.panes[3]!.kind).toBe('next');
    expect(s.focus).toBe(2);
  });

  it('opens the next chapter at 20 stars before the chapter is done', () => {
    const ranks = solve(1, 7, 3); // 21 stars, 3 boards left
    const s = windowState(chapters, { ranks }, rules, null);
    expect(s.panes[0]!.kind).toBe('open');
    expect(s.panes[1]!.kind).toBe('open');
    expect(s.panes[2]!.kind).toBe('next');
  });

  it('focuses the chapter last played, never a locked one', () => {
    const ranks = { ...solve(1, 10), ...solve(2, 3) };
    expect(windowState(chapters, { ranks }, rules, 1).focus).toBe(0);
    expect(windowState(chapters, { ranks }, rules, 6).focus).toBe(1);
  });
});

describe('words under the window', () => {
  it('counts stars to the next chapter', () => {
    const ranks = { ...solve(1, 10), ...solve(2, 3, 2) };
    const s = windowState(chapters, { ranks }, rules, null);
    const t = lines(s, 1, 'nb');
    expect(t.title).toBe('Kapittel 2');
    expect(t.progress).toBe('3 av 10 brett løst, 6 stjerner');
    expect(t.status).toBe('14 stjerner til kapittel 3 åpnes');
    expect(t.action).toEqual({ label: 'Fortsett med brett 4', kind: 'play' });
  });

  it('says how the next chapter opens, and offers the price', () => {
    const s = windowState(chapters, { ranks: solve(1, 2) }, rules, null);
    const t = lines(s, 1, 'nb');
    expect(t.status).toBe('Åpnes med 14 stjerner til i kapittel 1, eller med lumen');
    expect(t.action?.kind).toBe('chapter');
    expect(lines(s, 3, 'nb').action).toBeNull();
  });

  it('a lit chapter offers to play again', () => {
    const s = windowState(chapters, { ranks: solve(1, 10, 1) }, rules, null);
    const t = lines(s, 0, 'en');
    expect(t.status).toBe('This chapter is lit');
    expect(t.action).toEqual({ label: 'Play again for more stars', kind: 'chapter' });
  });

  it('uses no middle dots or semicolons', () => {
    const s = windowState(chapters, { ranks: { ...solve(1, 10), ...solve(2, 5) } }, rules, null);
    for (let i = 0; i < 7; i++)
      for (const lg of ['nb', 'en'] as const) {
        const t = lines(s, i, lg);
        expect(JSON.stringify(t)).not.toMatch(/[·;]/);
      }
  });
});
