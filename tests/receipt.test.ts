import { describe, expect, it } from 'vitest';
import { receiptModel } from '../src/result/receipt';

const early: [number, number][] = [[1, 20], [5, 30], [15, 40]];

describe('result receipt', () => {
  it('shows the board first and each bonus on its own line', () => {
    const m = receiptModel({ base: 8, rank: 3, mode: 'normal', awards: [{ kind: 'early', id: 'early:15', n: 40 }] }, 'nb', early)!;
    expect(m.base).toBe(8);
    expect(m.baseNote).toBe('for gull på dette brettet');
    expect(m.lines).toEqual([{ title: 'Milepæl nådd: 15 brett', detail: 'Siste brettmilepæl', amount: 40 }]);
    expect(m.total).toBe(48);
  });
  it('names the next milestone and the daily board', () => {
    const m = receiptModel({ base: 30, rank: 'gold', mode: 'daily', awards: [{ kind: 'early', id: 'early:5', n: 30 }, { kind: 'streak', n: 12, days: 4 }] }, 'en', early)!;
    expect(m.baseNote).toBe('for gold on the daily board');
    expect(m.lines.map((l) => [l.title, l.detail])).toEqual([
      ['Milestone: 5 boards', 'Next at 15 boards'],
      ['Streak, day 4', 'The daily board several days running'],
    ]);
    expect(m.total).toBe(72);
  });
  it('keeps the old total for callers without a base, and hides an empty receipt', () => {
    expect(receiptModel({ earned: 12 }, 'nb', early)).toBeNull();
    expect(receiptModel({ base: 0, awards: [] }, 'nb', early)).toBeNull();
    const onlyBonus = receiptModel({ base: 0, rank: 3, awards: [{ kind: 'chapter', n: 10 }] }, 'nb', early)!;
    expect(onlyBonus.base).toBe(0);
    expect(onlyBonus.total).toBe(10);
  });
});
