import { describe, expect, it } from 'vitest';
import * as E from '../src/economy/engine';

describe('GLEconomy for the legacy game', () => {
  it('carries the config and the engine formulas', async () => {
    const w: Record<string, any> = {};
    (globalThis as any).window = w;
    await import('../src/economy/legacy-entry');
    const g = w.GLEconomy;
    expect(g.version).toBe(E.config.version);
    expect(g.freeze).toBe(E.config.freeze);
    expect(Object.isFrozen(g)).toBe(true);
    const table = [0, 23, 30, 35];
    for (const mode of ['normal', 'daily', 'daily2', 'master', 'archive', 'archive2'])
      for (let r = 0; r < 4; r++) expect(g.engine.payout(table, r, mode)).toBe(E.payout(table, r as E.Rank, mode as E.Mode));
    expect(g.engine.payout([], 3)).toBe(0);
    for (const gold of [2, 7, 35, 120]) {
      expect(g.engine.singleAccessPrice(gold)).toBe(E.singleAccessPrice(gold));
      expect(g.engine.archiveDayPrice(gold)).toBe(E.archiveDayPrice(gold));
    }
    expect(g.engine.bundleAccessPrice([])).toBe(0);
    expect(g.engine.bundleAccessPrice([10, 20, 35])).toBe(E.bundleAccessPrice([10, 20, 35]));
    const week = [10, 15, 20, 25, 30, 35, 40];
    expect(g.engine.archivePackTotal(week, 'week')).toBe(E.round5(E.config.archivePacks.week.factor * week.reduce((a, b) => a + b, 0)));
    expect(E.archivePackPrice([10, 15, 20, 25, 30, 35, 40], 'week')).toBe(E.archivePackTotal(week.map((x) => E.archiveDayPrice(x)), 'week'));
    for (const d of [0, 1, 5, 20]) expect(g.engine.streakBonus(d)).toBe(E.streakBonus(d));
  });
});
