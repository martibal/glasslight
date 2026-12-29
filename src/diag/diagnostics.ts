// Hidden measurement view (kravspesifikasjon T0.1 and T0.2).
//
// Under Profil, Om og kontakt (the person icon at the top right of Home), the version line shows the version, the commit and the
// build number. A long press on it opens this view. When measuring is on, the game records, for
// each board and for the menus between them:
//   - drawn frames per second and the time between frames while the player uses the screen
//     (frames the governor spaces out on purpose are rest and do not count),
//   - the game's own work per frame,
//   - long tasks (the page frozen for 50 ms or more),
//   - the time from the tap that opened a board until it can be played.
// The time from start to the first menu is always recorded, since it happens before the view can
// be opened. Measuring changes nothing in what is drawn. It is off until turned on, and the
// setting is kept on the phone. The result can be shared as plain text.

import './diagnostics.css';
import { reportText, summarize, type Frame, type Segment, type SegmentSummary } from './stats';
import { playTimeReport } from './playtime';
import { powerView } from './power';

declare const screen35: string | undefined;
declare const boardKey: string | undefined;
declare const renderer: { getPixelRatio?: () => number; getContext?: () => WebGLRenderingContext } | undefined;
declare const gl15fId: string | undefined;
declare const GL34: { language?: string } | undefined;
declare function gl27Fact(k: string): string;

const ENABLED = 'Glasslight.Diagnostics.On';
const STORE = 'Glasslight.Diagnostics';
const KEEP = 30;
// the browser's own scheduler, taken before the frame governor replaces it
const nativeRaf = window.requestAnimationFrame.bind(window);

const en = () => {
  try {
    return GL34?.language === 'en';
  } catch {
    return false;
  }
};
const t = (nb: string, enText: string) => (en() ? enText : nb);
const safe = <T>(f: () => T, fallback: T): T => {
  try {
    return f();
  } catch {
    return fallback;
  }
};

interface Stored {
  startMs: number | null;
  contextLost: number;
  rows: SegmentSummary[];
}

const state = {
  on: false,
  startMs: null as number | null,
  contextLost: 0,
  rows: [] as SegmentSummary[],
  current: null as Segment | null,
  key: '',
  lastTap: 0,
  wrapped: null as null | { before: typeof requestAnimationFrame; wrapper: typeof requestAnimationFrame },
  observer: null as PerformanceObserver | null,
  looping: false,
};

function load(): void {
  try {
    state.on = localStorage.getItem(ENABLED) === '1';
    const s = JSON.parse(localStorage.getItem(STORE) || 'null') as Stored | null;
    if (s && Array.isArray(s.rows)) {
      state.rows = s.rows.slice(-KEEP);
      state.contextLost = Number(s.contextLost) || 0;
    }
  } catch {
    /* a phone without storage measures this session only */
  }
}
function save(): void {
  try {
    localStorage.setItem(ENABLED, state.on ? '1' : '0');
    localStorage.setItem(STORE, JSON.stringify({ startMs: state.startMs, contextLost: state.contextLost, rows: state.rows } satisfies Stored));
  } catch {
    /* ignore */
  }
}

/** What the player is looking at now: a board that can be played, a board still loading, or a menu. */
export function where(): { key: string; label: string; playing: boolean } {
  const geo = document.querySelector<HTMLDialogElement>('dialog#ring31.cp40Playing[open]');
  if (geo) {
    const sub = geo.querySelector('.geoSubtitle')?.textContent?.trim() || '';
    const name = geo.querySelector('h2')?.textContent?.trim() || 'Geometri';
    return { key: 'geo:' + name + ':' + sub, label: name + ', ' + sub, playing: true };
  }
  const scr = safe(() => screen35, undefined);
  if (scr === 'game') {
    const k = safe(() => boardKey, undefined) || '';
    const warm = document.getElementById('gl31WarmBadge');
    if (warm && !warm.hidden) return { key: 'loading:' + k, label: t('Laster', 'Loading'), playing: false };
    return { key: 'game:' + k, label: safe(() => gl27Fact(k), k) + ' (' + k + ')', playing: true };
  }
  return { key: 'menu', label: t('Meny', 'Menu'), playing: false };
}

function close(now: number): void {
  const s = state.current;
  if (!s) return;
  s.end = now;
  // a glance of under a second tells nothing, unless it carries a load time
  if (s.end - s.start >= 1000 || s.readyMs !== null) {
    state.rows.push(summarize(s));
    state.rows = state.rows.slice(-KEEP);
    save();
  }
  state.current = null;
}

function open(now: number, w: { key: string; label: string; playing: boolean }): void {
  const tapAge = now - state.lastTap;
  const ready = w.playing && state.lastTap > 0 && tapAge < 15_000 ? tapAge : null;
  state.current = { label: w.label, start: now, end: now, frames: [], longTasks: [], readyMs: ready };
  if (ready !== null) state.lastTap = 0;
}

function watch(): void {
  if (!state.on) {
    state.looping = false;
    return;
  }
  const w = where();
  if (w.key !== state.key) {
    const now = performance.now();
    // a board still loading belongs to the board, so the load time is measured from the tap
    if (!w.key.startsWith('loading:')) {
      close(now);
      open(now, w);
    }
    state.key = w.key;
  }
  nativeRaf(watch);
}

function wrap(): void {
  if (state.wrapped) return;
  const before = window.requestAnimationFrame;
  const wrapper: typeof requestAnimationFrame = (cb) =>
    before.call(window, (ts) => {
      const t0 = performance.now();
      try {
        cb(ts);
      } finally {
        const s = state.current;
        if (s) {
          const work = performance.now() - t0;
          const last = s.frames[s.frames.length - 1];
          if (last && last.at === ts) last.work += work;
          else s.frames.push({ at: ts, work, paced: safe(() => !!(window as unknown as { glFramePaced?: () => boolean }).glFramePaced?.(), false) } satisfies Frame);
          if (s.frames.length > 20_000) s.frames.splice(0, 5_000);
        }
      }
    });
  window.requestAnimationFrame = wrapper;
  state.wrapped = { before, wrapper };
  try {
    state.observer = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) state.current?.longTasks.push(e.duration);
    });
    state.observer.observe({ type: 'longtask', buffered: false });
  } catch {
    state.observer = null;
  }
}

function unwrap(): void {
  if (state.wrapped && window.requestAnimationFrame === state.wrapped.wrapper) window.requestAnimationFrame = state.wrapped.before;
  state.wrapped = null;
  state.observer?.disconnect();
  state.observer = null;
}

export function setMeasuring(on: boolean): void {
  if (on === state.on && (on ? state.looping : true)) return;
  state.on = on;
  save();
  if (on) {
    wrap();
    state.key = '';
    if (!state.looping) {
      state.looping = true;
      nativeRaf(watch);
    }
  } else {
    close(performance.now());
    unwrap();
  }
}

function gpu(): string {
  return safe(() => {
    const g = renderer?.getContext?.();
    if (!g) return '–';
    const d = g.getExtension('WEBGL_debug_renderer_info');
    return String(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER));
  }, '–');
}

export function head(): Record<string, string | number | null> {
  const b = window.GLBuild;
  const ua = navigator.userAgent;
  const device = (/Android [^;)]*;[^;)]*/.exec(ua)?.[0] ?? ua).slice(0, 80);
  return {
    [t('Versjon', 'Version')]: b?.about?.version ?? null,
    Commit: b?.about?.sha ?? null,
    [t('Bygg', 'Build')]: b?.about?.run || null,
    [t('Enhet', 'Device')]: device,
    [t('Skjerm', 'Screen')]: screen.width + '×' + screen.height + ' @' + window.devicePixelRatio,
    [t('Bildeoppløsning', 'Render scale')]: safe(() => renderer?.getPixelRatio?.() ?? null, null),
    [t('Grafikk', 'Graphics')]: gpu(),
    [t('Grafikkprofil', 'Graphics profile')]: safe(() => gl15fId ?? null, null),
    [t('Tapt grafikk', 'Lost graphics')]: state.contextLost,
  };
}

export function report(): string {
  // the segment still running is shown too, so what was just played is never missing
  const live = state.current ? [{ ...summarize({ ...state.current, end: performance.now() }), label: state.current.label + t(' (pågår)', ' (running)') }] : [];
  // T5.10: measured play time goes in the same shared text
  // the power profile and the battery session go with it
  const power = (window as unknown as { GLPower?: { report(): string } }).GLPower?.report();
  return reportText(head(), state.startMs, [...state.rows, ...live], en()) + '\n\n' + playTimeReport(en()) + (power ? '\n\n' + power : '');
}

function sheet(): void {
  document.getElementById('glDiag')?.remove();
  const d = document.createElement('dialog');
  d.id = 'glDiag';
  // back and home in the header, where the shared floating buttons (#gl50Nav) take them over
  const top = document.createElement('div');
  top.className = 'glDiag-head';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'glDiag-icon';
  back.setAttribute('aria-label', t('Tilbake', 'Back'));
  back.textContent = '‹';
  const home = document.createElement('button');
  home.type = 'button';
  home.className = 'glDiag-icon';
  home.setAttribute('aria-label', t('Hjem', 'Home'));
  home.textContent = '⌂';
  const h = document.createElement('h2');
  h.textContent = t('Måling', 'Measurement');
  top.append(back, home, h);
  const p = document.createElement('p');
  p.textContent = t(
    'Måler bilder per sekund, bildetid og lastetid mens du spiller. Slå på, spill noen brett og kom tilbake hit for å dele resultatet.',
    'Measures frames per second, frame time and load time while you play. Turn it on, play a few boards and come back here to share the result.',
  );
  const status = document.createElement('p');
  status.className = 'glDiag-status';
  const pre = document.createElement('pre');
  const primary = document.createElement('button');
  primary.className = 'gl-primary';
  const share = document.createElement('button');
  share.className = 'gl-secondary';
  share.textContent = t('Del resultat', 'Share result');
  const links = document.createElement('div');
  links.className = 'glDiag-links';
  const clear = document.createElement('button');
  clear.className = 'gl-link';
  clear.textContent = t('Tøm målinger', 'Clear measurements');
  links.append(clear);
  const paint = () => {
    status.textContent = state.on ? t('Måling er på.', 'Measuring is on.') : t('Måling er av.', 'Measuring is off.');
    primary.textContent = state.on ? t('Slå av måling', 'Turn measuring off') : t('Slå på måling', 'Turn measuring on');
    pre.textContent = report();
  };
  primary.onclick = () => {
    setMeasuring(!state.on);
    paint();
  };
  share.onclick = () => {
    const text = report();
    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    const done = () => {
      share.textContent = t('Kopiert', 'Copied');
    };
    if (nav.share) void nav.share({ title: 'Glasslight', text }).catch(() => navigator.clipboard?.writeText(text).then(done, () => undefined));
    else void navigator.clipboard?.writeText(text).then(done, () => undefined);
  };
  clear.onclick = () => {
    state.rows = [];
    state.contextLost = 0;
    save();
    paint();
  };
  back.onclick = () => d.close();
  home.onclick = () => {
    d.close();
    safe(() => (window as unknown as { openHome35?: () => void }).openHome35?.(), undefined);
  };
  d.addEventListener('close', () => d.remove());
  d.append(top, p, status, primary, share, pre, links);
  // vibration calibration (src/game/tactile.ts)
  const tac = (window as unknown as { GLTactile?: { tuner?: (tr: typeof t) => HTMLElement } }).GLTactile;
  const pw = powerView(t);
  if (pw) d.append(pw);
  if (tac?.tuner) d.append(tac.tuner(t));
  document.body.append(d);
  paint();
  d.showModal();
}

/** Called by the legacy About screen for the version value (optimize.mjs step 21). */
function attach(el: HTMLElement): void {
  // Android turns a long press on text into a text selection and cancels the touch. The value is
  // not selectable, and Android's own long press (contextmenu) opens the view directly.
  el.style.userSelect = 'none';
  el.style.setProperty('-webkit-user-select', 'none');
  el.style.setProperty('-webkit-touch-callout', 'none');
  const show = () => {
    if (!document.querySelector('#glDiag[open]')) sheet();
  };
  let timer: number | undefined;
  const cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  el.addEventListener('pointerdown', () => {
    cancel();
    timer = window.setTimeout(() => {
      timer = undefined;
      show();
    }, 700);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(type, cancel);
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    cancel();
    show();
  });
}

export function startDiagnostics(): void {
  load();
  const b = __APP_BUILD__;
  window.GLBuild = { ...(window.GLBuild ?? { version: __APP_VERSION__, economy: '' }), about: { version: b.version, sha: b.sha, run: b.run, date: b.date, revision: b.sha + (b.run ? ', ' + t('bygg ', 'build ') + b.run : '') } };
  (window as unknown as { glDiagAttach?: (el: HTMLElement) => void; glDiag?: unknown }).glDiagAttach = attach;
  (window as unknown as { glDiag?: unknown }).glDiag = { report, setMeasuring, where, open: sheet };
  window.addEventListener('pointerup', (e) => {
    if (e.isPrimary) state.lastTap = performance.now();
  }, { capture: true, passive: true });
  window.addEventListener('webglcontextlost', () => {
    state.contextLost++;
    save();
  }, { capture: true });
  // start to first menu, measured from the moment the page began to load
  const first = () => {
    const s = safe(() => screen35, undefined);
    if (s === 'home' || s === 'browse' || document.getElementById('glWelcomeV3')) {
      state.startMs = Math.round(performance.now());
      save();
      return;
    }
    if (performance.now() < 120_000) nativeRaf(first);
  };
  first();
  if (state.on) {
    state.on = false;
    setMeasuring(true);
  }
}
