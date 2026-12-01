// The nightly master lantern: one demanding board a day, a forgiving streak, rewards you
// cannot get anywhere else (blueprints and flame colours) and a spoiler-free result to share.
import type {Progress} from '../storage/progress';

export interface Streak {count: number; best: number; last: string | null; freezes: number; refillWeek: number; frozen: string[]}
export interface Flame {id: string; name: string; nights: number; hue: number; sat: number}

/** Flame colours unlocked by the best streak. The first one is everyone's. */
export const FLAMES: Flame[] = [
  {id: 'amber', name: 'Amber', nights: 0, hue: 0.09, sat: 1},
  {id: 'rose', name: 'Rose', nights: 3, hue: 0.96, sat: 0.85},
  {id: 'aurora', name: 'Aurora', nights: 7, hue: 0.4, sat: 0.9},
  {id: 'violet', name: 'Violet', nights: 14, hue: 0.77, sat: 0.85},
  {id: 'moon', name: 'Moonwhite', nights: 30, hue: 0.58, sat: 0.25},
];

const DAY = 86400000;
const toDate = (key: string) => new Date(key + 'T12:00:00');
export const dateKey = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const daysBetween = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / DAY);
/** Weeks since an arbitrary Monday, so a new week starts every Monday. */
const weekOf = (key: string) => Math.floor((toDate(key).getTime() - toDate('2024-01-01').getTime()) / (7 * DAY));

export function streakOf(progress: Progress): Streak {
  const p = progress as Progress & {streak?: Partial<Streak>};
  const s = p.streak && typeof p.streak === 'object' ? p.streak : {};
  const n = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
  const streak: Streak = {
    count: n(s.count, 0), best: n(s.best, 0), last: typeof s.last === 'string' ? s.last : null,
    freezes: Math.min(1, n(s.freezes, 1)), refillWeek: n(s.refillWeek, 0), frozen: Array.isArray(s.frozen) ? s.frozen.filter(x => typeof x === 'string').slice(-30) : [],
  };
  p.streak = streak;
  return streak;
}

/** One freeze a week: it refills every Monday (never more than one in hand). */
function refill(streak: Streak, today: string) {
  const w = weekOf(today);
  if (w > streak.refillWeek) { streak.freezes = 1; streak.refillWeek = w; }
}

/** The streak as it stands today: still alive if lit yesterday, or the day before with a freeze in hand. */
export function currentStreak(progress: Progress, today: string): {count: number; atRisk: boolean; litToday: boolean} {
  const s = streakOf(progress);
  refill(s, today);
  if (!s.last) return {count: 0, atRisk: false, litToday: false};
  const gap = daysBetween(s.last, today);
  if (gap === 0) return {count: s.count, atRisk: false, litToday: true};
  if (gap === 1) return {count: s.count, atRisk: false, litToday: false};
  if (gap === 2 && s.freezes > 0) return {count: s.count, atRisk: true, litToday: false};
  return {count: 0, atRisk: false, litToday: false};
}

export interface DailyResult {count: number; best: number; usedFreeze: boolean; newFlames: Flame[]; first: boolean}

/** Records tonight's master lantern. Safe to call again on replay (counts once per night). */
export function recordDaily(progress: Progress, today: string): DailyResult {
  const s = streakOf(progress);
  refill(s, today);
  const bestBefore = s.best;
  let usedFreeze = false, first = true;
  if (s.last === today) first = false;
  else {
    const gap = s.last ? daysBetween(s.last, today) : Infinity;
    if (gap === 1) s.count++;
    else if (gap === 2 && s.freezes > 0) {
      s.freezes--; usedFreeze = true; s.count++;
      const missed = new Date(toDate(today).getTime() - DAY);
      s.frozen.push(dateKey(missed));
    } else s.count = 1;
    s.last = today;
    s.best = Math.max(s.best, s.count);
  }
  const newFlames = FLAMES.filter(f => f.nights > bestBefore && f.nights <= s.best);
  return {count: s.count, best: s.best, usedFreeze, newFlames, first};
}

export const unlockedFlames = (progress: Progress) => FLAMES.filter(f => f.nights <= streakOf(progress).best);
export const nextFlame = (progress: Progress) => FLAMES.find(f => f.nights > streakOf(progress).best) || null;
export function selectedFlame(progress: Progress): Flame {
  const id = (progress as Progress & {flame?: string}).flame;
  return unlockedFlames(progress).find(f => f.id === id) || FLAMES[0];
}

/** Which mechanics the player has met on the path so far (the master lantern only uses those). */
export function knownMechanics(levels: {cons?: {type: string}[]; open?: boolean; k: number; wrap?: boolean}[], unlocked: number) {
  const seen = new Set<string>();
  let joined = false, wrap = false;
  for (let i = 0; i < Math.min(unlocked, levels.length); i++) {
    for (const c of levels[i].cons || []) seen.add(c.type);
    if (levels[i].k > 1 && !levels[i].open) joined = true;
    if (levels[i].wrap) wrap = true;
  }
  return {seen, joined, wrap};
}

export interface MasterRecipe {k: number; n: number; open: boolean; wrap: boolean; maxL: number; crystals: number; pairs: number; prisms: number; stars: number}
/**
 * Tonight's recipe: the hardest kind of lantern the player knows, plus up to two of the
 * mechanics they have met, chosen by the date so everyone on the same stage gets the same night.
 */
export function masterRecipe(date: string, known: ReturnType<typeof knownMechanics>): MasterRecipe {
  const day = toDate(date).getDay();
  const r: MasterRecipe = known.joined
    ? {k: day % 2 ? 6 : 5, n: 5, open: false, wrap: known.wrap, maxL: 5, crystals: 0, pairs: 0, prisms: 0, stars: 0}
    : {k: day % 2 ? 5 : 4, n: 5, open: true, wrap: false, maxL: 4, crystals: 0, pairs: 0, prisms: 0, stars: 0};
  const pool = ['crystal', 'prism', 'stars', 'pair'].filter(m => known.seen.has(m) && !(m === 'pair' && (r.open || r.k % 2)));
  for (let i = 0; i < Math.min(2, pool.length); i++) {
    const m = pool[(day + i * 2) % pool.length];
    if (m === 'crystal') r.crystals = Math.min(2, r.crystals + 1);
    if (m === 'prism') r.prisms = 1;
    if (m === 'stars') r.stars = 1;
    if (m === 'pair') r.pairs = 1;
  }
  return r;
}

/** A spoiler-free result, Wordle style. */
export function shareText({date, sides, n, mechanics, seconds, hints, conflicts, streak}: {date: string; sides: number; n: number; mechanics: string[]; seconds: number; hints: number; conflicts: number; streak: number}) {
  const t = `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  const stars = '★' + (conflicts === 0 ? '★' : '☆') + (hints === 0 ? '★' : '☆');
  const glass = '🟨'.repeat(Math.min(6, sides));
  return [
    `Glasslys · Master lantern ${date}`,
    `${glass} ${sides} sides · ${n}×${n}${mechanics.length ? ' · ' + mechanics.join(', ') : ''}`,
    `${stars}  ⏱ ${t}${hints ? `  💡${hints}` : ''}`,
    streak > 1 ? `🔥 ${streak} nights in a row` : '🔥 First night',
  ].join('\n');
}
