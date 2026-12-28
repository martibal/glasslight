// Test builds only, until the owner has chosen: Settings opens the press-response drafts
// (public/proto/trykk.html) over the game. The drafts run in a frame of the same page, so they
// reach the phone's haptics through window.GLHaptics. Removed once a variant is chosen.

declare function gl27Button(text: string, fn: () => void, disabled?: boolean, primary?: boolean): HTMLButtonElement;

function open(): void {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#0b1322';
  const f = document.createElement('iframe');
  f.src = './proto/trykk.html';
  f.style.cssText = 'border:0;width:100%;height:100%';
  box.append(f);
  (window as unknown as { GLCloseProto?: () => void }).GLCloseProto = () => box.remove();
  document.body.append(box);
}

export function startProtoLink(): void {
  const w = window as unknown as Record<string, unknown>;
  const settings = w.settings35;
  const native = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  if (!native || typeof settings !== 'function') return;
  w.settings35 = function (this: unknown, ...a: unknown[]) {
    const r = (settings as (...x: unknown[]) => unknown).apply(this, a);
    const c = document.getElementById('browseContent35');
    if (c && !c.querySelector('.glProtoLink')) {
      const b = gl27Button('Test: trykkrespons', open);
      b.classList.add('glProtoLink');
      c.append(b);
    }
    return r;
  };
}
