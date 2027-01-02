// Glasslight's tactile language: five vibration profiles, one per kind of event, so a player can
// tell what happened with the sound off. They should feel like the glass, not like a phone alert:
// short, precise and refined. Played through the phone's own haptic motor (GlasslightHapticsPlugin),
// never the browser's vibrate(). Start values for calibration on the S24, approved 29.12.2026.
//
// One action plays one profile: events raised while one action runs (a light that also completes a
// side and the board) are gathered and only the strongest is played, by PRIORITY. A new profile
// stops the one still playing, so fast taps never overlap.

export type TactileKind = 'on' | 'off' | 'invalid' | 'side' | 'board';

export interface Profile {
  /** pulse, pause, pulse, ... in ms */
  timings: number[];
  /** strength of each pulse, 0 to 1 (pauses are silent) */
  amps: number[];
}

export const DEFAULTS: Record<TactileKind, Profile> = {
  // energy wakes in the glass: one short, precise click
  on: { timings: [12], amps: [0.7] },
  // the energy lets go: softer and weaker
  off: { timings: [8], amps: [0.35] },
  // resistance: two short, firm pulses
  invalid: { timings: [20, 30, 20], amps: [0.75, 0.75] },
  // mastery: three rising pulses
  side: { timings: [15, 25, 20, 25, 30], amps: [0.4, 0.65, 0.85] },
  // reward: four rising pulses ending in the longest
  board: { timings: [15, 30, 20, 30, 30, 40, 55], amps: [0.35, 0.55, 0.8, 1] },
};

// Calibration on the phone (the hidden measurement view): values set there are kept on the phone
// and replace the defaults until reset, so the profiles can be tuned without a new build.
const TUNED = 'Glasslight.Tactile';
export const PROFILES: Record<TactileKind, Profile> = structuredClone(DEFAULTS);

/** A profile is valid with 1 to 9 steps of 1 to 200 ms and one strength (0 to 1) per pulse. */
export function validProfile(p: Profile): boolean {
  return (
    Array.isArray(p?.timings) &&
    Array.isArray(p?.amps) &&
    p.timings.length >= 1 &&
    p.timings.length <= 9 &&
    p.timings.length % 2 === 1 &&
    p.timings.every((t) => Number.isFinite(t) && t >= 1 && t <= 200) &&
    p.amps.length === (p.timings.length + 1) / 2 &&
    p.amps.every((a) => Number.isFinite(a) && a >= 0 && a <= 1)
  );
}
function loadTuned(): void {
  try {
    const v = JSON.parse(localStorage.getItem(TUNED) || '{}') as Partial<Record<TactileKind, Profile>>;
    for (const k of Object.keys(DEFAULTS) as TactileKind[]) if (v[k] && validProfile(v[k]!)) PROFILES[k] = v[k]!;
  } catch {
    /* defaults stay */
  }
}
function saveTuned(): void {
  try {
    localStorage.setItem(TUNED, JSON.stringify(PROFILES));
  } catch {
    /* kept for this session only */
  }
}

/** Higher wins when one action raises several events. */
export const PRIORITY: Record<TactileKind, number> = { off: 1, on: 1, invalid: 2, side: 3, board: 4 };

/** The waveform for Android: every step with its strength (0 for a pause), strengths 1 to 255. */
export function waveform(p: Profile): { timings: number[]; amps: number[] } {
  const amps: number[] = [];
  p.timings.forEach((_, i) => amps.push(i % 2 ? 0 : Math.max(1, Math.min(255, Math.round(255 * (p.amps[i / 2] ?? 1))))));
  return { timings: p.timings.map((t) => Math.max(1, Math.round(t))), amps };
}

/** The strongest of the events gathered for one action. */
export function strongest(kinds: TactileKind[]): TactileKind | null {
  let best: TactileKind | null = null;
  for (const k of kinds) if (!best || PRIORITY[k] > PRIORITY[best]) best = k;
  return best;
}

interface Haptics {
  native: boolean;
  play(o: { kind: 'wave'; timings: number[]; amps: number[]; usage: 'touch' }): Promise<unknown>;
}

export function startTactile(): void {
  loadTuned();
  const w = window as unknown as { GLHaptics?: Haptics; GLTactile?: object };
  let pending: TactileKind[] = [];
  const api = {
    get native() {
      return !!w.GLHaptics?.native;
    },
    /** Raise an event; allowed is the game's own vibration setting and guards. */
    event(kind: TactileKind, allowed = true) {
      if (!allowed || !w.GLHaptics?.native || document.hidden || !PROFILES[kind]) return;
      if (!pending.length)
        queueMicrotask(() => {
          const k = strongest(pending);
          pending = [];
          if (k) void w.GLHaptics?.play({ kind: 'wave', ...waveform(PROFILES[k]), usage: 'touch' }).catch(() => undefined);
        });
      pending.push(kind);
    },
  };
  w.GLTactile = { ...api, play, tuner };
}

function play(k: TactileKind): void {
  const h = (window as unknown as { GLHaptics?: Haptics }).GLHaptics;
  if (h?.native) void h.play({ kind: 'wave', ...waveform(PROFILES[k]), usage: 'touch' }).catch(() => undefined);
}

const NAMES: Record<TactileKind, [string, string]> = {
  on: ['Tenning', 'Light on'],
  off: ['Slokking', 'Light off'],
  invalid: ['Ugyldig tenning', 'Invalid light'],
  side: ['Fullført side', 'Side completed'],
  board: ['Fullført brett', 'Board completed'],
};

/** The calibration part of the hidden measurement view: rhythm and strength per profile. */
function tuner(t: (nb: string, en: string) => string): HTMLElement {
  const box = document.createElement('div');
  box.className = 'glDiag-tactile';
  const h = document.createElement('h3');
  h.textContent = t('Vibrasjon', 'Vibration');
  const p = document.createElement('p');
  p.textContent = t(
    'Rytme er puls, pause, puls og så videre i millisekunder. Styrke er én verdi i prosent per puls. Endringer lagres på telefonen og brukes straks.',
    'Rhythm is pulse, pause, pulse and so on in milliseconds. Strength is one value in per cent per pulse. Changes are kept on the phone and used at once.',
  );
  box.append(h, p);
  const list = (a: number[], k = 1) => a.map((x) => Math.round(x * k)).join(', ');
  const parse = (v: string, k = 1) => v.split(/[,\s]+/).filter(Boolean).map((x) => Number(x) / k);
  for (const k of Object.keys(DEFAULTS) as TactileKind[]) {
    const row = document.createElement('div');
    row.className = 'glDiag-row';
    const name = document.createElement('p');
    name.className = 'glDiag-name';
    name.textContent = t(...NAMES[k]);
    const field = (label: string, value: string) => {
      const l = document.createElement('label');
      l.textContent = label;
      const i = document.createElement('input');
      i.type = 'text';
      i.inputMode = 'numeric';
      i.value = value;
      l.append(i);
      return [l, i] as const;
    };
    const [lr, ir] = field(t('Rytme (ms)', 'Rhythm (ms)'), list(PROFILES[k].timings));
    const [la, ia] = field(t('Styrke (%)', 'Strength (%)'), list(PROFILES[k].amps, 100));
    const note = document.createElement('small');
    const apply = () => {
      const next = { timings: parse(ir.value), amps: parse(ia.value, 100) };
      if (!validProfile(next)) {
        note.textContent = t('Ugyldig: et oddetall steg (1 til 9) på 1 til 200 ms, og én styrke per puls.', 'Not valid: an odd number of steps (1 to 9) of 1 to 200 ms, and one strength per pulse.');
        return false;
      }
      PROFILES[k] = next;
      saveTuned();
      note.textContent = '';
      return true;
    };
    ir.onchange = ia.onchange = apply;
    const test = document.createElement('button');
    test.type = 'button';
    test.className = 'gl-secondary';
    test.textContent = t('Prøv', 'Try');
    test.onclick = () => {
      if (apply()) play(k);
    };
    row.append(name, lr, la, test, note);
    box.append(row);
  }
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'gl-link';
  reset.textContent = t('Tilbake til standardverdiene', 'Back to the default values');
  reset.onclick = () => {
    for (const k of Object.keys(DEFAULTS) as TactileKind[]) PROFILES[k] = structuredClone(DEFAULTS[k]);
    try {
      localStorage.removeItem(TUNED);
    } catch {
      /* nothing kept */
    }
    box.replaceWith(tuner(t));
  };
  box.append(reset);
  return box;
}
