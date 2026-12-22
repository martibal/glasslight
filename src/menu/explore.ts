// Explore: one screen instead of three. The family list, the chapter rail and the board grid
// become a single view per family: swipe sideways between families, tap a chapter, tap a board.
// "Continue" is always one tap. Locked boards and chapters are bought where they are shown.
//
// Klassisk (one light) shows its glass window; the other families show the same landscape with
// their chapters as a row of numerals until their windows are rendered.

import './explore.css';
import { drawWindow, gate, L, layer, windowState, type Chapter, type Journey, type Lang, type Rules, type WindowState } from './chapterWindow';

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

let dialog: HTMLDialogElement | null = null;
let remember = new Map<string, number>();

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

const LOCK =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="3.5" y="7" width="9" height="7" rx="1.4"/><path d="M5.5 7V4.5a2.5 2.5 0 0 1 5 0V7"/></svg>';

export function openExplore(base?: number, v?: number, chapter?: number): void {
  close();
  const e = gl27E();
  const last = e.lastBoard ? G13.at.get(e.lastBoard)?.c : undefined;
  let mode = v ?? (last && last.family >= 8 ? 1 : 0);
  let list = mode ? TWO : ONE;
  let at = Math.max(0, list.indexOf(base ?? (last ? last.family % 8 : 0)));

  // the legacy browse page underneath stops the game and its previews
  try {
    browse35('', openHome35);
  } catch {
    /* home stays underneath */
  }

  const d = document.createElement('dialog');
  d.className = 'glEx';
  d.id = 'glExplore';
  const bg = document.createElement('div');
  bg.className = 'glEx-stage';
  const head = document.createElement('div');
  head.className = 'glEx-head';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'glEx-back';
  back.setAttribute('aria-label', T('Tilbake', 'Back'));
  back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  back.onclick = () => {
    close();
    openHome35();
  };
  const title = document.createElement('h2');
  const modes = document.createElement('div');
  modes.className = 'glEx-modes';
  const m0 = document.createElement('button');
  const m1 = document.createElement('button');
  for (const [b, n, label] of [
    [m0, 0, T('Ett lys', 'One light')],
    [m1, 1, T('To lys', 'Two lights')],
  ] as const) {
    b.type = 'button';
    b.textContent = label;
    b.onclick = () => {
      if (mode === n) return;
      const cur = list[at]!;
      mode = n;
      list = mode ? TWO : ONE;
      at = Math.max(0, list.indexOf(cur));
      paint(0);
    };
    modes.append(b);
  }
  const where = document.createElement('p');
  where.className = 'glEx-where';
  const hint = document.createElement('p');
  hint.className = 'glEx-hint';
  hint.textContent = T('Sveip for å bytte familie', 'Swipe to change family');
  hint.hidden = flag('glasslight.explore.swiped');
  head.append(back, title, modes, where, hint);

  const prev = document.createElement('button');
  const next = document.createElement('button');
  prev.className = 'glEx-arrow glEx-prev';
  next.className = 'glEx-arrow glEx-next';
  prev.type = next.type = 'button';
  prev.setAttribute('aria-label', T('Forrige familie', 'Previous family'));
  next.setAttribute('aria-label', T('Neste familie', 'Next family'));
  prev.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  next.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  const strip = document.createElement('div');
  strip.className = 'glEx-strip';
  const foot = document.createElement('div');
  foot.className = 'glEx-foot';
  d.append(bg, strip, head, prev, next, foot);
  document.body.append(d);

  let fam: Family;
  let state: WindowState;
  let sel = 0;
  let select: ((i: number) => void) | null = null;

  const fit = (stage: HTMLElement): void => {
    const vw = innerWidth,
      vh = innerHeight;
    const s = Math.max(vw / L.width, vh / L.height) * 1.12;
    const w = L.width * s,
      hh = L.height * s;
    const lift = Math.min(vh * 0.11, (hh - vh) / 2);
    Object.assign(stage.style, { width: w + 'px', height: hh + 'px', left: (vw - w) / 2 + 'px', top: (vh - hh) / 2 - lift + 'px' });
  };

  function paint(dir: number): void {
    fam = family(list[at]!, mode);
    const key = fam.base + ':' + mode;
    const cur = remember.get(key) ?? (key === (chapter !== undefined ? (base ?? -1) + ':' + mode : '') ? chapter : undefined);
    const lastC = e.lastBoard ? G13.at.get(e.lastBoard)?.c : undefined;
    state = windowState(fam.chapters, fam.journey, fam.rules, cur ?? (lastC && lastC.family === fam.base + 8 * mode ? lastC.chapter : null));
    sel = state.focus;
    title.textContent = fam.name;
    m0.setAttribute('aria-pressed', String(mode === 0));
    m1.setAttribute('aria-pressed', String(mode === 1));
    where.textContent = T(`${at + 1} av ${list.length}`, `${at + 1} of ${list.length}`);
    prev.hidden = at === 0;
    next.hidden = at === list.length - 1;

    // the picture: Klassisk's window, or the landscape with the chapters as numerals
    const stage = document.createElement('div');
    stage.className = 'glCw-stage glEx-pic';
    if (dir) stage.style.animation = `glExIn${dir > 0 ? 'R' : 'L'} .32s ease both`;
    strip.replaceChildren();
    select = null;
    if (!fam.locked && fam.base === 0 && mode === 0 && fam.chapters.length === L.panes.length) {
      select = drawWindow(stage, state, (i) => pick(i));
    } else {
      stage.append(layer('media/window/landscape.webp', 'glCw-base'));
      if (!fam.locked) {
        state.panes.forEach((p, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'glEx-ch glEx-' + p.kind;
          b.textContent = String(p.chapter.chapter);
          b.style.setProperty('--fill', String(p.kind === 'lit' ? 1 : p.fill));
          b.setAttribute('aria-label', T('Kapittel ', 'Chapter ') + p.chapter.chapter);
          b.onclick = () => pick(i);
          strip.append(b);
        });
      }
    }
    bg.replaceChildren(stage);
    fit(stage);
    pick(sel, false);
  }

  function pick(i: number, user = true): void {
    sel = i;
    remember.set(fam.base + ':' + mode, state.panes[i]?.chapter.chapter ?? 1);
    select?.(i);
    strip.querySelectorAll<HTMLElement>('.glEx-ch').forEach((b, j) => b.setAttribute('aria-current', String(j === i)));
    strip.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: user ? 'smooth' : 'instant' });
    drawFoot();
  }

  function drawFoot(): void {
    foot.replaceChildren();
    if (fam.locked) {
      const p = document.createElement('p');
      p.className = 'glEx-l1';
      p.textContent = fam.lockText;
      foot.append(p);
      return;
    }
    const p = state.panes[sel];
    if (!p) return;
    const ch = p.chapter;
    const h = document.createElement('h3');
    h.textContent = T(`Kapittel ${ch.chapter}`, `Chapter ${ch.chapter}`);
    const l1 = document.createElement('p');
    l1.className = 'glEx-l1';
    const open = fam.rules.open(fam.journey, ch);
    if (open) {
      l1.textContent = T(`${p.stars} av ${p.maxStars} stjerner`, `${p.stars} of ${p.maxStars} stars`);
      const nx = state.panes[sel + 1];
      if (nx && (nx.kind === 'next' || nx.kind === 'locked') && fam.base < 16) {
        const need = Math.max(0, gate(ch) - p.stars);
        if (need) l1.textContent += T(`, ${need} til kapittel ${nx.chapter.chapter}`, `, ${need} to chapter ${nx.chapter.chapter}`);
      }
    } else {
      l1.textContent = gl28Requirement(fam.journey, ch);
    }
    const grid = document.createElement('div');
    grid.className = 'glEx-boards';
    ch.keys.forEach((k, j) => {
      const rank = fam.journey.ranks[k] ?? 0;
      const ok = open && fam.rules.accessible(fam.journey, k);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'glEx-board' + (!ok ? ' locked' : rank ? ' solved' : '') + (k === p.nextKey ? ' next' : '');
      b.innerHTML = `<b>${j + 1}</b>` + (!ok ? LOCK : rank ? `<small>${'★'.repeat(rank)}</small>` : '');
      b.setAttribute('aria-label', T('Brett ', 'Board ') + (j + 1) + (rank ? `, ${rank} ${T('stjerner', 'stars')}` : '') + (ok ? '' : T(', låst', ', locked')));
      b.onclick = () => (ok ? play(k, ch) : void locked(ch, k, j));
      grid.append(b);
    });
    foot.append(h, l1, grid);
    if (p.nextKey && open) {
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'glEx-go';
      const n = ch.keys.indexOf(p.nextKey) + 1;
      go.textContent = p.solved ? T(`Fortsett med brett ${n}`, `Continue with board ${n}`) : T(`Spill brett ${n}`, `Play board ${n}`);
      go.onclick = () => play(p.nextKey!, ch);
      foot.append(go);
    } else if (!open && fam.base < 16 && G13.canUnlock(fam.journey, ch)) {
      const buy = document.createElement('button');
      buy.type = 'button';
      buy.className = 'glEx-go';
      buy.textContent = T(`Åpne kapitlet for ${G13.unlockPrice(ch)} lumen`, `Open the chapter for ${G13.unlockPrice(ch)} lumen`);
      buy.onclick = () => void buyChapter(ch);
      foot.append(buy);
    }
  }

  function play(k: string, ch: Chapter): void {
    const b = fam.base,
      m = mode,
      c = ch.chapter;
    glA4MenuReturn = () => openExplore(b, m, c);
    close();
    fam.play(k);
  }

  async function locked(ch: Chapter, k: string, j: number): Promise<void> {
    if (fam.base >= 16) return;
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

  async function buyChapter(ch: Chapter): Promise<void> {
    const e2 = gl27E();
    const price = G13.unlockPrice(ch);
    const short = e2.balance < price;
    const ok = await gl19Dialog({
      title: T(`Kapittel ${ch.chapter}`, `Chapter ${ch.chapter}`),
      text: T(`Åpner kapitlet nå for ${price} lumen. Det gir tilgang, ikke stjerner.`, `Opens the chapter now for ${price} lumen. It gives access, not stars.`) + (short ? T(` Du mangler ${price - e2.balance} lumen.`, ` You need ${price - e2.balance} more lumen.`) : ''),
      info: short,
      primary: short ? 'OK' : T(`Åpne for ${price} lumen`, `Open for ${price} lumen`),
    });
    if (!ok || short) return;
    if (GLP36Purchase.run(e2, () => G13.unlock(e2, ch), write35) === 'committed') paint(0);
  }

  const go = (dir: number): void => {
    const n = at + dir;
    if (n < 0 || n >= list.length) return;
    at = n;
    if (!hint.hidden) {
      hint.hidden = true;
      setFlag('glasslight.explore.swiped');
    }
    paint(dir);
  };
  prev.onclick = () => go(-1);
  next.onclick = () => go(1);
  // swipe on the picture, not on the boards
  let sx = 0,
    sy = 0,
    on = false;
  bg.addEventListener('pointerdown', (ev) => {
    on = true;
    sx = ev.clientX;
    sy = ev.clientY;
  });
  d.addEventListener('pointerup', (ev) => {
    if (!on) return;
    on = false;
    const dx = ev.clientX - sx,
      dy = ev.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
  });

  const onResize = (): void => {
    const s = bg.firstElementChild as HTMLElement | null;
    if (s) fit(s);
  };
  addEventListener('resize', onResize);
  d.addEventListener('close', () => {
    removeEventListener('resize', onResize);
    if (dialog === d) dialog = null;
    d.remove();
  });
  dialog = d;
  d.showModal();
  paint(0);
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
        openExplore(f % 8, f >= 8 ? 1 : 0, typeof a[0] === 'number' ? a[0] : undefined);
        return;
      } catch (err) {
        console.error('Glasslight explore', err);
        close();
      }
    }
    return oldLevels.apply(this, [f, ...a]);
  };
}
