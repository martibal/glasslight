// The weekly rhythm: three goals and a chest, plus a themed event of seven lanterns with a
// look you can only earn that week. Weeks start on Monday. All local, no server.
import type {Progress} from '../storage/progress';
import {cityOf, BUILDINGS, nextCost, buildingById} from './city';
import {currentStreak} from './daily';

const DAY = 86400000;
const toDate = (key: string) => new Date(key + 'T12:00:00');
/** Weeks since Monday 1 January 2024. */
export const weekOf = (key: string) => Math.floor((toDate(key).getTime() - toDate('2024-01-01').getTime()) / (7 * DAY));
export const daysLeftInWeek = (key: string) => 7 - ((toDate(key).getDay() + 6) % 7);

export interface Event {id: string; name: string; theme: string; item: string; palette: number}
/** Rotating weekly events; each awards an exclusive look for finishing all seven lanterns. */
export const EVENTS: Event[] = [
  {id: 'festival', name: 'Lantern Festival', theme: 'Red and gold lanterns over the harbour', item: 'frame-festival', palette: 5},
  {id: 'frost', name: 'Frost Week', theme: 'Rime on every pane', item: 'glass-rime', palette: 1},
  {id: 'stars', name: 'Star Shower', theme: 'Falling stars over Star Hill', item: 'frame-starlit', palette: 4},
  {id: 'harvest', name: 'Harvest Moon', theme: 'A great orange moon over the fields', item: 'glass-harvest', palette: 0},
];
export const eventOf = (week: number) => EVENTS[((week % EVENTS.length) + EVENTS.length) % EVENTS.length];
export const EVENT_SIZE = 7;
export const eventLanternId = (week: number, i: number) => `ev-${week}-${i}`;

export type GoalKind = 'lit' | 'flawless' | 'master' | 'restore' | 'event';
export interface Goal {kind: GoalKind; target: number; text: string; shards: number}
const GOAL_POOL: Goal[][] = [
  [{kind: 'lit', target: 15, text: 'Light 15 lanterns', shards: 40}, {kind: 'lit', target: 25, text: 'Light 25 lanterns', shards: 60}],
  [{kind: 'flawless', target: 6, text: 'Light 6 lanterns flawlessly', shards: 50}, {kind: 'flawless', target: 10, text: 'Light 10 lanterns flawlessly', shards: 70}],
  [{kind: 'master', target: 3, text: 'Light 3 master lanterns', shards: 60}, {kind: 'event', target: 4, text: 'Light 4 event lanterns', shards: 50}, {kind: 'restore', target: 1, text: 'Restore a building', shards: 40}],
];
/** Three goals for the week, one from each group, rotating by week. */
export const goalsOf = (week: number): Goal[] => GOAL_POOL.map((g, i) => g[(week + i) % g.length]);
export const CHEST = {shards: 80, blueprints: 1};

export interface WeekState {week: number; counts: Record<GoalKind, number>; claimed: number[]; chest: boolean; eventItem: boolean}
export function weekState(progress: Progress, today: string): WeekState {
  const p = progress as Progress & {week?: Partial<WeekState>};
  const week = weekOf(today);
  const zero = (): Record<GoalKind, number> => ({lit: 0, flawless: 0, master: 0, restore: 0, event: 0});
  if (!p.week || p.week.week !== week || typeof p.week.counts !== 'object') p.week = {week, counts: zero(), claimed: [], chest: false, eventItem: false};
  const w = p.week as WeekState;
  for (const k of Object.keys(zero()) as GoalKind[]) w.counts[k] = Math.max(0, Math.floor(Number(w.counts[k]) || 0));
  if (!Array.isArray(w.claimed)) w.claimed = [];
  w.chest = !!w.chest; w.eventItem = !!w.eventItem;
  return w;
}

export interface WeekReward {goals: Goal[]; chest: boolean; shards: number; blueprints: number}
/** Counts an action towards this week's goals and pays out goals as they complete. */
export function track(progress: Progress, today: string, add: Partial<Record<GoalKind, number>>): WeekReward {
  const w = weekState(progress, today), goals = goalsOf(w.week), out: WeekReward = {goals: [], chest: false, shards: 0, blueprints: 0};
  for (const [k, v] of Object.entries(add)) w.counts[k as GoalKind] += v || 0;
  goals.forEach((g, i) => {
    if (!w.claimed.includes(i) && w.counts[g.kind] >= g.target) { w.claimed.push(i); out.goals.push(g); out.shards += g.shards; }
  });
  if (!w.chest && w.claimed.length === goals.length) { w.chest = true; out.chest = true; out.shards += CHEST.shards; out.blueprints += CHEST.blueprints; }
  const wallet = cityOf(progress).wallet;
  wallet.shards += out.shards; wallet.blueprints += out.blueprints;
  return out;
}

/** Event progress this week, and whether the exclusive look is now earned. */
export function eventProgress(progress: Progress, today: string) {
  const week = weekOf(today), ev = eventOf(week);
  const lit = Array.from({length: EVENT_SIZE}, (_, i) => !!progress.done[eventLanternId(week, i)]);
  return {week, event: ev, lit, count: lit.filter(Boolean).length, complete: lit.every(Boolean)};
}
/** Grants the event look (and a blueprint) once, when all seven lanterns are lit. */
export function claimEvent(progress: Progress, today: string): boolean {
  const ep = eventProgress(progress, today), w = weekState(progress, today);
  if (!ep.complete || w.eventItem) return false;
  w.eventItem = true;
  const p = progress as Progress & {eventItems?: string[]};
  p.eventItems = Array.isArray(p.eventItems) ? p.eventItems : [];
  if (!p.eventItems.includes(ep.event.item)) p.eventItems.push(ep.event.item);
  cityOf(progress).wallet.blueprints += 1;
  return true;
}

export interface EventRecipe {k: number; n: number; open: boolean; wrap: boolean; maxL: number; crystals: number; prisms: number; stars: number}
/** Event lanterns grow through the week: the first is gentle, the seventh is a proper test. */
export function eventRecipe(i: number, known: {seen: Set<string>; joined: boolean; wrap: boolean}): EventRecipe {
  const joined = known.joined && i >= 3;
  const r: EventRecipe = {k: 3 + Math.min(3, Math.floor(i / 2)), n: i === 0 ? 5 : 5, open: !joined, wrap: joined && known.wrap, maxL: Math.min(5, 2 + Math.floor(i / 2)), crystals: 0, prisms: 0, stars: 0};
  if (r.open && r.k > 5) r.k = 5;
  if (i >= 4 && known.seen.has('crystal')) r.crystals = 1;
  if (i >= 5 && known.seen.has('prism')) r.prisms = 1;
  if (i === 6 && known.seen.has('stars')) r.stars = 1;
  return r;
}

export interface NextUp {text: string; detail: string; kind: string}
/**
 * The nearest goals worth coming back for, closest first: shown on the home screen so every
 * session ends with something almost within reach.
 */
export function nextUp(progress: Progress, levels: {id: string; ch: number; k: number; open?: boolean; wrap?: boolean; cons?: {type: string}[]}[], today: string): NextUp[] {
  const out: (NextUp & {score: number})[] = [];
  const wallet = cityOf(progress).wallet;
  for (const b of BUILDINGS) {
    const cost = nextCost(progress, b.id);
    if (!cost) continue;
    const need = Math.max(0, cost.shards - wallet.shards), needBp = Math.max(0, cost.blueprints - wallet.blueprints);
    const tier = buildingById(b.id).tiers[cityOf(progress).tiers[b.id]];
    if (!need && !needBp) out.push({kind: 'restore', text: `Restore ${b.name}`, detail: `Ready now · ${tier.name}`, score: 0});
    else if (!needBp) out.push({kind: 'restore', text: `${need} shards to restore ${b.name}`, detail: tier.unlock, score: need / 10});
  }
  const i = Math.min(progress.unlocked, levels.length) - 1;
  const cur = levels[Math.max(0, i)];
  if (cur) {
    const chapter = levels.filter(l => l.ch === cur.ch), left = chapter.filter(l => !progress.done[l.id]).length;
    if (left > 0 && left <= 10) out.push({kind: 'chapter', text: `${left} lantern${left === 1 ? '' : 's'} to finish this chapter`, detail: 'A blueprint and a new district', score: left});
    const seen = new Set(levels.slice(0, i).flatMap(l => (l.cons || []).map(c => c.type)));
    for (let j = i; j < Math.min(levels.length, i + 12); j++) {
      const fresh = (levels[j].cons || []).find(c => !seen.has(c.type));
      const shape = j > 0 && levels[j].k > 1 && levels.slice(0, j).every(l => l.k === 1) ? 'Lanterns' : j > 0 && !levels[j].open && levels[j].k > 1 && levels.slice(0, j).every(l => l.k === 1 || l.open) ? 'Joined sides' : null;
      const name = fresh ? ({crystal: 'Crystals', pair: 'Pairs', prism: 'Prisms', stars: 'Constellations'} as Record<string, string>)[fresh.type] : shape;
      if (name) { const d = j - i; out.push({kind: 'new', text: d === 0 ? `New this lantern: ${name}` : `${d} lantern${d === 1 ? '' : 's'} to something new: ${name}`, detail: 'A new kind of glass', score: d * 0.8}); break; }
    }
  }
  const st = currentStreak(progress, today);
  if (progress.unlocked > 20 && !st.litToday) out.push({kind: 'master', text: st.atRisk ? 'Your streak needs tonight’s master lantern' : 'Tonight’s master lantern is waiting', detail: st.count ? `🔥 ${st.count} nights` : 'A blueprint every night', score: st.atRisk ? -1 : 2});
  return out.sort((a, b) => a.score - b.score).slice(0, 2).map(({score, ...r}) => r);
}
