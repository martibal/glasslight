// When the phone takes the 3D surface away.
//
// Android may take a page's WebGL context when graphics memory runs short (several 3D views, a
// large surface resized often). The game has no way to rebuild its scene on a new context, so the
// screen stood dead until the player left the app and came back. Now the game saves and reloads
// by itself: progress is written first, and the reload opens on the home screen.
//
// A reload that happens again within a minute is not repeated, so a phone that keeps losing the
// context does not end in a loop.

declare const renderer: { domElement: HTMLCanvasElement } | undefined;
declare function write35(): boolean;

const KEY = 'Glasslight.ContextReload';
export const WINDOW_MS = 60_000;

/** Whether a reload may happen now, given the time of the last one (or null). */
export function mayReload(last: number | null, now: number): boolean {
  return last === null || !Number.isFinite(last) || now - last > WINDOW_MS || now < last;
}

const main = (): HTMLCanvasElement | null => {
  try {
    return renderer?.domElement ?? null;
  } catch {
    return null;
  }
};

export function startContextLoss(): void {
  window.addEventListener(
    'webglcontextlost',
    (e) => {
      if (e.target !== main()) return;
      e.preventDefault();
      let last: number | null = null;
      try {
        const v = sessionStorage.getItem(KEY);
        last = v === null ? null : Number(v);
      } catch {
        /* no session storage: reload once */
      }
      const now = Date.now();
      if (!mayReload(last, now)) return;
      try {
        sessionStorage.setItem(KEY, String(now));
      } catch {
        /* nothing to remember it in */
      }
      try {
        write35();
      } catch {
        /* the game saves on every change anyway */
      }
      setTimeout(() => location.reload(), 300);
    },
    { capture: true },
  );
}
