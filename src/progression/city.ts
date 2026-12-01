// The Living City: resources earned from lanterns and spent on restoring buildings.
// Pure logic, no DOM or rendering, so economy and progression can be unit-tested.
import type {Progress} from '../storage/progress';

export type BuildingId = 'glassworks' | 'inn' | 'belltower';
export interface Wallet {shards: number; blueprints: number}
export interface CityState {
  wallet: Wallet;
  /** Restoration tier per building: 1 = ruined … 4 = legendary. */
  tiers: Record<BuildingId, number>;
  /** What each lantern has already paid out, so stars are rewarded once. */
  paid: Record<string, {lit?: boolean; clear?: boolean; noHint?: boolean; perfect?: boolean}>;
  /** District completion bonuses already granted. */
  districts: Record<string, boolean>;
}
export interface Cost {shards: number; blueprints: number}
export interface Tier {name: string; story: string; unlock: string}
export interface Building {id: BuildingId; name: string; district: number; tiers: Tier[]; costs: Cost[]}

export const MAX_TIER = 4;

export const BUILDINGS: Building[] = [
  {
    id: 'glassworks', name: 'The Old Glassworks', district: 0,
    tiers: [
      {name: 'Abandoned workshop', story: 'A broken roof, dark windows and cold furnaces.', unlock: ''},
      {name: 'Restored workshop', story: 'The windows glow again and the doors are open.', unlock: 'Workshop lanterns I: three new lanterns'},
      {name: 'Master workshop', story: 'A crystal kiln roars and the glassblowers are back.', unlock: 'Workshop lanterns II: three harder lanterns'},
      {name: 'Legendary glassworks', story: 'A monument of glass that the whole harbour can see.', unlock: 'The Master Lantern: an exclusive challenge'},
    ],
    costs: [{shards: 0, blueprints: 0}, {shards: 60, blueprints: 0}, {shards: 250, blueprints: 1}, {shards: 500, blueprints: 2}],
  },
  {
    id: 'inn', name: 'The Lantern Inn', district: 0,
    tiers: [
      {name: 'Shuttered inn', story: 'Boarded windows and an empty terrace.', unlock: ''},
      {name: 'Open inn', story: 'Tables on the terrace and a warm light inside.', unlock: 'Every new lantern restores 2 hints instead of 1'},
      {name: 'Busy inn', story: 'Music, voices and lanterns strung over the terrace.', unlock: "Tonight's lantern pays double shards"},
      {name: 'Grand inn', story: 'The finest house on the waterfront.', unlock: 'All lanterns pay 50% more shards'},
    ],
    costs: [{shards: 0, blueprints: 0}, {shards: 40, blueprints: 0}, {shards: 200, blueprints: 1}, {shards: 400, blueprints: 2}],
  },
  {
    id: 'belltower', name: 'The Harbour Bell Tower', district: 0,
    tiers: [
      {name: 'Silent tower', story: 'The bell fell long ago and the clock has stopped.', unlock: ''},
      {name: 'Ringing tower', story: 'The bell is back and rings over the water.', unlock: 'A second voice joins the harbour music'},
      {name: 'Clockwork tower', story: 'The clock turns, and the boats and gulls return.', unlock: 'The harbour comes alive: boats and gulls'},
      {name: 'The Great Bell', story: 'A golden bell crowns the tower, a landmark of the Quay.', unlock: 'The bell rings for every lantern you light'},
    ],
    costs: [{shards: 0, blueprints: 0}, {shards: 50, blueprints: 0}, {shards: 220, blueprints: 1}, {shards: 450, blueprints: 2}],
  },
];

export const REWARD = {lit: 20, clear: 10, noHint: 10, replay: 5, perfectBlueprint: 1, districtBlueprint: 1, workshop: 25, daily: 40};

export function defaultCity(): CityState {
  return {wallet: {shards: 0, blueprints: 0}, tiers: {glassworks: 1, inn: 1, belltower: 1}, paid: {}, districts: {}};
}

/** Fills in missing or damaged city data (old saves have none). */
export function cityOf(progress: Progress): CityState {
  const holder = progress as Progress & {city?: unknown};
  const raw = holder.city;
  const city = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Partial<CityState> & Record<string, unknown>;
  const num = (v: unknown, min: number, max: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : d);
  const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  const wallet = (obj(city.wallet) || {}) as Partial<Wallet>;
  city.wallet = {shards: num(wallet.shards, 0, 1e7, 0), blueprints: num(wallet.blueprints, 0, 1e5, 0)};
  const tiers = (obj(city.tiers) || {}) as Partial<Record<BuildingId, number>>;
  city.tiers = {} as Record<BuildingId, number>;
  for (const b of BUILDINGS) city.tiers[b.id] = num(tiers[b.id], 1, MAX_TIER, 1);
  city.paid = (obj(city.paid) || {}) as CityState['paid'];
  city.districts = (obj(city.districts) || {}) as CityState['districts'];
  holder.city = city;
  return city as CityState;
}

export const tierOf = (progress: Progress, id: BuildingId) => cityOf(progress).tiers[id];
export const buildingById = (id: BuildingId) => BUILDINGS.find(b => b.id === id)!;
export function nextCost(progress: Progress, id: BuildingId): Cost | null {
  const t = tierOf(progress, id);
  return t >= MAX_TIER ? null : buildingById(id).costs[t];
}
export function canRestore(progress: Progress, id: BuildingId): boolean {
  const cost = nextCost(progress, id), w = cityOf(progress).wallet;
  return !!cost && w.shards >= cost.shards && w.blueprints >= cost.blueprints;
}
/** Spends the cost and raises the building one tier. Returns the new tier, or null if not possible. */
export function restore(progress: Progress, id: BuildingId): number | null {
  if (!canRestore(progress, id)) return null;
  const city = cityOf(progress), cost = nextCost(progress, id)!;
  city.wallet.shards -= cost.shards;
  city.wallet.blueprints -= cost.blueprints;
  city.tiers[id]++;
  return city.tiers[id];
}

export interface RewardLine {label: string; shards: number; blueprints: number}
export interface Reward {shards: number; blueprints: number; lines: RewardLine[]}
interface LevelLike {id: string; ch: number; daily?: boolean; workshop?: boolean; event?: boolean; k?: number; n?: number}

/** Rewards scale with the size of the board: a 4×4 pane pays a fraction of a full lantern. */
export function sizeFactor(level: LevelLike): number {
  if (!level.k || !level.n) return 1;
  return Math.min(1.6, (level.k * level.n * level.n) / 75);
}
/** Small boards are for learning; blueprints come from real lanterns. */
const paysBlueprints = (level: LevelLike) => sizeFactor(level) >= 0.9;

/**
 * Pays out for a completed lantern. Each star pays once, the first time it is earned;
 * a plain replay pays a small amount. Call after recordCompletion has updated progress.done.
 */
export function rewardCompletion(progress: Progress, levels: LevelLike[], level: LevelLike, conflictCount: number, hintCount: number): Reward {
  const city = cityOf(progress), paid = city.paid[level.id] || (city.paid[level.id] = {});
  const lines: RewardLine[] = [];
  const f = level.daily ? 1 : sizeFactor(level);
  const add = (label: string, shards: number, blueprints = 0) => lines.push({label, shards: shards && Math.max(1, Math.round(shards * f)), blueprints});
  const clear = conflictCount === 0, noHint = hintCount === 0;
  if (!paid.lit) {
    paid.lit = true;
    add(level.daily ? 'Master lantern' : level.event ? 'Event lantern' : level.workshop ? 'Workshop lantern' : 'Lantern lit', level.daily ? REWARD.daily : level.workshop || level.event ? REWARD.workshop : REWARD.lit, level.daily ? 1 : 0);
  } else add('Played again', REWARD.replay);
  if (clear && !paid.clear) { paid.clear = true; add('No conflicts', REWARD.clear); }
  if (noHint && !paid.noHint) { paid.noHint = true; add('No hints', REWARD.noHint); }
  if (clear && noHint && !paid.perfect && !level.daily && !level.event && paysBlueprints(level)) { paid.perfect = true; add('Flawless', 0, REWARD.perfectBlueprint); }
  // Bonuses from restored buildings.
  if (level.daily && city.tiers.inn >= 3) lines.push({label: 'The Lantern Inn', shards: lines.reduce((s, l) => s + l.shards, 0), blueprints: 0});
  if (city.tiers.inn >= 4) lines.push({label: 'Grand inn', shards: Math.round(lines.reduce((s, l) => s + l.shards, 0) * 0.5), blueprints: 0});
  // Finishing a whole district once pays a blueprint.
  if (level.ch >= 0 && !level.workshop && !level.event && !city.districts[level.ch]) {
    const district = levels.filter(l => l.ch === level.ch);
    if (district.length && district.every(l => progress.done[l.id])) {
      city.districts[level.ch] = true;
      add('District restored', 0, REWARD.districtBlueprint);
    }
  }
  const shards = lines.reduce((s, l) => s + l.shards, 0), blueprints = lines.reduce((s, l) => s + l.blueprints, 0);
  city.wallet.shards += shards;
  city.wallet.blueprints += blueprints;
  return {shards, blueprints, lines};
}

/** Extra hints granted for a first clear (the inn raises it from 1 to 2). */
export const hintsPerNewLantern = (progress: Progress) => (tierOf(progress, 'inn') >= 2 ? 2 : 1);

/** Workshop lantern series unlocked by the glassworks: ids and generator recipes. */
export interface WorkshopRecipe {id: string; name: string; seed: string; k: number; n: number; crystals: number; pairs: number; prisms: number; stars: number; series: number}
export const WORKSHOP: WorkshopRecipe[] = [
  {id: 'ws-1', name: 'Kiln Spark', seed: 'ws1', k: 4, n: 5, crystals: 0, pairs: 0, prisms: 0, stars: 0, series: 1},
  {id: 'ws-2', name: 'Bellows', seed: 'ws2', k: 5, n: 5, crystals: 1, pairs: 0, prisms: 0, stars: 0, series: 1},
  {id: 'ws-3', name: 'Molten Thread', seed: 'ws3', k: 4, n: 5, crystals: 1, pairs: 1, prisms: 0, stars: 0, series: 1},
  {id: 'ws-4', name: 'Annealer', seed: 'ws4', k: 5, n: 5, crystals: 2, pairs: 0, prisms: 0, stars: 0, series: 2},
  {id: 'ws-5', name: 'Cullet', seed: 'ws5', k: 6, n: 5, crystals: 1, pairs: 1, prisms: 1, stars: 0, series: 2},
  {id: 'ws-6', name: 'Crown Glass', seed: 'ws6', k: 6, n: 5, crystals: 2, pairs: 1, prisms: 0, stars: 1, series: 2},
  {id: 'ws-master', name: 'The Master Lantern', seed: 'wsm', k: 6, n: 5, crystals: 1, pairs: 1, prisms: 1, stars: 1, series: 3},
];
export function workshopUnlocked(progress: Progress): WorkshopRecipe[] {
  const t = tierOf(progress, 'glassworks');
  return WORKSHOP.filter(r => r.series <= t - 1);
}

/** 0..1: how far the harbour has come. Drives music layers and ambient life. */
export function cityLife(progress: Progress, levels: LevelLike[]): number {
  const city = cityOf(progress);
  const quay = levels.filter(l => l.ch === 0), lit = quay.filter(l => progress.done[l.id]).length / Math.max(1, quay.length);
  const tiers = BUILDINGS.reduce((s, b) => s + (city.tiers[b.id] - 1), 0) / (BUILDINGS.length * (MAX_TIER - 1));
  return Math.min(1, lit * 0.5 + tiers * 0.5);
}
