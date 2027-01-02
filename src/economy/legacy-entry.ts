// Bundled by scripts/gen-economy.mjs into public/legacy/js/economy.js, a classic script that runs
// before the legacy game. It gives the legacy code the config values and the engine's formulas,
// so rewards and prices are computed by the same code the tests check.

import {
  archiveDayPrice,
  archivePackTotal,
  bundleAccessPrice,
  config,
  medalFor,
  origin,
  pressLimits,
  rewardsFromGold,
  payout,
  singleAccessPrice,
  streakBonus,
  type Mode,
  type PackKind,
  type Rank,
} from './engine';

const engine = Object.freeze({
  payout: (rewards: readonly number[], rank: number, mode: string = 'normal') => payout(rewards, rank as Rank, mode as Mode),
  singleAccessPrice: (gold: number) => singleAccessPrice(gold),
  bundleAccessPrice: (golds: readonly number[]) => bundleAccessPrice(golds),
  archiveDayPrice: (gold: number) => archiveDayPrice(gold),
  archivePackTotal: (dayPrices: readonly number[], kind: string) => archivePackTotal(dayPrices, kind as PackKind),
  streakBonus: (days: number) => streakBonus(days),
  rewardsFromGold: (gold: number) => rewardsFromGold(gold),
  pressLimits: (n: number) => pressLimits(n),
  medalFor: (n: number, presses: number) => medalFor(n, presses),
  origin: (kind: string) => origin(kind),
});

(window as unknown as { GLEconomy: unknown }).GLEconomy = Object.freeze({ ...config, engine });
