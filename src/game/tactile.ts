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

export const PROFILES: Record<TactileKind, Profile> = {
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
  w.GLTactile = api;
}
