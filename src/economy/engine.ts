// Glasslight economy engine.
//
// One rule drives everything: a board pays for the time it takes. A gold solve pays
// `rate` lumen per minute of the board's time budget, silver and bronze a fixed share of gold.
// Every price for access (chapters, single boards, archive days) is derived from those rewards,
// so access always costs a little more than the board pays back. Shop prices are fixed in config.
//
// The legacy game reads the same config through window.GLEconomy (public/legacy/js/economy.js,
// generated from config.json). These functions mirror the legacy formulas one to one, and
// tests/economy.test.ts checks them against the reward table the game ships with.

import raw from './config.json';

export type Rank = 0 | 1 | 2 | 3; // none, bronze, silver, gold
export type Mode = 'normal' | 'daily' | 'daily2' | 'archive' | 'archive2' | 'master';
export type PackKind = 'week' | 'month';

export interface EconomyConfig {
  version: string;
  rate: number;
  ratios: [number, number, number, number];
  minBoard: number;
  dailyMultiplier: number;
  masterMultiplier: number;
  streakStep: number;
  streakCap: number;
  access: number;
  minAccess: number;
  /** Lumen a bundle costs at least above what its boards pay at gold: covers the chapter bonuses
   *  (10 for completing, 15 for all stars) with a margin, so buying never pays for itself. */
  accessMargin: number;
  archive: number;
  minArchive: number;
  freeze: number;
  /** Lumen to continue in Mesterprøve after the last life. */
  masterContinue: number;
  reveal: number;
  twoLights: number;
  archivePacks: Record<PackKind, { days: number; min: number; factor: number }>;
  prices: Record<string, number>;
  products: Record<string, { lumen: number; discover_hints?: number }>;
  early: [number, number][];
  packs: Record<string, number>;
}

export const config = raw as unknown as EconomyConfig;
if (config.ratios.length !== 4) throw new Error("economy config: ratios must have 4 entries");

/** Round half to even, the rule the shipped reward table was generated with (10.5 -> 10, 6.5 -> 6). */
export function roundHalfEven(x: number): number {
  const f = Math.floor(x);
  const d = x - f;
  if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}

/** Rewards [none, bronze, silver, gold] for a board with this time budget in seconds. */
export function rewardsFor(seconds: number, c: EconomyConfig = config): [number, number, number, number] {
  const r = roundHalfEven;
  const gold = Math.max(c.minBoard, r((c.rate * seconds) / 60));
  return [0, Math.max(c.minBoard, r(gold * c.ratios[1])), Math.max(c.minBoard, r(gold * c.ratios[2])), gold];
}

/** Rewards [none, bronze, silver, gold] for a board whose gold reward is known (the geometry
 *  boards carry it): the same shares and rounding as rewardsFor. */
export function rewardsFromGold(gold: number, c: EconomyConfig = config): [number, number, number, number] {
  const r = roundHalfEven;
  return [0, Math.max(c.minBoard, r(gold * c.ratios[1])), Math.max(c.minBoard, r(gold * c.ratios[2])), Math.max(c.minBoard, gold)];
}

/** Medal press limits for a board with n lights: gold at most n + floor(n/10) presses, silver at
 *  most n + max(2, ceil(n/4)). The one formula for every family (kravspesifikasjon T3.7). */
export function pressLimits(n: number): { n: number; gold: number; silver: number } {
  return { n, gold: n + Math.floor(n / 10), silver: n + Math.max(2, Math.ceil(n * 0.25)) };
}

/** The medal for a solve: 3 gold, 2 silver, 1 bronze. */
export function medalFor(n: number, presses: number): 1 | 2 | 3 {
  const l = pressLimits(n);
  return presses <= l.gold ? 3 : presses <= l.silver ? 2 : 1;
}

/** Where a ledger entry's lumen comes from (kravspesifikasjon T3.10): bought with real money,
 *  earned by playing, or spent in the game. Every booking kind the game uses is listed, so a new
 *  kind cannot slip in without a decision (tests/economy.test.ts). */
export const ORIGIN: Readonly<Record<string, 'purchased' | 'earned' | 'spent'>> = Object.freeze({
  play_purchase: 'purchased',
  test_purchase: 'purchased',
  board: 'earned',
  geometry36: 'earned',
  streak: 'earned',
  milestone: 'earned',
  reward_ad: 'earned',
  reveal_credit: 'earned',
  archive: 'spent',
  archive2: 'spent',
  archive_pack: 'spent',
  archive2_pack: 'spent',
  bundle21: 'spent',
  single21: 'spent',
  chapter: 'spent',
  cosmetic: 'spent',
  freeze: 'spent',
  master_continue: 'spent',
  pack: 'spent',
  reveal: 'spent',
  geo_chapter: 'spent',
  geo_two: 'spent',
  // a lumen refund for a bought chapter that left the campaign (fase 5B): it gives back a spend
  geo_refund: 'spent',
});

export function origin(kind: string): 'purchased' | 'earned' | 'spent' | undefined {
  return ORIGIN[kind];
}

export function multiplier(mode: Mode, c: EconomyConfig = config): number {
  if (mode === 'daily' || mode === 'daily2') return c.dailyMultiplier;
  if (mode === 'master') return c.masterMultiplier;
  return 1;
}

/** What a solve pays, given the board's base reward table. Archive days pay like normal boards. */
export function payout(rewards: readonly number[], rank: Rank, mode: Mode = 'normal', c: EconomyConfig = config): number {
  return Math.round((rewards[rank] ?? 0) * multiplier(mode, c));
}

/** Daily streak bonus for a streak of `days` days. */
export function streakBonus(days: number, c: EconomyConfig = config): number {
  return Math.min(c.streakCap, c.streakStep * days);
}

/** Round to the nearest 5, never below 5. */
export const round5 = (x: number): number => Math.max(5, Math.round(x / 5) * 5);

/** Price to open one locked board. */
export function singleAccessPrice(gold: number, c: EconomyConfig = config): number {
  return Math.max(c.minAccess, round5(c.access * gold));
}

/** Price to open a set of locked boards at once (a chapter, or what is left of it). */
export function bundleAccessPrice(golds: readonly number[], c: EconomyConfig = config): number {
  if (!golds.length) return 0;
  const gold = golds.reduce((s, g) => s + g, 0);
  return Math.max(25, round5(Math.max(c.access * gold, gold + c.accessMargin)));
}

/** Price to replay one missed daily board from the archive. */
export function archiveDayPrice(gold: number, c: EconomyConfig = config): number {
  return Math.max(c.minArchive, round5(c.archive * gold));
}

/** Price of an archive pack from the day prices of the days it covers. */
export function archivePackTotal(dayPrices: readonly number[], kind: PackKind, c: EconomyConfig = config): number {
  return round5(c.archivePacks[kind].factor * dayPrices.reduce((s, p) => s + p, 0));
}

/** Price of an archive pack covering these missed days, or null when too few days are missing. */
export function archivePackPrice(golds: readonly number[], kind: PackKind, c: EconomyConfig = config): number | null {
  const p = c.archivePacks[kind];
  if (golds.length < p.min) return null;
  return archivePackTotal(golds.slice(0, p.days).map((g) => archiveDayPrice(g, c)), kind, c);
}

export const shopTotal = (c: EconomyConfig = config): number => Object.values(c.prices).reduce((s, p) => s + p, 0);
