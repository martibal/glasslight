// Explore: two screens instead of three. The family list stays as an overview, and the chapter
// rail and the board grid become one screen per family: tap a chapter, tap a board.
// "Continue" is always one tap. Locked boards and chapters are bought where they are shown.
//
// Explore lists every family with a picture of its boards. A family shows its chapters with a
// clear status each, and the chosen chapter's boards with their shapes. Klassisk (one light)
// also shows its glass window.

import './explore.css';
import { drawWindow, gate, windowFor, windowState, type Chapter, type Journey, type Lang, type Rules, type Win, type WindowState } from './chapterWindow';

export const ONE = [0, 1, 2, 3, 7, 4, 5, 6, 16, 17, 18, 19];
export const TWO = [0, 1, 3, 7, 6, 16, 17, 18, 19];

declare const GL34: { language?: string; number?: (n: number) => string } | undefined;
declare const GL27_DATA: { chapters: Chapter[] };
declare const G13: Rules & {
  at: Map<string, { c: Chapter; i: number }>;
  canUnlock(e: Journey, c: Chapter): boolean;
  unlockPrice(c: Chapter): number;
  unlock(e: Journey, c: Chapter): unknown;
  quote21(e: Journey, c: Chapter, k: string): number;
  buy21(e: Journey, c: Chapter, k: string, price: number): unknown;
};
declare const GLP36Purchase: { run(e: Journey, fn: () => unknown, write: unknown): string };
declare const write35: unknown;
declare function gl27E(): Journey & { balance: number; lastBoard: string | null; lastFamily?: number };
declare function gl27Enter(key: string): void;
declare function gl19Dialog(o: { title: string; text: string; info?: boolean; primary?: string }): Promise<boolean>;
declare function gl28Requirement(e: Journey, c: Chapter): string;
declare function glCP14Access(): { access(e: Journey, f: number): boolean; progress(e: Journey, f: number): { completed: number; total: number } };
declare function openHome35(): void;
declare function browse35(title: string, parent?: () => void): HTMLElement;
declare const gl27Names: string[];
declare let glA4MenuReturn: (() => void) | null;

interface Geo {
  name(i: number): string;
  img?(i: number): string;
  hero?(i: number): string;
  chapterData(i: number, mode: number): { chapters: Chapter[]; chapter: number; medals: Record<string, number> };
}
const geo = (): Geo | undefined => (window as unknown as { geo36?: Geo }).geo36;

const lang = (): Lang => {
  try {
    return GL34?.language === 'en' ? 'en' : 'nb';
  } catch {
    return 'nb';
  }
};
const T = (nb: string, en: string): string => (lang() === 'nb' ? nb : en);
const flag = (k: string): boolean => {
  try {
    return localStorage.getItem(k) === '1';
  } catch {
    return false;
  }
};
const setFlag = (k: string): void => {
  try {
    localStorage.setItem(k, '1');
  } catch {
    /* private mode */
  }
};

export interface Family {
  /** 0..7 classic families, 16..19 geometries */
  base: number;
  /** 0 one light, 1 two lights */
  v: number;
  name: string;
  locked: boolean;
  lockText: string;
  chapters: Chapter[];
  journey: Journey;
  rules: Rules;
  play(key: string): void;
}

function family(base: number, v: number): Family {
  if (base >= 16) {
    const g = geo()!;
    const data = g.chapterData(base - 16, v);
    const journey = { ranks: data.medals };
    return {
      base,
      v,
      name: g.name(base - 16),
      locked: false,
      lockText: '',
      chapters: data.chapters,
      journey,
      rules: { open: () => true, accessible: () => true },
      play: (k) => (window as unknown as { openRosette31(i: number, m: number, a: boolean, k: string): void }).openRosette31(base - 16, v, true, k),
    };
  }
  const id = base + 8 * v;
  const e = gl27E();
  let locked = false;
  let lockText = '';
  if (v) {
    try {
      locked = !glCP14Access().access(e, base);
      if (locked) {
        const p = glCP14Access().progress(e, base);
        lockText = T(`To lys åpnes når du har løst ${p.total} brett i kapittel 3 med ett lys. Du har ${p.completed}.`, `Two lights opens after ${p.total} boards in chapter 3 with one light. You have ${p.completed}.`);
      }
    } catch {
      locked = false;
    }
  }
  return {
    base,
    v,
    name: gl27Names[base] ?? '',
    locked,
    lockText,
    chapters: GL27_DATA.chapters.filter((c) => c.family === id).sort((a, b) => a.chapter - b.chapter),
    journey: e,
    rules: G13,
    play: (k) => gl27Enter(k),
  };
}

// ---------------------------------------------------------------- screen

declare const GLP3_FAMILY_IMAGES: string[];
declare function glR4QueueArt(img: HTMLImageElement, f: number, k?: string | null): void;

let dialog: HTMLDialogElement | null = null;
const remember = new Map<string, number>();

function close(): void {
  const d = dialog;
  dialog = null;
  if (!d) return;
  try {
    d.close();
  } catch {
    /* closed */
  }
  d.remove();
}

const thumbs = (c: Chapter): string => `media/thumbs/${c.family}-${c.chapter}.webp`;

const LOCK =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="3.5" y="7" width="9" height="7" rx="1.4"/><path d="M5.5 7V4.5a2.5 2.5 0 0 1 5 0V7"/></svg>';
const CHECK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

/** The picture of a family: a real board of that family. */
function art(base: number): HTMLElement {
  const box = document.createElement('div');
  box.className = 'glEx-art';
  if (base >= 16) box.innerHTML = geo()?.img?.(base - 16) ?? '';
  else {
    const im = document.createElement('img');
    im.src = GLP3_FAMILY_IMAGES[base] ?? '';
    im.alt = '';
    box.append(im);
  }
  return box;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function button(cls: string, html: string, label?: string): HTMLButtonElement {
  const b = el('button', cls);
  b.type = 'button';
  b.innerHTML = html;
  if (label) b.setAttribute('aria-label', label);
  return b;
}

const sky = (): HTMLElement => {
  const n = el('div', 'glEx-sky');
  n.style.backgroundImage = 'url(media/window/landscape.webp)';
  return n;
};

function shell(): HTMLDialogElement {
  close();
  try {
    browse35('', openHome35); // the legacy page underneath stops the game and its previews
  } catch {
    /* home stays underneath */
  }
  const d = el('dialog', 'glEx');
  d.id = 'glExplore';
  d.addEventListener('close', () => {
    if (dialog === d) dialog = null;
    d.remove();
  });
  document.body.append(d);
  dialog = d;
  // not modal: the game's own sheets (gl19Dialog, intros) must be able to open above it
  d.show();
  return d;
}

const progressOf = (f: Family): { solved: number; total: number; lit: number } => {
  let solved = 0,
    total = 0,
    lit = 0;
  for (const c of f.chapters) {
    const n = c.keys.filter((k) => (f.journey.ranks[k] ?? 0) > 0).length;
    solved += n;
    total += c.keys.length;
    if (n === c.keys.length) lit++;
  }
  return { solved, total, lit };
};

/** All families at once, each with a picture of its boards. */
export function openExplore(v?: number): void {
  const e = gl27E();
  const last = e.lastBoard ? G13.at.get(e.lastBoard)?.c : undefined;
  let mode = v ?? (last && last.family >= 8 ? 1 : 0);
  const d = shell();
  const head = el('div', 'glEx-head');
  const back = button('glEx-back', ARROW, T('Tilbake', 'Back'));
  back.onclick = () => {
    close();
    openHome35();
  };
  const modes = el('div', 'glEx-modes');
  const grid = el('div', 'glEx-grid');
  head.append(back, el('h2', '', T('Utforsk', 'Explore')), modes);
  const draw = (): void => {
    modes.replaceChildren();
    for (const [n, label] of [
      [0, T('Ett lys', 'One light')],
      [1, T('To lys', 'Two lights')],
    ] as const) {
      const b = button('', label);
      b.setAttribute('aria-pressed', String(mode === n));
      b.onclick = () => {
        mode = n;
        draw();
      };
      modes.append(b);
    }
    grid.replaceChildren();
    for (const base of mode ? TWO : ONE) {
      const f = family(base, mode);
      const p = progressOf(f);
      const card = button('glEx-card' + (f.locked ? ' locked' : ''), '', f.name);
      card.append(art(base), el('strong', '', f.name));
      if (f.locked) {
        const s = el('small', 'glEx-cardLock');
        s.innerHTML = LOCK + T('Låst', 'Locked');
        card.append(s);
      } else {
        card.append(el('small', '', T(`${p.solved} av ${p.total} brett`, `${p.solved} of ${p.total} boards`)));
        const bar = el('i', 'glEx-bar');
        bar.style.setProperty('--p', String(p.total ? p.solved / p.total : 0));
        card.append(bar);
      }
      card.onclick = () => openFamily(base, mode);
      grid.append(card);
    }
  };
  d.append(sky(), head, grid);
  draw();
}

/** Marks on the window's panes: a check on completed chapters, a lock on locked ones. */
function paneMarks(stage: HTMLElement, state: WindowState, win: Win): void {
  const svg = stage.querySelector('svg.glCw-hit');
  if (!svg) return;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'glEx-marks');
  state.panes.forEach((p, i) => {
    if (p.kind === 'open') return;
    const poly = win.layout.panes[i]!;
    let ax = 0,
      cx = 0,
      cy = 0;
    for (let j = 0; j < poly.length; j++) {
      const [x0, y0] = poly[j]!,
        [x1, y1] = poly[(j + 1) % poly.length]!;
      const c = x0! * y1! - x1! * y0!;
      ax += c;
      cx += (x0! + x1!) * c;
      cy += (y0! + y1!) * c;
    }
    cx /= 3 * ax;
    cy /= 3 * ax;
    const y = cy + 34;
    const m = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    m.setAttribute('transform', `translate(${cx.toFixed(1)} ${y.toFixed(1)}) scale(1.5)`);
    m.setAttribute('class', p.kind === 'lit' ? 'glEx-mark-done' : 'glEx-mark-lock');
    m.innerHTML =
      p.kind === 'lit'
        ? '<path d="M-6 0l4 4 8-9" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<rect x="-5" y="-2" width="10" height="8" rx="1.6" fill="none" stroke-width="1.5"/><path d="M-3 -2v-2.6a3 3 0 0 1 6 0V-2" fill="none" stroke-width="1.5"/>';
    g.append(m);
  });
  svg.insertBefore(g, svg.querySelector('.glCw-pane'));
}

/** The window as a picture of progress: over the family screen, never in the way to a board.
 *  With lit, the pane of that chapter lights up (the step from one base picture to the next). */
function showWindow(d: HTMLDialogElement, state: WindowState, name: string, win: Win, lit?: number): void {
  const L = win.layout;
  const layerBox = el('div', 'glEx-windowView');
  const stage = el('div', 'glCw-stage');
  const before = lit !== undefined && lit === state.litPrefix - 1 ? lit : undefined;
  if (before !== undefined) {
    // the picture before this chapter was lit, fading into the one after
    const old: WindowState = { ...state, litPrefix: before, panes: state.panes.map((p, i) => (i === before ? { ...p, kind: 'open', fill: 0.92 } : p)) };
    drawWindow(stage, state, () => undefined, win)(-1);
    const top = el('div', 'glCw-stage glEx-before');
    drawWindow(top, old, () => undefined, win)(-1);
    stage.append(top);
  } else drawWindow(stage, state, () => undefined, win)(-1);
  paneMarks(stage, state, win);
  const words = el('div', 'glEx-windowWords');
  const done = state.panes.filter((p) => p.kind === 'lit').length;
  words.append(
    el('h2', '', lit !== undefined ? T(`Kapittel ${lit + 1} er tent`, `Chapter ${lit + 1} is lit`) : name),
    el('p', 'glEx-status', T(`${done} av ${state.panes.length} kapitler fullført`, `${done} of ${state.panes.length} chapters completed`)),
  );
  const ok = button('glEx-go', '', undefined);
  ok.textContent = T('Videre', 'Continue');
  words.append(ok);
  layerBox.append(stage, words);
  d.append(layerBox);
  const fit = (): void => {
    const vw = innerWidth,
      vh = innerHeight;
    const s = Math.max(vw / L.width, vh / L.height) * 1.05;
    const w = L.width * s,
      h = L.height * s;
    Object.assign(stage.style, { width: w + 'px', height: h + 'px', left: (vw - w) / 2 + 'px', top: (vh - h) / 2 - vh * 0.04 + 'px' });
  };
  fit();
  const off = (): void => {
    removeEventListener('resize', fit);
    layerBox.remove();
  };
  addEventListener('resize', fit);
  ok.onclick = off;
  layerBox.addEventListener('click', (ev) => {
    if (ev.target === layerBox || (ev.target as Element).closest('.glCw-stage')) off();
  });
}

/** One family: the chapters in a row, and the boards of the chosen chapter right below. */
export function openFamily(base: number, v: number, chapter?: number, litNow?: number): void {
  const fam = family(base, v);
  const e = gl27E();
  const key = base + ':' + v;
  const lastC = e.lastBoard ? G13.at.get(e.lastBoard)?.c : undefined;
  const cur = chapter ?? remember.get(key) ?? (lastC && lastC.family === base + 8 * v ? lastC.chapter : null);
  const state: WindowState = windowState(fam.chapters, fam.journey, fam.rules, cur ?? null);
  const win = fam.locked ? undefined : windowFor(base, v, fam.chapters.length);
  const windowed = !!win;

  const d = shell();
  d.classList.add('glEx-family');
  const head = el('div', 'glEx-head');
  const back = button('glEx-back', ARROW, T('Tilbake', 'Back'));
  back.onclick = () => {
    const w = d.querySelector('.glEx-windowView');
    if (w) w.remove();
    else openExplore(v);
  };
  head.append(back, el('h2', '', fam.name), el('p', 'glEx-where', v ? T('To lys', 'Two lights') : T('Ett lys', 'One light')));
  if (windowed) {
    const see = button('glEx-see', '');
    see.textContent = T('Se vinduet', 'See the window');
    see.onclick = () => showWindow(d, state, fam.name, win!);
    head.append(see);
  }
  d.append(sky(), head);

  if (fam.locked) {
    const body = el('div', 'glEx-body');
    body.append(art(base), el('p', 'glEx-status', fam.lockText));
    d.append(body);
    return;
  }

  const chapters = el('div', 'glEx-chapters');
  chapters.setAttribute('role', 'tablist');
  chapters.setAttribute('aria-label', T('Kapitler', 'Chapters'));
  state.panes.forEach((p, i) => {
    const icon = p.kind === 'lit' ? CHECK : p.kind === 'locked' || p.kind === 'next' ? LOCK : '';
    const b = button('glEx-chip glEx-' + p.kind, `<b>${p.chapter.chapter}</b><span>${icon}</span>`);
    b.style.setProperty('--fill', String(p.fill));
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', T('Kapittel ', 'Chapter ') + p.chapter.chapter + ', ' + (p.kind === 'lit' ? T('fullført', 'completed') : p.kind === 'open' ? T('åpent', 'open') : T('låst', 'locked')));
    b.onclick = () => pick(i);
    chapters.append(b);
  });
  const body = el('div', 'glEx-body');
  d.append(chapters, body);

  function pick(i: number): void {
    remember.set(key, state.panes[i]!.chapter.chapter);
    chapters.querySelectorAll('.glEx-chip').forEach((b, j) => b.setAttribute('aria-selected', String(j === i)));
    chapters.children[i]?.scrollIntoView({ inline: 'center', block: 'nearest' });
    body.replaceChildren();
    const p = state.panes[i]!;
    const ch = p.chapter;
    const open = fam.rules.open(fam.journey, ch);
    // a locked chapter opens with lumen together with the locked chapters before it
    const chain = open ? [] : fam.chapters.filter((c) => c.chapter <= ch.chapter && !fam.rules.open(fam.journey, c));
    let status: string;
    if (p.kind === 'lit') status = T(`Fullført, ${p.stars} av ${p.maxStars} stjerner`, `Completed, ${p.stars} of ${p.maxStars} stars`);
    else if (open) {
      status = T(`${p.solved} av ${ch.keys.length} brett løst, ${p.stars} stjerner`, `${p.solved} of ${ch.keys.length} boards solved, ${p.stars} stars`);
      const nx = state.panes[i + 1];
      if (nx && (nx.kind === 'next' || nx.kind === 'locked') && base < 16) {
        const need = Math.max(0, gate(ch) - p.stars);
        if (need) status += T(`. ${need} til kapittel ${nx.chapter.chapter} åpnes`, `. ${need} until chapter ${nx.chapter.chapter} opens`);
      }
    } else {
      const ch0 = chain[0]!.chapter;
      const prev = state.panes[state.panes.findIndex((q) => q.chapter === chain[0]) - 1];
      const need = prev ? Math.max(0, gate(prev.chapter) - prev.stars) : 0;
      status =
        chain.length > 1
          ? T(`Låst. Kapittel ${ch0} til ${ch.chapter - 1} åpnes først, med stjerner eller lumen.`, `Locked. Chapters ${ch0} to ${ch.chapter - 1} open first, with stars or lumen.`)
          : T(`Låst. Åpnes med ${need} stjerner til i kapittel ${prev?.chapter.chapter ?? ''}, eller med lumen.`, `Locked. Opens with ${need} more stars in chapter ${prev?.chapter.chapter ?? ''}, or with lumen.`);
    }
    const h = el('h3', '', T(`Kapittel ${ch.chapter}`, `Chapter ${ch.chapter}`));
    const st = el('p', 'glEx-status' + (open ? '' : ' is-locked'), status);
    const grid = el('div', 'glEx-boards');
    ch.keys.forEach((k, j) => {
      const rank = fam.journey.ranks[k] ?? 0;
      const ok = open && fam.rules.accessible(fam.journey, k);
      const b = button('glEx-board' + (!ok ? ' locked' : rank ? ' solved' : '') + (k === p.nextKey ? ' next' : ''), '');
      const hero = base >= 16 ? geo()?.hero?.(Number(k)) : undefined;
      const shape = hero ? Object.assign(el('img', 'glEx-shape'), { src: hero, alt: '' }) : el('span', 'glEx-shape');
      shape.style.backgroundSize = `${ch.keys.length * 100}% 100%`;
      shape.style.backgroundPositionX = `${(j / Math.max(1, ch.keys.length - 1)) * 100}%`;
      const meta = el('span', 'glEx-meta');
      meta.innerHTML = `<b>${j + 1}</b>` + (!ok ? LOCK : `<small>${rank ? '★'.repeat(rank) : ''}</small>`);
      b.append(shape, meta);
      b.setAttribute('aria-label', T('Brett ', 'Board ') + (j + 1) + (rank ? `, ${rank} ${T('stjerner', 'stars')}` : '') + (ok ? '' : T(', låst', ', locked')));
      b.onclick = () => (ok ? play(k, ch) : void locked(ch, k, j));
      grid.append(b);
    });
    // the boards' pictures are rendered ahead (tools/menu/thumbs.mjs): one strip per chapter
    if (base < 16) {
      const url = thumbs(ch);
      const probe = new Image();
      probe.onload = () => grid.querySelectorAll<HTMLElement>('.glEx-shape').forEach((n) => (n.style.backgroundImage = `url(${url})`));
      probe.onerror = () =>
        grid.querySelectorAll<HTMLElement>('.glEx-shape').forEach((n, j) => {
          // no strip for this chapter: draw the picture live, as the game does elsewhere
          const im = el('img', 'glEx-shape');
          im.alt = '';
          n.replaceWith(im);
          try {
            glR4QueueArt(im, base, ch.keys[j]!);
          } catch {
            /* the number stays */
          }
        });
      probe.src = url;
    }
    body.append(h, st, grid);
    if (p.nextKey && open) {
      const n = ch.keys.indexOf(p.nextKey) + 1;
      const go = button('glEx-go', '');
      go.textContent = p.solved ? T(`Fortsett med brett ${n}`, `Continue with board ${n}`) : T(`Spill brett ${n}`, `Play board ${n}`);
      go.onclick = () => play(p.nextKey!, ch);
      body.append(go);
    } else if (!open && base < 16 && chain.length && G13.canUnlock(fam.journey, chain[0]!)) {
      const price = chain.reduce((n, c) => n + G13.unlockPrice(c), 0);
      const buy = button('glEx-go', '');
      buy.textContent =
        chain.length > 1
          ? T(`Åpne kapittel ${chain[0]!.chapter} til ${ch.chapter} for ${price} lumen`, `Open chapters ${chain[0]!.chapter} to ${ch.chapter} for ${price} lumen`)
          : T(`Åpne kapitlet for ${price} lumen`, `Open the chapter for ${price} lumen`);
      buy.onclick = () => void buyChapters(chain);
      body.append(buy);
    }
  }

  function play(k: string, ch: Chapter): void {
    const c = ch.chapter;
    const wasLit = state.panes.filter((p) => p.kind === 'lit').map((p) => p.chapter.chapter);
    glA4MenuReturn = () => {
      // back from the board: if this chapter has just been completed, the window shows it lighting up
      const after = windowState(family(base, v).chapters, family(base, v).journey, family(base, v).rules, c);
      const now = after.panes.findIndex((p) => p.chapter.chapter === c && p.kind === 'lit');
      openFamily(base, v, c, now >= 0 && !wasLit.includes(c) ? now : undefined);
    };
    close();
    fam.play(k);
  }

  async function locked(ch: Chapter, k: string, j: number): Promise<void> {
    if (base >= 16) return;
    const e2 = gl27E();
    if (!fam.rules.open(e2, ch)) {
      await gl19Dialog({ title: T(`Kapittel ${ch.chapter} er låst`, `Chapter ${ch.chapter} is locked`), text: gl28Requirement(e2, ch), info: true });
      return;
    }
    const price = G13.quote21(e2, ch, k);
    if (!price) return;
    const short = e2.balance < price;
    const ok = await gl19Dialog({
      title: T(`Brett ${j + 1}`, `Board ${j + 1}`),
      text:
        T(`Løs brett ${j} først, eller åpne dette brettet nå for ${price} lumen. Det gir tilgang, ikke stjerner.`, `Solve board ${j} first, or open this board now for ${price} lumen. It gives access, not stars.`) +
        (short ? T(` Du mangler ${price - e2.balance} lumen.`, ` You need ${price - e2.balance} more lumen.`) : ''),
      info: short,
      primary: short ? 'OK' : T(`Åpne for ${price} lumen`, `Open for ${price} lumen`),
    });
    if (!ok || short) return;
    if (GLP36Purchase.run(e2, () => G13.buy21(e2, ch, k, price), write35) === 'committed') play(k, ch);
  }

  async function buyChapters(chain: Chapter[]): Promise<void> {
    const e2 = gl27E();
    const last = chain[chain.length - 1]!;
    const price = chain.reduce((n, c) => n + G13.unlockPrice(c), 0);
    const short = e2.balance < price;
    const which = chain.length > 1 ? T(`kapittel ${chain[0]!.chapter} til ${last.chapter}`, `chapters ${chain[0]!.chapter} to ${last.chapter}`) : T(`kapittel ${last.chapter}`, `chapter ${last.chapter}`);
    const ok = await gl19Dialog({
      title: T(`Åpne ${which}`, `Open ${which}`),
      text:
        T(`Åpner ${which} nå for ${price} lumen. Det gir tilgang, ikke stjerner.`, `Opens ${which} now for ${price} lumen. It gives access, not stars.`) +
        (short ? T(` Du mangler ${price - e2.balance} lumen.`, ` You need ${price - e2.balance} more lumen.`) : ''),
      info: short,
      primary: short ? 'OK' : T(`Åpne for ${price} lumen`, `Open for ${price} lumen`),
    });
    if (!ok || short) return;
    const status = GLP36Purchase.run(e2, () => chain.every((c) => !!G13.unlock(e2, c)), write35);
    if (status === 'committed') openFamily(base, v, last.chapter);
  }

  pick(state.focus);
  if (win && litNow !== undefined) showWindow(d, state, fam.name, win, litNow);
}

/** Explore replaces the family list and the chapter rail. */
export function startExplore(): void {
  const w = window as unknown as { chapters35?: () => unknown; levels35?: (f: number, ...a: unknown[]) => unknown };
  if (typeof w.chapters35 !== 'function' || typeof w.levels35 !== 'function' || typeof G13 === 'undefined') return;
  const oldChapters = w.chapters35;
  const oldLevels = w.levels35;
  w.chapters35 = function () {
    try {
      openExplore();
      return;
    } catch (err) {
      console.error('Glasslight explore', err);
      close();
    }
    return oldChapters.apply(this);
  };
  w.levels35 = function (f: number, ...a: unknown[]) {
    if (Number.isInteger(f) && f >= 0 && f < 16) {
      try {
        openFamily(f % 8, f >= 8 ? 1 : 0, typeof a[0] === 'number' ? a[0] : undefined);
        return;
      } catch (err) {
        console.error('Glasslight explore', err);
        close();
      }
    }
    return oldLevels.apply(this, [f, ...a]);
  };
  // the game still returns to its old chapter view (back from a board, packs): show the family here instead
  new MutationObserver(() => {
    const main = document.getElementById('u3-main');
    if (!main || main.dataset.glEx) return;
    main.dataset.glEx = '1';
    const name = main.querySelector('.u3-title h2')?.textContent?.trim() ?? '';
    const v = /to lys|two light/i.test(main.querySelector('.u3-title small')?.textContent ?? '') ? 1 : 0;
    let base = gl27Names.indexOf(name);
    for (let i = 0; i < 4 && base < 0; i++) if (geo()?.name(i) === name) base = 16 + i;
    if (base < 0) return;
    const on = [...main.querySelectorAll('#u3-dock [data-u3-index]')].findIndex((b) => b.classList.contains('on'));
    try {
      openFamily(base, v, on >= 0 ? on + 1 : undefined);
    } catch (err) {
      console.error('Glasslight explore', err);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
