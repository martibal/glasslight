// The chapter window: a family's chapters as the panes of a lit glass window, standing in the
// same night landscape as the splash screen. A pane lights up as its chapter is completed, the
// frame and the sky behind warm up with the family's progress, and a tap on a pane chooses the
// chapter. Prototype for Klassisk (family 0, one light) only; every other family keeps the
// chapter rail it had.
//
// The picture is pre-rendered in Blender (tools/menu/window3d.py). Only whole layers are shipped:
//   s0..s7  the window with chapters 1..k lit and the surroundings at progress k/7
//   lit     every pane lit, without numerals (cut out to fill a pane that is part done)
//   rim     every pane dark with warm light at the edges (cut out for the next chapter to open)
//   num     bright numerals on a transparent background (cut out for open chapters)
// The pane outlines in klassiskWindow.json are in pixels of those images.

import './chapterWindow.css';
import layout from './klassiskWindow.json';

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
const L = layout as Layout;
const BASE = 'media/window/klassisk/';
const FAMILY = 0;
const HINT_FLAG = 'glasslight.chapterWindow.tapped';

declare const GL34: { language?: string } | undefined;
declare const GL27_DATA: { chapters: Chapter[] };
declare const G13: Rules & { at: Map<string, { c: Chapter; i: number }> };
declare function gl27E(): Journey & { lastBoard: string | null };
declare function gl27Enter(key: string): void;
declare const gl27Names: string[] | undefined;

const lang = (): Lang => {
  try {
    return GL34?.language === 'en' ? 'en' : 'nb';
  } catch {
    return 'nb';
  }
};
const stored = (k: string): boolean => {
  try {
    return localStorage.getItem(k) === '1';
  } catch {
    return false;
  }
};
const store = (k: string): void => {
  try {
    localStorage.setItem(k, '1');
  } catch {
    /* private mode: the hint shows again, which is harmless */
  }
};

const pts = (poly: number[][], f: (x: number, y: number) => string): string => poly.map(([x, y]) => f(x!, y!)).join(',');
const clipPath = (poly: number[][]): string => `polygon(${pts(poly, (x, y) => `${((x / L.width) * 100).toFixed(3)}% ${((y / L.height) * 100).toFixed(3)}%`)})`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function layer(src: string, cls: string, poly?: number[][]): HTMLImageElement {
  const im = el('img', 'glCw-layer ' + cls);
  im.src = BASE + src;
  im.alt = '';
  im.draggable = false;
  if (poly) im.style.clipPath = clipPath(poly);
  return im;
}

let dialog: HTMLDialogElement | null = null;
/** True from a request to open Klassisk until its chapter view has appeared under the window. */
let pending = false;
/** The chapter view's own back action (to the family list), kept when we re-point its button. */
let familyBack: (() => void) | null = null;
/** The family's name as the chapter view shows it (already in the player's language). */
let familyName = '';

function close(): void {
  if (!dialog) return;
  const d = dialog;
  dialog = null;
  try {
    d.close();
  } catch {
    /* already closed */
  }
  d.remove();
}

const klassiskView = (): HTMLElement | null => {
  const main = document.getElementById('u3-main');
  const title = main?.querySelector('.u3-title');
  if (!main || !title) return null;
  const name = familyName || (gl27Names?.[FAMILY] ?? 'Klassisk');
  // one light only: the two-light Klassisk has the same name but a variant line under it
  const h = title.querySelector('h2')?.textContent ?? '';
  const variant = title.querySelector('small')?.textContent ?? '';
  return h === name && !/2|two|to lys/i.test(variant) ? main : null;
};

/** In Klassisk's chapter view, back goes to the window instead of the family list. */
function adopt(main: HTMLElement): void {
  familyName = main.querySelector('.u3-title h2')?.textContent ?? familyName;
  const back = main.querySelector<HTMLButtonElement>('.u3-back');
  if (!back || back.dataset.glCw === '1') return;
  back.dataset.glCw = '1';
  const own = back.onclick;
  if (own) familyBack = () => own.call(back, new MouseEvent('click'));
  back.onclick = (ev) => {
    ev.stopPropagation();
    openWindow();
  };
}

/** Shows the chapter view (the rail with all ten boards) on chapter index i, under no window. */
function openChapterView(i: number): void {
  close();
  document.querySelector<HTMLButtonElement>(`#u3-dock [data-u3-index="${i}"]`)?.click();
}

function leaveToFamilies(): void {
  close();
  if (familyBack) familyBack();
}

export function openWindow(chapter?: number): void {
  close();
  const e = gl27E();
  const chapters = GL27_DATA.chapters.filter((c) => c.family === FAMILY);
  if (chapters.length !== L.panes.length) return;
  const lastAt = e.lastBoard ? G13.at.get(e.lastBoard) : undefined;
  const state = windowState(chapters, e, G13, chapter ?? (lastAt?.c.family === FAMILY ? lastAt.c.chapter : null));
  const lg = lang();
  let sel = state.focus;

  const d = el('dialog', 'glCw');
  d.id = 'glChapterWindow';
  d.setAttribute('aria-label', (familyName || 'Klassisk') + (lg === 'nb' ? ', kapitler' : ', chapters'));
  const stage = el('div', 'glCw-stage');
  stage.append(layer(`s${state.litPrefix}.webp`, 'glCw-base'));
  state.panes.forEach((p, i) => {
    const poly = L.panes[i]!;
    if (i < state.litPrefix) return;
    if (p.kind === 'lit' || (p.kind === 'open' && p.fill > 0)) {
      const im = layer('lit.webp', 'glCw-fill', poly);
      if (p.kind !== 'lit') {
        const ys = poly.map((q) => q[1]!);
        const top = Math.min(...ys), bottom = Math.max(...ys);
        const line = bottom - (bottom - top) * p.fill;
        const from = ((L.height - line) / L.height) * 100;
        const soft = ((bottom - top) / L.height) * 100 * 0.18;
        const m = `linear-gradient(to top, #000 ${(from - soft).toFixed(2)}%, transparent ${(from + soft).toFixed(2)}%)`;
        im.style.maskImage = m;
        im.style.setProperty('-webkit-mask-image', m);
      }
      stage.append(im);
    }
    if (p.kind === 'next') stage.append(layer('rim.webp', 'glCw-rim', poly), layer('num.webp', 'glCw-num glCw-num-faint', poly));
    if (p.kind === 'open') stage.append(layer('num.webp', 'glCw-num', poly));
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

  const top = el('div', 'glCw-top');
  const back = el('button', 'glCw-back');
  back.type = 'button';
  back.setAttribute('aria-label', lg === 'nb' ? 'Tilbake' : 'Back');
  back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  back.onclick = leaveToFamilies;
  const lit = state.panes.filter((p) => p.kind === 'lit').length;
  const hint = el('p', 'glCw-hint', lg === 'nb' ? 'Trykk på en rute for å velge kapittel' : 'Tap a pane to choose a chapter');
  hint.hidden = stored(HINT_FLAG);
  top.append(
    back,
    el('h2', '', familyName || (gl27Names?.[FAMILY] ?? 'Klassisk')),
    el('p', 'glCw-sub', lg === 'nb' ? `${lit} av ${state.panes.length} kapitler tent` : `${lit} of ${state.panes.length} chapters lit`),
    hint,
  );

  const info = el('div', 'glCw-info');
  const h = el('h3', '');
  const l1 = el('p', 'glCw-l1');
  const l2 = el('p', 'glCw-l2');
  const go = el('button', 'glCw-go');
  go.type = 'button';
  const more = el('button', 'glCw-more');
  more.type = 'button';
  info.append(h, l1, l2, go, more);

  const paint = (): void => {
    const t = lines(state, sel, lg);
    h.textContent = t.title;
    l1.textContent = t.progress;
    l2.textContent = t.status;
    l2.hidden = !t.status;
    go.hidden = !t.action;
    if (t.action) go.textContent = t.action.label;
    more.hidden = !t.secondary;
    if (t.secondary) more.textContent = t.secondary;
    const poly = pts(L.panes[sel]!, (x, y) => `${x},${y}`);
    svg.querySelectorAll('.glCw-sel polygon').forEach((p) => p.setAttribute('points', poly));
    svg.querySelectorAll('.glCw-pane').forEach((p, i) => p.setAttribute('aria-current', String(i === sel)));
  };
  svg.addEventListener('click', (ev) => {
    const t = (ev.target as Element).closest('.glCw-pane');
    if (!t) return;
    sel = Number((t as SVGElement).dataset.i);
    if (!hint.hidden) {
      hint.hidden = true;
      store(HINT_FLAG);
    }
    paint();
  });
  go.onclick = () => {
    const p = state.panes[sel]!;
    const t = lines(state, sel, lg);
    if (t.action?.kind === 'play' && p.nextKey) {
      close();
      gl27Enter(p.nextKey);
    } else openChapterView(sel);
  };
  more.onclick = () => openChapterView(sel);

  d.append(stage, top, info);
  document.body.append(d);
  const fit = (): void => {
    const vw = innerWidth, vh = innerHeight;
    // a little larger than the screen and lifted, so the words under the window sit on the mirror floor
    const s = Math.max(vw / L.width, vh / L.height) * 1.09;
    const w = L.width * s, hh = L.height * s;
    const lift = Math.min(vh * 0.045, (hh - vh) / 2);
    Object.assign(stage.style, { width: w + 'px', height: hh + 'px', left: (vw - w) / 2 + 'px', top: (vh - hh) / 2 - lift + 'px' });
  };
  fit();
  addEventListener('resize', fit);
  d.addEventListener('close', () => removeEventListener('resize', fit), { once: true });
  d.addEventListener('close', () => {
    if (dialog === d) dialog = null;
    d.remove();
  });
  dialog = d;
  // the chapter view lives in a modal dialog: the window has to be in the top layer too
  d.showModal();
  paint();
}

/** Klassisk opens on the window, laid over its chapter view. */
export function startChapterWindow(): void {
  const w = window as unknown as { levels35?: (f: number, ...a: unknown[]) => unknown };
  const original = w.levels35;
  if (typeof original !== 'function' || typeof G13 === 'undefined' || typeof GL27_DATA === 'undefined') return;
  const show = (): void => {
    const main = klassiskView();
    if (!main) return;
    adopt(main);
    if (pending) {
      pending = false;
      try {
        openWindow();
      } catch (err) {
        console.error('Glasslight chapter window', err);
        close();
      }
    }
  };
  w.levels35 = function (f: number, ...a: unknown[]) {
    pending = f === FAMILY && a.length === 0;
    const r = original.apply(this, [f, ...a]);
    show();
    return r;
  };
  // the family intro may come first, and the chapter view is redrawn after every board
  new MutationObserver(show).observe(document.body, { childList: true, subtree: true });
}
