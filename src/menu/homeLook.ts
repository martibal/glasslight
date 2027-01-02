// The home screen in the locked LumiLit design (approved 2.1.2027, docs/design/menus.md, section 4).
//
// The legacy home (#home35 .a4-screen) builds its DOM once and fills the texts and images itself,
// so this module builds nothing new beyond the wordmark and one row. It rearranges what is there
// and leaves every button with its own handler:
//   - the LumiLit wordmark (public/splash/wordmark.js) replaces the text logo, left, the lumen right
//   - Profil moves from the top corner into the bottom navigation
//   - the board, its name and the thin progress line are one touch area that continues the journey
//   - "Fortsett reisen" is a text action with the arrow at the far right
//   - Dagens brett is one row: name and streak, then size and reward, all of it one touch area
// The board itself is drawn by the game's own renderer (069-gl-E-module.js, optimize step 38),
// which turns it slowly once when the screen opens and then stops drawing.
import './homeLook.css';

declare const GL34: { language?: string } | undefined;
declare const sky36: { state(): { theme: number } } | undefined;

/** The bright skies (Morgenlys, Ravskumring, Lavendelhav, Rosengry, Ravslør, Ishalo, Opalhorisont,
 * Gyllen morgendis): the text gets a deeper shade on these. */
export const LIGHT_SKIES: ReadonlySet<number> = new Set([2, 3, 7, 8, 10, 11, 14, 17]);

interface Wordmark {
  build(host: Element): HTMLElement;
  light(mark: HTMLElement, delay?: number): void;
  place(mark: HTMLElement): boolean;
}
declare global {
  interface Window {
    GLWordmark?: Wordmark;
  }
}

const en = (): boolean => {
  try {
    return GL34?.language === 'en';
  } catch {
    return false;
  }
};

const ARROW =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const PROFILE =
  '<svg class="a4-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.4"/><path d="M5.2 19.5c.9-3.4 3.6-5.2 6.8-5.2s5.9 1.8 6.8 5.2"/></svg>';

/** The legacy texts use a middle dot between parts; the design uses a comma. */
export function commaJoin(text: string): string {
  return text.replace(/\s*·\s*/g, ', ');
}

/** "Kapittel 7, Brett 5" → "Kapittel 7, brett 5": only the first word keeps its capital. */
export function sentenceCase(text: string): string {
  const parts = commaJoin(text).split(', ');
  return parts.map((p, i) => (i === 0 ? p : p.charAt(0).toLowerCase() + p.slice(1))).join(', ');
}

function press(el: Element, target: () => HTMLElement | null): void {
  el.addEventListener('click', (e) => {
    const t = target();
    if (!t || t.contains(e.target as Node)) return;
    t.click();
  });
}

function keepText(el: HTMLElement | null, fix: (s: string) => string): void {
  if (!el) return;
  const run = (): void => {
    const s = el.textContent || '';
    const f = fix(s);
    if (f !== s) el.textContent = f;
  };
  run();
  new MutationObserver(run).observe(el, { childList: true, characterData: true, subtree: true });
}

function build(screen: HTMLElement): void {
  if (screen.classList.contains('llHome')) return;
  screen.classList.add('llHome');
  const $ = <T extends HTMLElement>(s: string): T | null => screen.querySelector<T>(s);

  // header: wordmark left, lumen right
  const logo = $('.a4-logo');
  const wm = window.GLWordmark;
  if (logo && wm) {
    const mark = wm.build(logo);
    // lit the first time the home screen is seen (it may still be hidden behind the start screen)
    let lit = false;
    const seen = (): boolean => {
      const r = mark.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && !document.querySelector('#glIntroSplash:not([hidden]), #glWelcomeV3[open]');
    };
    const wait = (): void => {
      if (lit) return;
      if (seen()) {
        lit = true;
        wm.light(mark, 250);
        // the header settles its size after the fonts; the dots follow it
        if ('ResizeObserver' in window) new ResizeObserver(() => wm.place(mark)).observe(mark);
      } else setTimeout(wait, 200);
    };
    wait();
    // placed again each time the home screen comes back into view, so the dots sit right
    new MutationObserver(() => {
      const home = document.getElementById('home35');
      if (home && !home.hidden) requestAnimationFrame(() => wm.place(mark));
    }).observe(document.getElementById('home35') || screen, { attributes: true, attributeFilter: ['hidden'] });
  }

  // Profil joins the bottom navigation
  const profile = $('#a4Profile');
  const nav = $('.a4-nav');
  if (profile && nav) {
    profile.classList.add('llNavProfile');
    profile.innerHTML = PROFILE + '<span>' + (en() ? 'Profile' : 'Profil') + '</span>';
    nav.append(profile);
  }

  // the continue area: the board, its name, the line and the action
  const main = $('.a4-main');
  const hero = $('#hero35');
  const meta = $('.a4-hero-meta');
  const journey = $('.a4-journey');
  const cont = $<HTMLElement>('#continue35');
  if (main && hero && meta && cont) {
    const area = document.createElement('div');
    area.className = 'llContinue';
    hero.before(area);
    area.append(hero, meta);
    if (journey) area.append(journey);
    area.append(cont);
    if (!cont.querySelector('.llArrow')) cont.insertAdjacentHTML('beforeend', '<span class="llArrow">' + ARROW + '</span>');
    press(area, () => cont);
  }
  keepText($('#a4Level'), sentenceCase);

  // rows other modules add and rebuild under Dagens brett: the whole row plays
  main?.addEventListener('click', (e) => {
    const row = (e.target as Element).closest('.glCP25DailyTwo');
    const b = row?.querySelector<HTMLElement>(':scope > button');
    if (b && !b.contains(e.target as Node)) b.click();
  });

  // a deeper shade under the text on bright skies
  const shade = (): void => {
    let theme = -1;
    try {
      theme = sky36?.state().theme ?? -1;
    } catch {
      /* not ready */
    }
    const v = LIGHT_SKIES.has(theme) ? '1' : '';
    if ((screen.dataset.llLight || '') !== v) screen.dataset.llLight = v;
  };
  shade();
  setInterval(shade, 1000);

  // Dagens brett: one row, one touch area
  const daily = $('.a4-daily');
  const play = $<HTMLElement>('#a4DailyPlay');
  if (daily && play) {
    daily.classList.add('llTouch');
    press(daily, () => play);
  }
}

export function startHomeLook(): void {
  const tryBuild = (): boolean => {
    const screen = document.querySelector<HTMLElement>('#home35 .a4-screen');
    if (!screen) return false;
    build(screen);
    return true;
  };
  if (tryBuild()) return;
  const o = new MutationObserver(() => {
    if (tryBuild()) o.disconnect();
  });
  o.observe(document.body, { childList: true, subtree: true });
}
