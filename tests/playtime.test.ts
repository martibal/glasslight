import { describe, expect, it } from 'vitest';
import { add, ledger } from '../src/diag/playtime';

describe('play time (T5.10)', () => {
  it('adds active time per day and remembers the first day', () => {
    let p = { activeMs: 0, days: {}, sessions: 0, firstDay: null as string | null };
    p = add(p, 60_000, '2026-12-28');
    p = add(p, 30_000, '2026-12-28');
    p = add(p, 0, '2026-12-29');
    p = add(p, 120_000, '2026-12-30');
    expect(p.activeMs).toBe(210_000);
    expect(p.days).toEqual({ '2026-12-28': 90_000, '2026-12-30': 120_000 });
    expect(p.firstDay).toBe('2026-12-28');
  });
  it('reads boards and lumen from the ledger, a board counted once', () => {
    const l = ledger([
      { id: 'board:a:1', kind: 'board', amount: 20 },
      { id: 'board:a:3', kind: 'board', amount: 10 },
      { id: 'geometry36:12:t', kind: 'geometry36', amount: 30 },
      { id: 'buy:1', kind: 'play_purchase', amount: 500 },
      { id: 'freeze:1', kind: 'freeze', amount: -100 },
    ]);
    expect(l).toEqual({ boards: 2, earned: 60, bought: 500, spent: 100 });
  });
});
