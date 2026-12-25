import { describe, expect, it } from 'vitest';
import fixtures from './fixtures/economy.json';
import {
  archiveDayPrice,
  archivePackPrice,
  bundleAccessPrice,
  config,
  payout,
  rewardsFor,
  singleAccessPrice,
  shopTotal,
  streakBonus,
} from '../src/economy/engine';

const awards = fixtures.awards as Record<string, number[]>;
const seconds = fixtures.seconds as Record<string, number>;
const keys = Object.keys(seconds);

describe('rewards', () => {
  it('match the reward table the game ships with, board for board', () => {
    const off = keys.filter((k) => JSON.stringify(rewardsFor(seconds[k])) !== JSON.stringify(awards[k]));
    expect(off).toEqual([]);
  });

  it('never pay less than the minimum, and gold > silver >= bronze', () => {
    for (const k of keys) {
      const [, b, s, g] = rewardsFor(seconds[k]);
      expect(b).toBeGreaterThanOrEqual(config.minBoard);
      expect(s).toBeGreaterThanOrEqual(b);
      expect(g).toBeGreaterThanOrEqual(s);
    }
  });

  it('pay about the configured rate per minute of budget', () => {
    const total = keys.reduce((s, k) => s + rewardsFor(seconds[k])[3], 0);
    const minutes = keys.reduce((s, k) => s + seconds[k], 0) / 60;
    expect(total / minutes).toBeGreaterThan(config.rate * 0.98);
    expect(total / minutes).toBeLessThan(config.rate * 1.05);
  });

  it('double daily and master boards, but not archive replays', () => {
    const r = rewardsFor(60);
    expect(payout(r, 3, 'daily')).toBe(2 * r[3]);
    expect(payout(r, 3, 'master')).toBe(2 * r[3]);
    expect(payout(r, 3, 'archive')).toBe(r[3]);
  });

  it('cap the streak bonus', () => {
    expect(streakBonus(1)).toBe(config.streakStep);
    expect(streakBonus(1000)).toBe(config.streakCap);
  });
});

describe('access', () => {
  it('costs more than the board pays back at gold', () => {
    for (const k of keys) expect(singleAccessPrice(awards[k][3])).toBeGreaterThan(awards[k][3]);
  });

  it('as a bundle is never dearer than buying the boards one by one', () => {
    const golds = keys.slice(0, 40).map((k) => awards[k][3]);
    const singles = golds.reduce((s, g) => s + singleAccessPrice(g), 0);
    expect(bundleAccessPrice(golds)).toBeLessThanOrEqual(singles);
    expect(bundleAccessPrice([])).toBe(0);
  });

  it('as a bundle costs more than its boards and the chapter bonuses can pay back', () => {
    // a cheap chapter: ten boards that pay 5 at gold, 50 in all, plus 10 + 15 in chapter bonuses
    expect(bundleAccessPrice(Array(10).fill(5))).toBeGreaterThan(50 + 25);
    for (let i = 0; i + 10 <= keys.length; i += 10) {
      const golds = keys.slice(i, i + 10).map((k) => awards[k][3]);
      expect(bundleAccessPrice(golds)).toBeGreaterThan(golds.reduce((s, g) => s + g, 0) + 25);
    }
  });
});

describe('archive', () => {
  it('a missed day costs less than gold pays, so a good solve wins lumen back', () => {
    // Below 26 lumen the 5-lumen rounding and the floor of 10 decide the price instead.
    for (const k of keys) {
      const g = awards[k][3];
      if (g > 25) expect(archiveDayPrice(g)).toBeLessThan(g);
      else expect(archiveDayPrice(g)).toBeLessThanOrEqual(Math.max(config.minArchive, g + 5));
    }
  });

  it('bronze never profits from an archive pack', () => {
    for (const kind of ['week', 'month'] as const) {
      const n = config.archivePacks[kind].days;
      for (let start = 0; start + n <= keys.length; start += 97) {
        const slice = keys.slice(start, start + n);
        const price = archivePackPrice(slice.map((k) => awards[k][3]), kind)!;
        const bronze = slice.reduce((s, k) => s + awards[k][1], 0);
        expect(bronze).toBeLessThan(price);
      }
    }
  });

  it('a pack is cheaper than the days one by one, and needs enough missed days', () => {
    const golds = keys.slice(0, 7).map((k) => awards[k][3]);
    const singles = golds.reduce((s, g) => s + archiveDayPrice(g), 0);
    expect(archivePackPrice(golds, 'week')!).toBeLessThan(singles);
    expect(archivePackPrice(golds.slice(0, 6), 'week')).toBeNull();
  });
});

describe('shop', () => {
  it('everything in the shop takes 40 to 50 percent of what a full gold run earns', () => {
    // Lumen left over is meant for boards (chapters, To lys, archive), not for dearer cosmetics.
    const earned = keys.reduce((s, k) => s + awards[k][3], 0);
    const share = shopTotal() / earned;
    expect(share).toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.5);
  });

  it('prices follow what an item is, not its place in the list', () => {
    // one cheap first item per category, every other item in it at the same price
    const groups = new Map<string, number[]>();
    for (const [k, p] of Object.entries(config.prices)) {
      const c = ['sea', 'washi', 'enamel', 'gem'].includes(k) ? 'material' : k.replace(/\d/g, '');
      groups.set(c, [...(groups.get(c) ?? []), p]);
    }
    for (const [c, ps] of groups) {
      const sorted = [...ps].sort((a, b) => a - b);
      expect(new Set(sorted.slice(1)).size, c).toBe(1);
      expect(sorted[0]!, c).toBeLessThan(sorted[1]!);
    }
  });

  it('every price is a positive whole number', () => {
    for (const p of Object.values(config.prices)) expect(Number.isInteger(p) && p > 0).toBe(true);
  });

  it('renewable sinks stay small next to a board', () => {
    expect(config.reveal).toBeLessThan(config.freeze);
    expect(config.twoLights).toBeGreaterThan(config.freeze);
  });
});
