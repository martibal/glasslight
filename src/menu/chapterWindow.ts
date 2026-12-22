// The chapter window: a family's chapters as the panes of a lit glass window, standing in the
// same night landscape as the splash screen. A pane lights up as its chapter is completed, the
// frame and the sky behind warm up with the family's progress, and a tap on a pane chooses the
// chapter. Klassisk and Formbrett (one light) have windows so far (WINDOWS below); the explore
// screen (explore.ts) draws them.
//
// The picture is pre-rendered in Blender (tools/menu/window3d.py). Only whole layers are shipped:
//   s0..s7  the window with chapters 1..k lit and the surroundings at progress k/7
//   lit     every pane lit, without numerals (cut out to fill a pane that is part done)
//   rim     every pane dark with warm light at the edges (cut out for the next chapter to open)
//   num     bright numerals on a transparent background (cut out for open chapters)
// The pane outlines (klassiskWindow.json, window-<name>.json) are in pixels of those images.
// Each window is rendered by tools/menu/window-family.sh.

import './chapterWindow.css';
import klassisk from './klassiskWindow.json';
import formbrett from './window-formbrett.json';

export interface Chapter {
  family: number;
  chapter: number;
  keys: string[];
}
export interface Journey {
  ranks: Record<string, number>;
}
/** The parts of the legacy economy (G13) the window reads. */
export interface Rules {
  open(e: Journey, c: Chapter): boolean;
  accessible(e: Journey, key: string): boolean;
}

export type PaneKind = 'lit' | 'open' | 'next' | 'locked';
export interface Pane {
  chapter: Chapter;
  kind: PaneKind;
  solved: number;
  stars: number;
  maxStars: number;
  /** Share of the pane that glows: solved boards of all boards. */
  fill: number;
  /** The next unsolved board the player can play in this chapter. */
  nextKey: string | null;
}
export interface WindowState {
  panes: Pane[];
  /** Leading chapters that are completed: picks the base picture s0..s7. */
  litPrefix: number;
  /** The chapter the window opens on. */
  focus: number;
}

/** Stars a chapter needs before the next one opens; mirrors G13's gate. */
export const gate = (c: Chapter): number => (c.keys.length >= 10 ? 20 : Math.floor((c.keys.length * 3 * 2) / 3));

export function windowState(chapters: readonly Chapter[], e: Journey, rules: Rules, current: number | null): WindowState {
  const sorted = [...chapters].sort((a, b) => a.chapter - b.chapter);
  let firstLockedSeen = false;
  const panes = sorted.map((c): Pane => {
    const solved = c.keys.filter((k) => (e.ranks[k] ?? 0) > 0).length;
    const stars = c.keys.reduce((n, k) => n + (e.ranks[k] ?? 0), 0);
    const open = rules.open(e, c);
    let kind: PaneKind;
    if (solved === c.keys.length) kind = 'lit';
    else if (open) kind = 'open';
    else if (!firstLockedSeen) {
      kind = 'next';
      firstLockedSeen = true;
    } else kind = 'locked';
    const nextKey = c.keys.find((k) => !(e.ranks[k] ?? 0) && rules.accessible(e, k)) ?? null;
    return { chapter: c, kind, solved, stars, maxStars: c.keys.length * 3, fill: solved / c.keys.length, nextKey };
  });
  let litPrefix = 0;
  while (litPrefix < panes.length && panes[litPrefix]!.kind === 'lit') litPrefix++;
  const firstOpen = panes.findIndex((p) => p.kind === 'open');
  const at = current !== null ? panes.findIndex((p) => p.chapter.chapter === current) : -1;
  const focus = at >= 0 && panes[at]!.kind !== 'locked' ? at : firstOpen >= 0 ? firstOpen : Math.max(0, Math.min(litPrefix, panes.length - 1));
  return { panes, litPrefix, focus };
}

export type Lang = 'nb' | 'en';
export interface Lines {
  title: string;
  progress: string;
  status: string;
  hint: string;
  action: { label: string; kind: 'play' | 'chapter' } | null;
  secondary: string | null;
}

/** All the words under the window for the chosen pane. */
export function lines(state: WindowState, i: number, lang: Lang): Lines {
  const p = state.panes[i]!;
  const n = p.chapter.chapter;
  const nb = lang === 'nb';
  const title = nb ? `Kapittel ${n}` : `Chapter ${n}`;
  const total = p.chapter.keys.length;
  const next = state.panes[i + 1];
  if (p.kind === 'locked' || p.kind === 'next') {
    const prev = state.panes[i - 1];
    const need = prev ? Math.max(0, gate(prev.chapter) - prev.stars) : 0;
    const status =
      p.kind === 'next' && prev
        ? nb
          ? `Åpnes med ${need} stjerner til i kapittel ${prev.chapter.chapter}, eller med lumen`
          : `Opens with ${need} more stars in chapter ${prev.chapter.chapter}, or with lumen`
        : nb
          ? 'Åpnes når kapitlene før er åpnet'
          : 'Opens after the chapters before it';
    return {
      title,
      progress: nb ? 'Ikke åpnet ennå' : 'Not open yet',
      status,
      hint: '',
      action: p.kind === 'next' ? { label: nb ? 'Se hva det koster' : 'See the price', kind: 'chapter' } : null,
      secondary: null,
    };
  }
  const progress = nb
    ? `${p.solved} av ${total} brett løst, ${p.stars} ${p.stars === 1 ? 'stjerne' : 'stjerner'}`
    : `${p.solved} of ${total} boards solved, ${p.stars} ${p.stars === 1 ? 'star' : 'stars'}`;
  let status = '';
  if (p.kind === 'lit') status = nb ? 'Kapitlet er tent' : 'This chapter is lit';
  else if (next && (next.kind === 'next' || next.kind === 'locked')) {
    const need = Math.max(0, gate(p.chapter) - p.stars);
    status = nb ? `${need} stjerner til kapittel ${next.chapter.chapter} åpnes` : `${need} stars until chapter ${next.chapter.chapter} opens`;
  }
  const boardNo = p.nextKey ? p.chapter.keys.indexOf(p.nextKey) + 1 : 0;
  const action = p.nextKey
    ? { label: nb ? `${p.solved ? 'Fortsett med' : 'Spill'} brett ${boardNo}` : `${p.solved ? 'Continue with' : 'Play'} board ${boardNo}`, kind: 'play' as const }
    : { label: nb ? 'Spill igjen for flere stjerner' : 'Play again for more stars', kind: 'chapter' as const };
  return { title, progress, status, hint: '', action, secondary: p.nextKey ? (nb ? 'Alle brett i kapitlet' : 'All boards in this chapter') : null };
}

// ---------------------------------------------------------------- DOM

interface Layout {
  width: number;
  height: number;
  panes: number[][][];
}
/** One family's window: where its layers are and the outlines of its panes. */
export interface Win {
  dir: string;
  layout: Layout;
}
/** The windows by family and variant ("base:variant", variant 0 is Ett lys). */
export const WINDOWS: Record<string, Win> = {
  '0:0': { dir: 'media/window/klassisk/', layout: klassisk as Layout },
  '1:0': { dir: 'media/window/formbrett/', layout: formbrett as Layout },
};
export const L = WINDOWS['0:0']!.layout;
export const windowFor = (base: number, v: number, chapters: number): Win | undefined => {
  const w = WINDOWS[base + ':' + v];
  return w && w.layout.panes.length === chapters ? w : undefined;
};

const pts = (poly: number[][], f: (x: number, y: number) => string): string => poly.map(([x, y]) => f(x!, y!)).join(',');
const clipPath = (poly: number[][], lay: Layout): string => `polygon(${pts(poly, (x, y) => `${((x / lay.width) * 100).toFixed(3)}% ${((y / lay.height) * 100).toFixed(3)}%`)})`;

export function layer(src: string, cls: string, poly?: number[][], win: Win = WINDOWS['0:0']!): HTMLImageElement {
  const im = document.createElement('img');
  im.className = 'glCw-layer ' + cls;
  im.src = src.includes('/') ? src : win.dir + src;
  im.alt = '';
  im.draggable = false;
  if (poly) im.style.clipPath = clipPath(poly, win.layout);
  return im;
}

/** Draws the window for a state into a stage element sized like the pictures. Returns a function
 *  that moves the selection outline to pane i. A tap on a pane calls pick(i). */
export function drawWindow(stage: HTMLElement, state: WindowState, pick: (i: number) => void, win: Win = WINDOWS['0:0']!): (i: number) => void {
  const L = win.layout;
  stage.append(layer(`s${state.litPrefix}.webp`, 'glCw-base', undefined, win));
  state.panes.forEach((p, i) => {
    const poly = L.panes[i]!;
    if (i < state.litPrefix) return;
    if (p.kind === 'lit' || (p.kind === 'open' && p.fill > 0)) {
      const im = layer('lit.webp', 'glCw-fill', poly, win);
      if (p.kind !== 'lit') {
        const ys = poly.map((q) => q[1]!);
        const top = Math.min(...ys),
          bottom = Math.max(...ys);
        const line = bottom - (bottom - top) * p.fill;
        const from = ((L.height - line) / L.height) * 100;
        const soft = ((bottom - top) / L.height) * 100 * 0.18;
        const m = `linear-gradient(to top, #000 ${(from - soft).toFixed(2)}%, transparent ${(from + soft).toFixed(2)}%)`;
        im.style.maskImage = m;
        im.style.setProperty('-webkit-mask-image', m);
      }
      stage.append(im);
    }
    if (p.kind === 'next') stage.append(layer('rim.webp', 'glCw-rim', poly, win), layer('num.webp', 'glCw-num glCw-num-faint', poly, win));
    if (p.kind === 'open') stage.append(layer('num.webp', 'glCw-num', poly, win));
  });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${L.width} ${L.height}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.classList.add('glCw-hit');
  svg.innerHTML =
    '<defs><filter id="glCwGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>' +
    '<g class="glCw-sel"><polygon class="glCw-sel-glow" filter="url(#glCwGlow)"/><polygon class="glCw-sel-line"/></g>' +
    L.panes.map((poly, i) => `<polygon class="glCw-pane" data-i="${i}" points="${pts(poly, (x, y) => `${x},${y}`)}"/>`).join('');
  stage.append(svg);
  svg.addEventListener('click', (ev) => {
    const t = (ev.target as Element).closest('.glCw-pane');
    if (t) pick(Number((t as SVGElement).dataset.i));
  });
  return (i: number) => {
    const poly = i >= 0 && L.panes[i] ? pts(L.panes[i]!, (x, y) => `${x},${y}`) : '';
    svg.querySelectorAll('.glCw-sel polygon').forEach((p) => p.setAttribute('points', poly));
    svg.querySelectorAll('.glCw-pane').forEach((p, j) => p.setAttribute('aria-current', String(j === i)));
  };
}
