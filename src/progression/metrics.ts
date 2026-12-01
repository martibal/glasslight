// Local play metrics: the retention funnel and per-board difficulty signals.
// Stored on the device only (no network). Small aggregates, not a raw event log, so it
// stays tiny however long someone plays. Exportable as JSON for a soft launch later.

export const METRICS_KEY = 'glasslys-metrics-v1';
export interface BoardStat {starts: number; completes: number; seconds: number; hints: number; conflicts: number}
/** Engagement signals per board, kept apart from BoardStat so older data stays valid.
 *  firstActionSum/firstActionCount: active seconds from opening the board to the first tap or mark.
 *  abandons: left the board without solving it. interruptions: app went to the background mid-board. */
export interface EngageStat {firstActionSum: number; firstActionCount: number; abandons: number; interruptions: number}
export interface Metrics {firstDay: string | null; days: string[]; sessions: number; boards: Record<string, BoardStat>; milestones: Record<string, string>; engage: Record<string, EngageStat>}

/** Funnel steps in the order a player meets them. */
export const FUNNEL: {id: string; label: string}[] = [
  {id: 'first_board', label: 'Lit the first board'},
  {id: 'board_5', label: 'Reached board 5'},
  {id: 'first_lantern', label: 'Lit the first lantern with sides (board 13)'},
  {id: 'first_restore', label: 'Restored a building'},
  {id: 'board_25', label: 'Reached board 25'},
  {id: 'first_master', label: 'Lit a master lantern'},
  {id: 'returned_d1', label: 'Came back the next day'},
  {id: 'streak_3', label: '3-night streak'},
  {id: 'first_event', label: 'Lit an event lantern'},
  {id: 'chapter_1', label: 'Finished chapter 1'},
  {id: 'streak_7', label: '7-night streak'},
  {id: 'returned_d7', label: 'Still playing a week later'},
  {id: 'returned_d30', label: 'Still playing a month later'},
];

type Store = {getItem(k: string): string | null; setItem(k: string, v: string): void};
const blank = (): Metrics => ({firstDay: null, days: [], sessions: 0, boards: {}, milestones: {}, engage: {}});

export function loadMetrics(store: Store): Metrics {
  try {
    const raw = JSON.parse(store.getItem(METRICS_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return blank();
    const m = blank();
    m.firstDay = typeof raw.firstDay === 'string' ? raw.firstDay : null;
    m.days = Array.isArray(raw.days) ? raw.days.filter((d: unknown) => typeof d === 'string').slice(-400) : [];
    m.sessions = Number.isFinite(raw.sessions) ? raw.sessions : 0;
    if (raw.boards && typeof raw.boards === 'object') for (const [id, b] of Object.entries(raw.boards as Record<string, Partial<BoardStat>>)) {
      const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
      m.boards[id] = {starts: n(b.starts), completes: n(b.completes), seconds: n(b.seconds), hints: n(b.hints), conflicts: n(b.conflicts)};
    }
    if (raw.engage && typeof raw.engage === 'object') for (const [id, b] of Object.entries(raw.engage as Record<string, Partial<EngageStat>>)) {
      const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
      m.engage[id] = {firstActionSum: n(b.firstActionSum), firstActionCount: n(b.firstActionCount), abandons: n(b.abandons), interruptions: n(b.interruptions)};
    }
    if (raw.milestones && typeof raw.milestones === 'object') for (const [k, v] of Object.entries(raw.milestones)) if (typeof v === 'string') m.milestones[k] = v;
    return m;
  } catch { return blank(); }
}
export function saveMetrics(store: Store, m: Metrics) { try { store.setItem(METRICS_KEY, JSON.stringify(m)); } catch { /* storage full or blocked */ } }

const dayGap = (a: string, b: string) => Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000);

export function milestone(m: Metrics, id: string, today: string) { if (!m.milestones[id]) m.milestones[id] = today; }

/** A new session (app opened). Also derives the return milestones. */
export function startSession(m: Metrics, today: string) {
  m.sessions++;
  if (!m.firstDay) m.firstDay = today;
  if (!m.days.includes(today)) m.days.push(today);
  const gap = dayGap(m.firstDay, today);
  if (gap === 1) milestone(m, 'returned_d1', today);
  if (gap >= 7) milestone(m, 'returned_d7', today);
  if (gap >= 30) milestone(m, 'returned_d30', today);
}
const stat = (m: Metrics, id: string) => (m.boards[id] ||= {starts: 0, completes: 0, seconds: 0, hints: 0, conflicts: 0});
export function boardStart(m: Metrics, id: string) { stat(m, id).starts++; }
export function boardComplete(m: Metrics, id: string, seconds: number, hints: number, conflicts: number) {
  const s = stat(m, id);
  s.completes++; s.seconds += Math.min(3600, Math.max(0, seconds)); s.hints += hints; s.conflicts += conflicts;
}

const eng = (m: Metrics, id: string) => (m.engage[id] ||= {firstActionSum: 0, firstActionCount: 0, abandons: 0, interruptions: 0});
export function boardFirstAction(m: Metrics, id: string, activeSeconds: number) { const e = eng(m, id); e.firstActionSum += Math.min(600, Math.max(0, activeSeconds)); e.firstActionCount++; }
export function boardAbandon(m: Metrics, id: string) { eng(m, id).abandons++; }
export function boardInterrupt(m: Metrics, id: string) { eng(m, id).interruptions++; }

/** Time on a board that excludes the time the app spent in the background. Pure: callers pass the clock. */
export class ActiveClock {
  private acc = 0; private since: number | null = null;
  start(now: number) { this.acc = 0; this.since = now; }
  pause(now: number) { if (this.since !== null) { this.acc += Math.max(0, now - this.since); this.since = null; } }
  resume(now: number) { if (this.since === null) this.since = now; }
  /** Active seconds so far (inputs in milliseconds). */
  seconds(now: number) { return (this.acc + (this.since === null ? 0 : Math.max(0, now - this.since))) / 1000; }
}

/** Boards that are started but rarely finished, or that eat hints: candidates for tuning. */
export function hardest(m: Metrics, levels: {id: string; name: string}[], limit = 8) {
  return levels.map((l, i) => {
    const s = m.boards[l.id];
    if (!s || !s.starts) return null;
    const rate = s.completes / s.starts, avg = s.completes ? s.seconds / s.completes : 0, hints = s.completes ? s.hints / s.completes : 0;
    return {index: i + 1, name: l.name, starts: s.starts, rate, avg, hints, score: (1 - rate) * 2 + hints + avg / 300};
  }).filter((x): x is NonNullable<typeof x> => !!x && x.starts > 0).sort((a, b) => b.score - a.score).slice(0, limit);
}

export function exportMetrics(m: Metrics) { return JSON.stringify({version: 2, exported: new Date().toISOString(), ...m}); }
