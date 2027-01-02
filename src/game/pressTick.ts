// A soft glass tick the moment a finger touches a cell (scripts/legacy/optimize.mjs, step 10).
// Lighting a cell waits for the finger to lift, because a touch can still become a cross (hold)
// or a turn of the lantern (drag). The tick answers the touch itself, so the game feels immediate.
// It is synthesised, very quiet, and follows the game's sound switch.

declare function s4Audio(): AudioContext | null;
declare function gl20Enabled(): boolean;
declare function glEffectVolume(): number;

/** Envelope of the tick: peak gain and decay time in seconds. Kept far below the light sound. */
export const TICK = { peak: 0.045, decay: 0.055, partials: [2350, 3520] as const };

let last = 0;

export function tick(ctx: AudioContext, volume = 1, now = ctx.currentTime): void {
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, now);
  out.gain.linearRampToValueAtTime(Math.max(0.0002, TICK.peak * volume), now + 0.002);
  out.gain.exponentialRampToValueAtTime(0.0001, now + TICK.decay);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 5200;
  out.connect(lp).connect(ctx.destination);
  TICK.partials.forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.value = i ? 0.35 : 1;
    o.connect(g).connect(out);
    o.start(now);
    o.stop(now + TICK.decay + 0.01);
  });
}

export function startPressTick(): void {
  (window as unknown as { GLPressTick?: () => void }).GLPressTick = () => {
    const t = performance.now();
    if (t - last < 40) return; // a second finger in the same instant: one tick
    last = t;
    try {
      if (typeof gl20Enabled === 'function' && !gl20Enabled()) return;
      const ctx = typeof s4Audio === 'function' ? s4Audio() : null;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
      tick(ctx, typeof glEffectVolume === 'function' ? Math.min(1, Math.max(0, glEffectVolume())) : 1);
    } catch {
      /* no sound is fine */
    }
  };
}
