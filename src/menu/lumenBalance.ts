// The lumen balance in the top row of every menu screen, the home screen included: the drop and
// the number, no box. It sits where the browse screens had theirs (left of the profile button),
// takes its place there, and opens the store on tap as that one did. On a board it stands left of
// the timer.

import './lumenBalance.css';

declare const screen35: string;
declare function gl27E(): { balance: number };
declare function gl27Store(): void;
declare function gl12Num(n: number): string;

const DROP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2c-2.8 4.7-7 8.4-7 13a7 7 0 0 0 14 0c0-4.6-4.2-8.3-7-13Z"/><path d="M9 16c0 1.7 1.3 3 3 3"/></svg>';

const visible = (el: Element | null): el is HTMLElement => {
  if (!(el instanceof HTMLElement)) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};

/** Where the top row is: the profile button if it shows, else the back button of the screen. */
function anchor(): { top: number; height: number; right: number } | null {
  if (screen35 === 'game') {
    const clock = document.getElementById('attemptClock');
    if (!visible(clock)) return null;
    const r = clock.getBoundingClientRect();
    return { top: r.top, height: r.height, right: window.innerWidth - r.left + 6 };
  }
  // the home screen in the LumiLit design (homeLook.ts): level with the wordmark, at the right margin
  const logo = document.querySelector('#home35 .a4-screen.llHome .a4-logo');
  if (visible(logo)) {
    const r = logo.getBoundingClientRect();
    return { top: r.top, height: r.height, right: 24 };
  }
  // the browse screens' profile button, or the home screen's
  const profile = [document.getElementById('glCP25Profile'), document.getElementById('a4Profile')].find(visible) ?? null;
  if (profile) {
    const r = profile.getBoundingClientRect();
    return { top: r.top, height: r.height, right: window.innerWidth - r.left + 4 };
  }
  const back = [...document.querySelectorAll('#glExplore .glEx-back, #gl50Nav button')].find(visible);
  if (!back) return null;
  const r = back.getBoundingClientRect();
  return { top: r.top, height: r.height, right: 16 };
}

const blocked = (): boolean =>
  !!document.querySelector('#glWelcomeV3[open], #glIntroSplash:not([hidden])') ||
  !!document.querySelector('#gl19Dialog:not([hidden])');

export function startLumenBalance(): void {
  const el = document.createElement('button');
  el.id = 'glLumen';
  el.type = 'button';
  el.innerHTML = DROP + '<span></span>';
  el.onclick = () => gl27Store();
  document.body.append(el);
  const span = el.querySelector('span')!;
  let last = -1;
  const update = () => {
    let n = 0;
    try {
      n = Math.max(0, Math.floor(gl27E().balance || 0));
    } catch {
      return;
    }
    const a = blocked() ? null : anchor();
    el.hidden = !a;
    if (!a) return;
    el.style.top = a.top + 'px';
    el.style.height = a.height + 'px';
    el.style.right = a.right + 'px';
    if (n !== last) {
      last = n;
      span.textContent = gl12Num(n);
      el.setAttribute('aria-label', gl12Num(n) + ' lumen');
    }
  };
  update();
  setInterval(update, 250);
  window.addEventListener('resize', update);
}
