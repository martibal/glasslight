import { describe, expect, it } from 'vitest';
import { config, medalFor, ORIGIN, origin, pressLimits, rewardsFor, rewardsFromGold } from '../src/economy/engine';
import { receiptModel } from '../src/result/receipt';

describe('one medal rule (T3.7)', () => {
  it('gold at n + floor(n/10), silver at n + max(2, ceil(n/4)), else bronze', () => {
    expect(pressLimits(4)).toEqual({ n: 4, gold: 4, silver: 6 });
    expect(pressLimits(20)).toEqual({ n: 20, gold: 22, silver: 25 });
    expect(pressLimits(36)).toEqual({ n: 36, gold: 39, silver: 45 });
    for (let n = 1; n <= 120; n++) {
      const l = pressLimits(n);
      expect(medalFor(n, n)).toBe(3);
      expect(medalFor(n, l.gold)).toBe(3);
      expect(medalFor(n, l.gold + 1)).toBe(l.gold + 1 <= l.silver ? 2 : 1);
      expect(medalFor(n, l.silver)).toBe(l.silver > l.gold ? 2 : 3);
      expect(medalFor(n, l.silver + 1)).toBe(1);
    }
  });
});

describe('geometry pays like every family (T3.1)', () => {
  it('uses the same shares and rounding as a board with a time budget', () => {
    for (const s of [10, 37, 60, 95, 140, 300]) {
      const r = rewardsFor(s);
      expect(rewardsFromGold(r[3])).toEqual(r);
    }
  });
  it('never below the minimum, gold > silver >= bronze', () => {
    for (let g = 1; g <= 400; g++) {
      const r = rewardsFromGold(g);
      expect(r[1]).toBeGreaterThanOrEqual(config.minBoard);
      expect(r[3]).toBeGreaterThanOrEqual(r[2]);
      expect(r[2]).toBeGreaterThanOrEqual(r[1]);
    }
  });
});

describe('every price is in config.json (T3.2)', () => {
  it('has the Mesterprøve continue price, unchanged at 40', () => {
    expect(config.masterContinue).toBe(40);
  });
});

describe('earned and bought lumen (T3.10)', () => {
  it('classifies every booking kind', () => {
    expect(origin('play_purchase')).toBe('purchased');
    expect(origin('board')).toBe('earned');
    expect(origin('geometry36')).toBe('earned');
    expect(origin('reveal')).toBe('spent');
    expect(origin('nothing')).toBeUndefined();
    expect(Object.values(ORIGIN).every((v) => ['purchased', 'earned', 'spent'].includes(v))).toBe(true);
  });
});

describe('receipt (T3.8)', () => {
  it('names an improvement as an upgrade, and the sum is what was booked', () => {
    const m = receiptModel({ base: 12, rank: 3, previous: 2, mode: 'normal', awards: [{ kind: 'chapter', n: 10 }] }, 'nb');
    expect(m?.baseNote).toBe('oppgradering fra sølv til gull');
    expect(m?.total).toBe(22);
    expect(receiptModel({ base: 12, rank: 3, previous: 2 }, 'en')?.baseNote).toBe('upgrade from silver to gold');
    expect(receiptModel({ base: 40, rank: 3, previous: 0 }, 'nb')?.baseNote).toBe('for gull på dette brettet');
    // the daily never reads as an upgrade
    expect(receiptModel({ base: 40, rank: 3, previous: 2, mode: 'daily' }, 'nb')?.baseNote).toBe('for gull på dagens brett');
  });
});
