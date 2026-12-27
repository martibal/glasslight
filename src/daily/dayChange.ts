// Dagens follows the calendar while the app is open (kravspesifikasjon T1.3, T1.4, B1).
//
// The legacy game sets the day once, at start. Now the day is checked again when the app comes
// back from the background and at local midnight. The day only moves forward (optimize.mjs
// step 22), and a board the player is solving keeps the date it was started on, so nothing is
// interrupted: only the home and Daily screens are drawn again for the new day.
//
// On the Daily screen, an unfinished official attempt from yesterday gets a link to finish it.

declare const screen35: string | undefined;
declare function gl27E(): { lastDay: string };
declare const G13: { dayState(e: unknown, today: string): string };
declare function write35(): boolean;
declare function openHome35(): void;
declare function gl12Daily(): void;
declare function gl27Enter(k: string, mode: string, day: string | null): void;
declare const GL34: { language?: string; date?: (d: string) => string } | undefined;

/** The phone's local date as YYYY-MM-DD, as the game stores it. */
export function localDay(now = new Date()): string {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}

/** Milliseconds until one second past the next local midnight. */
export function untilMidnight(now = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return Math.max(1000, next.getTime() - now.getTime());
}

const safe = <T>(f: () => T, fallback: T): T => {
  try {
    return f();
  } catch {
    return fallback;
  }
};

/** Moves the game to today if the calendar has moved on. Returns whether the day changed. */
export function refreshDay(today = localDay()): boolean {
  const e = safe(() => gl27E(), null);
  if (!e) return false;
  const before = e.lastDay;
  G13.dayState(e, today);
  if (e.lastDay === before) return false;
  safe(() => write35(), false);
  const scr = safe(() => screen35, undefined);
  if (scr === 'home') safe(() => openHome35(), undefined);
  else if (document.querySelector('#browseContent35[data-glui-route="daily"]')) safe(() => gl12Daily(), undefined);
  return true;
}

const en = () => safe(() => GL34?.language === 'en', false);

function resumeLink(): void {
  const root = document.querySelector<HTMLElement>('#browseContent35[data-glui-route="daily"]');
  if (!root || root.querySelector('.glDc-resume')) return;
  const e = safe(() => gl27E(), null);
  if (!e) return;
  const y = safe(() => {
    const d = new Date(e.lastDay + 'T12:00:00');
    d.setDate(d.getDate() - 1);
    return localDay(d);
  }, '');
  const key = safe(() => (window as unknown as { glDailyResumable?: (d: string) => string | null }).glDailyResumable?.(y) ?? null, null);
  if (!key) return;
  const row = document.createElement('p');
  row.className = 'glDc-resume';
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'gl-link';
  b.textContent = en() ? 'Finish yesterday’s board' : 'Fullfør gårsdagens brett';
  b.onclick = () => gl27Enter(key, 'daily', y);
  row.append(b);
  const anchor = root.querySelector('.glUIBStreak') ?? root.firstElementChild;
  if (anchor?.parentElement) anchor.after(row);
  else root.prepend(row);
}

interface ClockState {
  phone: string;
  game: string;
  blocked: boolean;
}

/** On the Daily screen: the game's date is after the phone's (a clock that was set ahead). */
function clockNote(): void {
  const root = document.querySelector<HTMLElement>('#browseContent35[data-glui-route="daily"]');
  if (!root || root.querySelector('.glDc-clock')) return;
  const st = safe(() => (window as unknown as { glClockBackState?: (d: string) => ClockState | null }).glClockBackState?.(localDay()) ?? null, null);
  if (!st) return;
  const date = (d: string) => safe(() => GL34?.date?.(d) ?? d, d);
  const box = document.createElement('div');
  box.className = 'glDc-clock';
  const p = document.createElement('p');
  p.textContent = en()
    ? 'The phone’s date (' + date(st.phone) + ') is earlier than the game’s (' + date(st.game) + '). That happens when the clock was set ahead.'
    : 'Telefonens dato (' + date(st.phone) + ') er tidligere enn spillets dato (' + date(st.game) + '). Det skjer når klokka har vært stilt fram.';
  box.append(p);
  if (st.blocked) {
    const q = document.createElement('p');
    q.textContent = en()
      ? 'You bought archive days after the phone’s date, so the game keeps its date. The daily board continues when that date is reached.'
      : 'Du har kjøpt arkivdager etter telefonens dato, så spillet beholder sin dato. Dagens fortsetter når datoen er nådd.';
    box.append(q);
  } else {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gl-link';
    b.textContent = en() ? 'Use the phone’s date' : 'Bruk telefonens dato';
    b.onclick = () => {
      const ok = safe(() => (window as unknown as { glClockBack?: (d: string) => boolean }).glClockBack?.(localDay()) ?? false, false);
      if (ok) safe(() => gl12Daily(), undefined);
    };
    box.append(b);
  }
  root.prepend(box);
}

export function startDayChange(): void {
  // the start of the app already set the day (read35)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshDay();
  });
  let timer: number | undefined;
  const midnight = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = window.setTimeout(() => {
      refreshDay();
      midnight();
    }, untilMidnight());
  };
  midnight();
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      resumeLink();
      clockNote();
    });
  }).observe(document.body, { childList: true, subtree: true });
  (window as unknown as { glDayChange?: unknown }).glDayChange = { refreshDay, localDay };
}
