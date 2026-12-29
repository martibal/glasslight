// Power profile and its measurement (approved 29.12.2026), for the hidden measurement view.
//
// Four settings, kept on the phone, so the final production profile can be chosen on the S24
// without new builds:
//   - highest frame rate: 30, 60 (default) or 120 a second (src/game/frameGovernor.ts),
//   - highest internal resolution: automatic (default), 1.0, 1.25, 1.5 or 2.0 (the game's gl9Max),
//   - the atmosphere: still, 15 (default in play) or 30 drawings a second (109-glAtm11.js),
//   - the glass wave on or off (the same switch as in Settings).
// And a session measurement: the battery level and temperature as Android reports them, at the
// start, now, the change and the highest temperature, and how many times a second the board and
// the atmosphere were actually drawn. Nothing leaves the phone unless the player shares the text.

import { Capacitor, registerPlugin } from '@capacitor/core';

interface Battery {
  ok: boolean;
  level?: number | null;
  temp?: number | null;
  charging?: boolean;
  currentMa?: number;
}
const Device = registerPlugin<{ battery(): Promise<Battery> }>('GlasslightDevice');

export interface PowerSettings {
  fps: 30 | 60 | 120;
  /** 0 = automatic */
  dpr: 0 | 1 | 1.25 | 1.5 | 2;
  /** 0 = still */
  atm: 0 | 15 | 30;
}
export const DEFAULT_POWER: PowerSettings = { fps: 60, dpr: 0, atm: 15 };
const KEY = 'Glasslight.Power';
const SESSION = 'Glasslight.PowerSession';

export function readPower(raw: string | null): PowerSettings {
  const p = { ...DEFAULT_POWER };
  try {
    const v = JSON.parse(raw || '{}') as Partial<PowerSettings>;
    if ([30, 60, 120].includes(v.fps as number)) p.fps = v.fps!;
    if ([0, 1, 1.25, 1.5, 2].includes(v.dpr as number)) p.dpr = v.dpr!;
    if ([0, 15, 30].includes(v.atm as number)) p.atm = v.atm!;
  } catch {
    /* defaults */
  }
  return p;
}

/** Milliseconds between atmosphere drawings: still never redraws, menus never slower than 30. */
export function atmInterval(p: PowerSettings, inGame: boolean): number {
  if (p.atm === 0) return Infinity;
  return 1000 / (inGame ? p.atm : Math.max(p.atm, 30));
}

interface Session {
  start: number;
  level0: number | null;
  temp0: number | null;
  level: number | null;
  temp: number | null;
  tempMax: number | null;
  charging: boolean;
  currentMa: number | null;
}

export function startPower(): void {
  const w = window as unknown as Record<string, unknown>;
  let p = readPower(safeGet(KEY));
  const native = Capacitor.isNativePlatform();
  let session: Session | null = null;
  try {
    session = JSON.parse(safeGet(SESSION) || 'null') as Session | null;
  } catch {
    session = null;
  }
  // drawings counted: the board (frames in which the game's renderer drew) and the atmosphere
  let boardDraws = 0,
    lastDrawAt = 0,
    wrapped = false;
  const wrap = () => {
    if (wrapped) return;
    let r: { render?: (...a: unknown[]) => unknown } | undefined;
    try {
      r = new Function('return typeof renderer!=="undefined"?renderer:undefined')() as typeof r;
    } catch {
      r = undefined;
    }
    if (!r?.render) return;
    const base = r.render.bind(r);
    r.render = (...a: unknown[]) => {
      const now = performance.now();
      if (now - lastDrawAt > 4) boardDraws++; // several passes of one frame count once
      lastDrawAt = now;
      return base(...a);
    };
    wrapped = true;
  };
  const wrapTimer = setInterval(() => {
    wrap();
    if (wrapped) clearInterval(wrapTimer);
  }, 1000);
  const rates = { board: 0, atm: 0 };
  let lastB = 0,
    lastA = 0,
    lastT = performance.now();
  setInterval(() => {
    if (document.hidden) return;
    const now = performance.now(),
      s = (now - lastT) / 1000,
      a = (w.glAtmDraws as number) || 0;
    rates.board = (boardDraws - lastB) / s;
    rates.atm = (a - lastA) / s;
    lastB = boardDraws;
    lastA = a;
    lastT = now;
  }, 2000);

  // resolution: the game asks gl9Max for its highest ratio; the setting caps it
  const cap = () => {
    try {
      const g = window as unknown as { gl9Max?: (d?: number) => number; __gl9MaxBase?: (d?: number) => number };
      if (!g.gl9Max) return false;
      if (!g.__gl9MaxBase) {
        g.__gl9MaxBase = g.gl9Max;
        g.gl9Max = (d?: number) => {
          const v = g.__gl9MaxBase!(d);
          return p.dpr ? Math.min(v, p.dpr) : v;
        };
      }
      return true;
    } catch {
      return false;
    }
  };
  const capTimer = setInterval(() => {
    if (cap()) clearInterval(capTimer);
  }, 1000);
  const applyResolution = () => {
    try {
      new Function("if(typeof renderer!=='undefined'&&renderer){gl9ResetRate(renderer,'game');dirty=true;}")();
    } catch {
      /* the game picks it up at the next board */
    }
  };
  // frames held below 52 a second on purpose must not read as a slow phone
  const paced = () => {
    const g = window as unknown as { glFramePaced?: () => boolean; __pacedBase?: () => boolean };
    if (!g.glFramePaced || g.__pacedBase) return !!g.__pacedBase;
    g.__pacedBase = g.glFramePaced;
    g.glFramePaced = () => p.fps < 52 || g.__pacedBase!();
    return true;
  };
  const pacedTimer = setInterval(() => {
    if (paced()) clearInterval(pacedTimer);
  }, 1000);

  const read = async (): Promise<Battery | null> => {
    if (!native) return null;
    try {
      return await Device.battery();
    } catch {
      return null;
    }
  };
  const sample = async () => {
    if (!session) return;
    const b = await read();
    if (!b?.ok) return;
    session.level = b.level ?? null;
    session.temp = b.temp ?? null;
    session.charging = !!b.charging;
    session.currentMa = b.currentMa ?? null;
    if (b.temp != null) session.tempMax = Math.max(session.tempMax ?? -Infinity, b.temp);
    safeSet(SESSION, JSON.stringify(session));
  };
  setInterval(() => {
    if (!document.hidden) void sample();
  }, 20000);

  const api = {
    frameMs: () => 1000 / p.fps,
    atmMs: (inGame: boolean) => atmInterval(p, inGame),
    settings: () => ({ ...p }),
    set(next: Partial<PowerSettings>) {
      const dprChanged = next.dpr !== undefined && next.dpr !== p.dpr;
      p = readPower(JSON.stringify({ ...p, ...next }));
      safeSet(KEY, JSON.stringify(p));
      if (dprChanged) applyResolution();
    },
    rates: () => ({ ...rates }),
    native,
    session: () => (session ? { ...session } : null),
    async startSession() {
      const b = await read();
      session = {
        start: Date.now(),
        level0: b?.level ?? null,
        temp0: b?.temp ?? null,
        level: b?.level ?? null,
        temp: b?.temp ?? null,
        tempMax: b?.temp ?? null,
        charging: !!b?.charging,
        currentMa: b?.currentMa ?? null,
      };
      safeSet(SESSION, JSON.stringify(session));
    },
    sample,
    report: () => report(p, session, rates),
  };
  w.GLPower = api;
}

const fmt = (v: number | null | undefined, d = 1, unit = '') => (v == null || !Number.isFinite(v) ? '–' : v.toFixed(d).replace('.', ',') + unit);

export function report(p: PowerSettings, s: Session | null, r: { board: number; atm: number }): string {
  const lines = [
    `Profil: høyst ${p.fps} bilder/s, oppløsning ${p.dpr ? String(p.dpr).replace('.', ',') : 'automatisk'}, atmosfære ${p.atm ? p.atm + ' bilder/s' : 'stille'}`,
    `Tegnet nå: brett ${fmt(r.board)} bilder/s, atmosfære ${fmt(r.atm)} bilder/s`,
  ];
  if (s) {
    const min = (Date.now() - s.start) / 60000;
    lines.push(
      `Måleøkt: ${fmt(min, 1)} min${s.charging ? ' (lader, batteritall gjelder ikke)' : ''}`,
      `Batteri: start ${fmt(s.level0, 0, ' %')}, nå ${fmt(s.level, 0, ' %')}, endring ${s.level0 != null && s.level != null ? fmt(s.level - s.level0, 0, ' %') : '–'}`,
      `Temperatur: start ${fmt(s.temp0, 1, ' °C')}, nå ${fmt(s.temp, 1, ' °C')}, høyeste ${fmt(s.tempMax, 1, ' °C')}`,
    );
    if (s.currentMa != null) lines.push(`Strøm (som telefonen rapporterer): ${fmt(s.currentMa, 0, ' mA')}`);
  } else lines.push('Ingen måleøkt startet.');
  return lines.join('\n');
}

function safeGet(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSet(k: string, v: string): void {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* this session only */
  }
}

type T = (nb: string, en: string) => string;
interface PowerApi {
  settings(): PowerSettings;
  set(p: Partial<PowerSettings>): void;
  rates(): { board: number; atm: number };
  native: boolean;
  startSession(): Promise<void>;
  sample(): Promise<void>;
  report(): string;
}

/** The power part of the hidden measurement view. */
export function powerView(t: T): HTMLElement | null {
  const P = (window as unknown as { GLPower?: PowerApi }).GLPower;
  if (!P) return null;
  const box = document.createElement('div');
  box.className = 'glDiag-power';
  const h = document.createElement('h3');
  h.textContent = t('Strøm og ytelse', 'Power and performance');
  const p = document.createElement('p');
  p.textContent = t(
    'Valgene lagres på telefonen og gjelder straks. Start en måleøkt, spill, og kom tilbake hit for å lese eller dele resultatet.',
    'The choices are kept on the phone and apply at once. Start a session, play, and come back here to read or share the result.',
  );
  box.append(h, p);
  const choice = <K extends keyof PowerSettings>(label: string, key: K, opts: [PowerSettings[K], string][]) => {
    const l = document.createElement('p');
    l.className = 'glDiag-name';
    l.textContent = label;
    const row = document.createElement('div');
    row.className = 'glDiag-choice';
    row.setAttribute('role', 'radiogroup');
    row.setAttribute('aria-label', label);
    const paint = () => {
      for (const b of row.children) b.setAttribute('aria-checked', String((b as HTMLElement).dataset.v === String(P.settings()[key])));
    };
    for (const [v, text] of opts) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.dataset.v = String(v);
      b.textContent = text;
      b.onclick = () => {
        P.set({ [key]: v } as Partial<PowerSettings>);
        paint();
      };
      row.append(b);
    }
    paint();
    box.append(l, row);
  };
  choice(t('Høyeste bildefrekvens', 'Highest frame rate'), 'fps', [
    [30, '30'],
    [60, '60'],
    [120, '120'],
  ]);
  choice(t('Høyeste interne oppløsning', 'Highest internal resolution'), 'dpr', [
    [0, t('Auto', 'Auto')],
    [1, '1,0'],
    [1.25, '1,25'],
    [1.5, '1,5'],
    [2, '2,0'],
  ]);
  choice(t('Atmosfære under spilling', 'Atmosphere in play'), 'atm', [
    [0, t('Stille', 'Still')],
    [15, '15'],
    [30, '30'],
  ]);
  // the glass wave, the same switch as in Settings
  const wave = (window as unknown as { GLWave?: { st: { on: boolean; pulse: unknown } } }).GLWave;
  if (wave) {
    const l = document.createElement('p');
    l.className = 'glDiag-name';
    l.textContent = t('Glassbølge', 'Glass wave');
    const row = document.createElement('div');
    row.className = 'glDiag-choice';
    row.setAttribute('role', 'radiogroup');
    row.setAttribute('aria-label', l.textContent);
    const opts: [boolean, string][] = [
      [true, t('På', 'On')],
      [false, t('Av', 'Off')],
    ];
    const paint = () => {
      for (const b of row.children) b.setAttribute('aria-checked', String((b as HTMLElement).dataset.v === String(wave.st.on)));
    };
    for (const [v, text] of opts) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.dataset.v = String(v);
      b.textContent = text;
      b.onclick = () => {
        wave.st.on = v;
        if (!v) wave.st.pulse = null;
        safeSet('Glasslight.GlassWave', v ? 'on' : 'off');
        paint();
      };
      row.append(b);
    }
    paint();
    box.append(l, row);
  }
  // not a pre: the measurement report above is the view's one pre
  const tw = (window as unknown as { GLWave?: { tune(): { strength: number; dur: number }; setTune(t: Partial<{ strength: number; dur: number }>): void } }).GLWave;
  if (tw?.tune) {
    const opt = (label: string, key: 'strength' | 'dur', opts: [number, string][]) => {
      const l = document.createElement('p');
      l.className = 'glDiag-name';
      l.textContent = label;
      const row = document.createElement('div');
      row.className = 'glDiag-choice';
      row.setAttribute('role', 'radiogroup');
      row.setAttribute('aria-label', label);
      const paint = () => {
        for (const b of row.children) b.setAttribute('aria-checked', String(Number((b as HTMLElement).dataset.v) === tw.tune()[key]));
      };
      for (const [v, text] of opts) {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.dataset.v = String(v);
        b.textContent = text;
        b.onclick = () => {
          tw.setTune({ [key]: v });
          paint();
        };
        row.append(b);
      }
      paint();
      box.append(l, row);
    };
    opt(t('Bølgestyrke', 'Wave strength'), 'strength', [
      [0.5, '50 %'],
      [0.75, '75 %'],
      [1, '100 %'],
    ]);
    opt(t('Bølgens varighet', 'Wave length'), 'dur', [
      [300, '300 ms'],
      [350, '350 ms'],
      [450, '450 ms'],
    ]);
  }
  const live = document.createElement('div');
  live.className = 'glDiag-live';
  const start = document.createElement('button');
  start.type = 'button';
  start.className = 'gl-secondary';
  start.textContent = t('Start ny måleøkt', 'Start a new session');
  start.onclick = () => void P.startSession().then(paint);
  const note = document.createElement('small');
  if (!P.native) note.textContent = t('Batteri og temperatur finnes bare i appen.', 'Battery and temperature exist only in the app.');
  const paint = () => {
    live.textContent = P.report();
  };
  box.append(start, note, live);
  void P.sample().then(paint);
  paint();
  const timer = setInterval(() => {
    if (!box.isConnected) return clearInterval(timer);
    void P.sample().then(paint);
  }, 2000);
  return box;
}
