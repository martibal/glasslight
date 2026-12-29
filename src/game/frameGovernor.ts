// Fewer frames when nothing is being touched.
//
// The sky, the aurora, the dust and the lit glass animate on every screen, at the display's rate
// (up to 120 times a second on a phone at 120 Hz), even while the player sits and thinks. They
// move slowly, so 30 frames a second looks the same. This wraps requestAnimationFrame: while the
// player touches the screen, and for a short while after, every frame runs as before; when the
// player is still and no celebration plays, the queued callbacks run at most 30 times a second,
// and never more than 60.
// Nothing is skipped, only spaced out. While frames are spaced out, the game's resolution control
// does not measure them (window.glFramePaced).

export const IDLE_AFTER_MS = 2000;
export const IDLE_INTERVAL_MS = 1000 / 30;
// Never more than 60 frames a second, also while touching and in celebrations: on a 120 Hz screen
// every second frame is enough for this game, and it halves the drawing work (approved 29.12.2026).
export const MAX_INTERVAL_MS = 1000 / 60;

type Native = { request: (cb: FrameRequestCallback) => number; cancel: (id: number) => void };

export interface Governor {
  request(cb: FrameRequestCallback): number;
  cancel(id: number): void;
  input(now: number): void;
  /** true while frames are spaced out: frame rates measured now say nothing about the phone */
  paced(): boolean;
}

/** The scheduler itself, with the browser's frame functions passed in (tested in isolation). */
export function governor(native: Native, busy: () => boolean, clock: () => number, maxMs: () => number = () => MAX_INTERVAL_MS): Governor {
  let queue = new Map<number, FrameRequestCallback>();
  let next = 1;
  let pending = 0;
  let lastRun = -Infinity;
  let lastInput = -Infinity;
  const pump = (t: number) => {
    pending = 0;
    if (!queue.size) return;
    const idle = clock() - lastInput > IDLE_AFTER_MS && !busy();
    if (t - lastRun < (idle ? Math.max(IDLE_INTERVAL_MS, maxMs()) : maxMs()) - 1) {
      pending = native.request(pump);
      return;
    }
    lastRun = t;
    const run = queue;
    queue = new Map();
    for (const cb of run.values()) {
      try {
        cb(t);
      } catch (e) {
        // as a thrown animation callback would: reported, and the others still run
        setTimeout(() => {
          throw e;
        });
      }
    }
  };
  return {
    request(cb) {
      const id = next++;
      queue.set(id, cb);
      if (!pending) pending = native.request(pump);
      return id;
    },
    cancel(id) {
      queue.delete(id);
    },
    input(now) {
      lastInput = now;
    },
    paced() {
      return clock() - lastInput > IDLE_AFTER_MS && !busy();
    },
  };
}

declare const celebration: unknown;

export function startFrameGovernor(): void {
  // browser tests drive the game without touch input and wait for frames; they keep the full rate
  // (the scheduler itself is tested in tests/frameGovernor.test.ts)
  if (navigator.webdriver) return;
  const w = window as unknown as { requestAnimationFrame: typeof requestAnimationFrame; cancelAnimationFrame: typeof cancelAnimationFrame };
  const native = { request: w.requestAnimationFrame.bind(window), cancel: w.cancelAnimationFrame.bind(window) };
  const busy = () => {
    try {
      return !!celebration;
    } catch {
      return false;
    }
  };
  // the ceiling can be changed in the hidden measurement view (src/diag/power.ts)
  const ceiling = () => (window as unknown as { GLPower?: { frameMs(): number } }).GLPower?.frameMs() ?? MAX_INTERVAL_MS;
  const g = governor(native, busy, () => performance.now(), ceiling);
  w.requestAnimationFrame = (cb) => g.request(cb);
  // The game lowers its resolution when it draws fewer than 52 frames a second. Frames spaced out
  // on purpose must not count, or every rest reads as a slow phone (see optimize.mjs step 19).
  (window as unknown as { glFramePaced?: () => boolean }).glFramePaced = () => g.paced();
  w.cancelAnimationFrame = (id) => g.cancel(id);
  const mark = () => g.input(performance.now());
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'touchstart', 'touchmove'])
    window.addEventListener(type, mark, { capture: true, passive: true });
  mark();
}
