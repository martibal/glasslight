// T5.10: measured play time, kept on the phone only. Active time counts while the app is visible
// and the player has touched the screen within the last minute, so a phone left open on a board
// does not add hours. Finished boards and lumen earned, bought and spent are read from the save's
// own ledger when the text is made. Nothing is sent anywhere: the player shares the text from the
// Måling view (T0.2) if they want to.
import { origin } from '../economy/engine';

declare function gl27E(): { tx?: { id: string; kind: string; amount: number; day?: string }[] };

export const STORE = 'Glasslight.PlayTime';
const IDLE_MS = 60_000;

export interface PlayTime {
  /** active milliseconds in total */
  activeMs: number;
  /** active milliseconds per local day, "YYYY-MM-DD" */
  days: Record<string, number>;
  /** sessions: times the app came to the front after being away at least 30 minutes */
  sessions: number;
  firstDay: string | null;
}

const empty = (): PlayTime => ({ activeMs: 0, days: {}, sessions: 0, firstDay: null });

export function readPlayTime(): PlayTime {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) || 'null') as Partial<PlayTime> | null;
    if (!v || typeof v.activeMs !== 'number' || !Number.isFinite(v.activeMs)) return empty();
    return { activeMs: Math.max(0, v.activeMs), days: v.days && typeof v.days === 'object' ? v.days : {}, sessions: Number(v.sessions) || 0, firstDay: typeof v.firstDay === 'string' ? v.firstDay : null };
  } catch {
    return empty();
  }
}

function write(p: PlayTime): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(p));
  } catch {
    /* storage full: the measurement simply stops growing */
  }
}

const today = (d = new Date()): string => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/** Adds an interval of active time; pure, for the tests. */
export function add(p: PlayTime, ms: number, day: string): PlayTime {
  if (!(ms > 0)) return p;
  const days = { ...p.days, [day]: (p.days[day] || 0) + ms };
  return { ...p, activeMs: p.activeMs + ms, days, firstDay: p.firstDay ?? day };
}

/** What the ledger says about the play: boards finished, lumen earned, bought and spent. */
export function ledger(tx: readonly { id: string; kind: string; amount: number }[]): { boards: number; earned: number; bought: number; spent: number } {
  const boards = new Set<string>();
  let earned = 0;
  let bought = 0;
  let spent = 0;
  for (const t of tx) {
    const o = origin(t.kind);
    if (o === 'earned' && t.amount > 0) earned += t.amount;
    if (o === 'purchased' && t.amount > 0) bought += t.amount;
    if (t.amount < 0) spent -= t.amount;
    // a board pays its medal once: board:<id>:<medal> or geometry36:<index>:<medal>; an
    // improvement pays the difference under the next medal, so the board counts once
    if ((t.kind === 'board' || t.kind === 'geometry36') && t.amount > 0) boards.add(t.id.slice(0, t.id.lastIndexOf(':')));
  }
  return { boards: boards.size, earned, bought, spent };
}

const minutes = (ms: number): string => String(Math.round(ms / 60000));

export function playTimeReport(en: boolean, p: PlayTime = readPlayTime()): string {
  let l = { boards: 0, earned: 0, bought: 0, spent: 0 };
  try {
    l = ledger(gl27E().tx || []);
  } catch {
    /* no save yet */
  }
  const days = Object.keys(p.days).length;
  const tt = (no: string, e: string): string => (en ? e : no);
  return [
    tt('Spilletid', 'Play time'),
    tt('Aktive minutter: ', 'Active minutes: ') + minutes(p.activeMs),
    tt('Dager med spill: ', 'Days played: ') + days + (p.firstDay ? tt(', fra ', ', since ') + p.firstDay : ''),
    tt('Økter: ', 'Sessions: ') + p.sessions,
    tt('Løste brett: ', 'Boards solved: ') + l.boards,
    tt('Lumen tjent: ', 'Lumen earned: ') + l.earned + tt(', kjøpt: ', ', bought: ') + l.bought + tt(', brukt: ', ', spent: ') + l.spent,
  ].join('\n');
}

export function startPlayTime(): void {
  let last = performance.now();
  let touched = performance.now();
  let away = 0;
  let pending = 0;
  const tick = (): void => {
    const now = performance.now();
    const dt = now - last;
    last = now;
    if (document.visibilityState !== 'visible') return;
    // only the part of the interval that falls within a minute of the last touch counts
    const live = Math.max(0, Math.min(dt, touched + IDLE_MS - (now - dt)));
    pending += Math.min(live, dt);
    if (pending >= 5000) {
      write(add(readPlayTime(), pending, today()));
      pending = 0;
    }
  };
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => (touched = performance.now()), { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => {
    tick();
    if (document.visibilityState === 'hidden') {
      if (pending) write(add(readPlayTime(), pending, today()));
      pending = 0;
      away = Date.now();
    } else {
      last = performance.now();
      if (!away || Date.now() - away > 30 * 60_000) write({ ...readPlayTime(), sessions: readPlayTime().sessions + 1 });
    }
  });
  write({ ...readPlayTime(), sessions: readPlayTime().sessions + 1 });
  setInterval(tick, 5000);
}
