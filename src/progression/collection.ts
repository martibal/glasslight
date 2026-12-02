// The lantern collection: frame metals, glass finishes and flame colours that change how
// every lantern looks. Earned through the city, the chapters and the master lantern,
// and some can be bought with shards, so shards always have a use.
import type {Progress} from '../storage/progress';
import {cityOf, type BuildingId} from './city';
import {streakOf, FLAMES} from './daily';

export type Kind = 'frame' | 'glass' | 'flame' | 'backdrop';
export type How =
  | {building: BuildingId; tier: number}
  | {chapter: number}
  | {masters: number}
  | {streak: number}
  | {price: number}
  | {event: string}
  | {free: true};
export interface Item {id: string; kind: Kind; name: string; how: How; color?: string; rough?: number; finish?: string; hue?: number; sat?: number; backdrop?: string}

export const ITEMS: Item[] = [
  {id: 'frame-seaglass', kind: 'frame', name: 'Sea bronze', how: {price: 12}, color: '#338d83', rough: 0.48},
  {id: 'frame-porcelain', kind: 'frame', name: 'Ivory enamel', how: {price: 16}, color: '#eee2c8', rough: 0.24},
  {id: 'glass-satin', kind: 'glass', name: 'Satin', how: {price: 12}, finish: 'satin'},
  {id: 'glass-cut', kind: 'glass', name: 'Cut crystal', how: {price: 16}, finish: 'cut'},
  {id: 'flame-tide', kind: 'flame', name: 'Tide blue', how: {price: 12}, hue: 0.53, sat: 0.94},
  {id: 'flame-jade', kind: 'flame', name: 'Jade', how: {price: 16}, hue: 0.36, sat: 0.9},
  {id: 'backdrop-chapter', kind: 'backdrop', name: 'Chapter sky', how: {free: true}, backdrop: 'chapter'},
  {id: 'backdrop-mist', kind: 'backdrop', name: 'Silver mist', how: {price: 12}, backdrop: 'mist'},
  {id: 'backdrop-embers', kind: 'backdrop', name: 'Emberfall', how: {price: 16}, backdrop: 'embers'},
  // frames: the metal of posts, rings, cap and base ('chapter' keeps each chapter's own metalwork)
  {id: 'frame-chapter', kind: 'frame', name: 'Chapter metal', how: {free: true}},
  {id: 'frame-copper', kind: 'frame', name: 'Copper', how: {building: 'inn', tier: 2}, color: '#c4733f', rough: 0.32},
  {id: 'frame-brass', kind: 'frame', name: 'Brass', how: {building: 'belltower', tier: 2}, color: '#d4a64a', rough: 0.28},
  {id: 'frame-iron', kind: 'frame', name: 'Black iron', how: {price: 120}, color: '#3a3a40', rough: 0.55},
  {id: 'frame-verdigris', kind: 'frame', name: 'Verdigris', how: {chapter: 0}, color: '#5f9e8a', rough: 0.6},
  {id: 'frame-silver', kind: 'frame', name: 'Silver', how: {building: 'inn', tier: 3}, color: '#d6dbe2', rough: 0.22},
  {id: 'frame-rose', kind: 'frame', name: 'Rose gold', how: {building: 'belltower', tier: 3}, color: '#e2a08a', rough: 0.25},
  {id: 'frame-gold', kind: 'frame', name: 'Gold', how: {building: 'inn', tier: 4}, color: '#f2c75c', rough: 0.2},
  {id: 'frame-obsidian', kind: 'frame', name: 'Obsidian', how: {masters: 10}, color: '#1c1830', rough: 0.15},
  // glass finishes
  {id: 'glass-classic', kind: 'glass', name: 'Classic', how: {free: true}, finish: 'classic'},
  {id: 'glass-frosted', kind: 'glass', name: 'Frosted', how: {building: 'glassworks', tier: 2}, finish: 'frosted'},
  {id: 'glass-pastel', kind: 'glass', name: 'Pastel', how: {price: 150}, finish: 'pastel'},
  {id: 'glass-stained', kind: 'glass', name: 'Cathedral', how: {building: 'glassworks', tier: 3}, finish: 'stained'},
  {id: 'glass-amber', kind: 'glass', name: 'Amber', how: {chapter: 1}, finish: 'amber'},
  {id: 'glass-opal', kind: 'glass', name: 'Opal', how: {building: 'glassworks', tier: 4}, finish: 'opal'},
  {id: 'glass-night', kind: 'glass', name: 'Night', how: {masters: 5}, finish: 'night'},
  {id: 'glass-aurora', kind: 'glass', name: 'Aurora', how: {price: 400}, finish: 'aurora'},
  // weekly event exclusives
  {id: 'frame-festival', kind: 'frame', name: 'Festival red', how: {event: 'Lantern Festival'}, color: '#c8362e', rough: 0.3},
  {id: 'glass-rime', kind: 'glass', name: 'Rime', how: {event: 'Frost Week'}, finish: 'rime'},
  {id: 'frame-starlit', kind: 'frame', name: 'Starlit', how: {event: 'Star Shower'}, color: '#7f9cff', rough: 0.18},
  {id: 'glass-harvest', kind: 'glass', name: 'Harvest', how: {event: 'Harvest Moon'}, finish: 'harvest'},
  // flames come from the master lantern streak
  ...FLAMES.map(f => ({id: 'flame-' + f.id, kind: 'flame' as Kind, name: f.name, how: (f.nights ? {streak: f.nights} : {free: true}) as How, hue: f.hue, sat: f.sat})),
];

interface CollectionState {bought: string[]; equipped: Partial<Record<Kind, string>>; seen: string[]}
export function collectionOf(progress: Progress): CollectionState {
  const p = progress as Progress & {collection?: Partial<CollectionState>; flame?: string};
  const c = p.collection && typeof p.collection === 'object' ? p.collection : {};
  const ids = new Set(ITEMS.map(i => i.id));
  const list = (v: unknown) => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && ids.has(x)) : []);
  const eq = c.equipped && typeof c.equipped === 'object' ? c.equipped : {};
  const state: CollectionState = {bought: list(c.bought), equipped: {}, seen: list(c.seen)};
  for (const k of ['frame', 'glass', 'flame', 'backdrop'] as Kind[]) if (typeof eq[k] === 'string' && ITEMS.some(i => i.id === eq[k] && i.kind === k)) state.equipped[k] = eq[k];
  // earlier saves stored the flame on its own
  if (!state.equipped.flame && typeof p.flame === 'string') if (ITEMS.some(i => i.id === 'flame-' + p.flame && i.kind === 'flame')) state.equipped.flame = 'flame-' + p.flame;
  p.collection = state;
  return state;
}

const mastersLit = (progress: Progress) => Object.keys(progress.done).filter(id => id.startsWith('daily-')).length;
function chapterDone(progress: Progress, levels: {id: string; ch: number}[], ch: number) {
  const list = levels.filter(l => l.ch === ch);
  return list.length > 0 && list.every(l => progress.done[l.id]);
}

/** Is the item earned (or bought)? */
export function owns(progress: Progress, levels: {id: string; ch: number}[], item: Item): boolean {
  const h = item.how as Record<string, unknown>;
  if ('free' in h) return true;
  if ('price' in h) return collectionOf(progress).bought.includes(item.id);
  if ('building' in h) return cityOf(progress).tiers[h.building as BuildingId] >= (h.tier as number);
  if ('chapter' in h) return chapterDone(progress, levels, h.chapter as number);
  if ('masters' in h) return mastersLit(progress) >= (h.masters as number);
  if ('streak' in h) return streakOf(progress).best >= (h.streak as number);
  if ('event' in h) { const ev = (progress as Progress & {eventItems?: string[]}).eventItems; return Array.isArray(ev) && ev.includes(item.id); }
  return false;
}

/** Plain-language unlock condition for locked items. */
export function howText(item: Item): string {
  const h = item.how as Record<string, unknown>;
  const names: Record<string, string> = {glassworks: 'the Glassworks', inn: 'the Lantern Inn', belltower: 'the Bell Tower'};
  if ('price' in h) return `${h.price} shards`;
  if ('building' in h) return `Restore ${names[h.building as string]} to tier ${h.tier}`;
  if ('chapter' in h) return `Finish chapter ${(h.chapter as number) + 1}`;
  if ('masters' in h) return `Light ${h.masters} master lanterns`;
  if ('streak' in h) return `${h.streak}-night streak`;
  if ('event' in h) return `${h.event} event`;
  return '';
}

export function buy(progress: Progress, levels: {id: string; ch: number}[], id: string): boolean {
  const item = ITEMS.find(i => i.id === id), h = item?.how as Record<string, unknown> | undefined;
  if (!item || !h || !('price' in h) || owns(progress, levels, item)) return false;
  const w = cityOf(progress).wallet;
  if (w.shards < (h.price as number)) return false;
  w.shards -= h.price as number;
  collectionOf(progress).bought.push(id);
  return true;
}

export function equip(progress: Progress, levels: {id: string; ch: number}[], id: string): boolean {
  const item = ITEMS.find(i => i.id === id);
  if (!item || !owns(progress, levels, item)) return false;
  collectionOf(progress).equipped[item.kind] = id;
  if (item.kind === 'flame') (progress as Progress & {flame?: string}).flame = id.replace('flame-', '');
  return true;
}

export function equipped(progress: Progress, levels: {id: string; ch: number}[], kind: Kind): Item {
  const id = collectionOf(progress).equipped[kind];
  const item = ITEMS.find(i => i.id === id && i.kind === kind);
  return item && owns(progress, levels, item) ? item : ITEMS.find(i => i.kind === kind && 'free' in i.how)!;
}

/** Items earned since the player last looked at the collection (for the badge and a toast). */
export function newlyEarned(progress: Progress, levels: {id: string; ch: number}[]): Item[] {
  const seen = new Set(collectionOf(progress).seen);
  return ITEMS.filter(i => !('free' in i.how) && !('price' in i.how) && owns(progress, levels, i) && !seen.has(i.id));
}
export function markSeen(progress: Progress, levels: {id: string; ch: number}[]) {
  const owned = ITEMS.filter(i => owns(progress, levels, i)).map(i => i.id);
  const c = collectionOf(progress);
  c.seen = [...new Set([...c.seen,...owned])];
}

/** Preview is a value, never equipment or a transaction. */
export function previewLook(progress: Progress, levels: {id:string;ch:number}[], id?: string): Record<Kind,Item> {
  const copy = structuredClone(progress);
  const look = Object.fromEntries((['frame','glass','flame','backdrop'] as Kind[]).map(k => [k,equipped(copy,levels,k)])) as Record<Kind,Item>;
  const item = ITEMS.find(i => i.id === id);
  if (item) look[item.kind] = item;
  return look;
}
