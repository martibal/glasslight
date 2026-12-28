// Test builds only, until the owner has chosen: Settings links to the press-response drafts
// (public/proto/trykk.html), which call the phone's own haptic effects. Removed once chosen.

declare function gl27Button(text: string, fn: () => void, disabled?: boolean, primary?: boolean): HTMLButtonElement;

export function startProtoLink(): void {
  const w = window as unknown as Record<string, unknown>;
  const settings = w.settings35;
  const native = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  if (!native || typeof settings !== 'function') return;
  w.settings35 = function (this: unknown, ...a: unknown[]) {
    const r = (settings as (...x: unknown[]) => unknown).apply(this, a);
    const c = document.getElementById('browseContent35');
    if (c && !c.querySelector('.glProtoLink')) {
      const b = gl27Button('Test: trykkrespons', () => location.assign('./proto/trykk.html'));
      b.classList.add('glProtoLink');
      c.append(b);
    }
    return r;
  };
}
