// Pure helpers for the measurement view (src/diag/diagnostics.ts). Kept apart so they can be
// tested without a browser.

export function percentile(values: number[], p: number): number | null {
  const a = values.filter(Number.isFinite).sort((x, y) => x - y);
  if (!a.length) return null;
  // nearest rank: p95 of 20 values is the 19th
  const rank = Math.min(a.length, Math.max(1, Math.ceil((p / 100) * a.length)));
  return a[rank - 1];
}

/** One drawn frame: when it ran, how long the game's own work took, and whether the frame
 * governor was resting on purpose (src/game/frameGovernor.ts). */
export interface Frame {
  at: number;
  work: number;
  paced: boolean;
}

export interface Segment {
  label: string;
  start: number;
  end: number;
  frames: Frame[];
  longTasks: number[];
  readyMs: number | null;
}

export interface SegmentSummary {
  label: string;
  seconds: number;
  frames: number;
  /** drawn frames per second while the player was using the screen */
  fps: number | null;
  /** time between drawn frames while the player was using the screen, ms */
  intervalMedian: number | null;
  intervalP95: number | null;
  /** the game's own work per frame, ms */
  workMedian: number | null;
  workP95: number | null;
  longTasks: number;
  longestTask: number | null;
  readyMs: number | null;
}

const round = (n: number | null, d = 1) => (n === null ? null : Math.round(n * 10 ** d) / 10 ** d);

export function summarize(s: Segment): SegmentSummary {
  const gaps: number[] = [];
  for (let i = 1; i < s.frames.length; i++) {
    // a gap the governor made on purpose is rest, not a slow frame
    if (s.frames[i].paced || s.frames[i - 1].paced) continue;
    gaps.push(s.frames[i].at - s.frames[i - 1].at);
  }
  const active = gaps.reduce((a, b) => a + b, 0);
  const seconds = Math.max(0, (s.end - s.start) / 1000);
  return {
    label: s.label,
    seconds: round(seconds, 1) as number,
    frames: s.frames.length,
    fps: active > 0 ? round((gaps.length * 1000) / active, 0) : null,
    intervalMedian: round(percentile(gaps, 50)),
    intervalP95: round(percentile(gaps, 95)),
    workMedian: round(percentile(s.frames.map((f) => f.work), 50), 2),
    workP95: round(percentile(s.frames.map((f) => f.work), 95), 2),
    longTasks: s.longTasks.length,
    longestTask: s.longTasks.length ? round(Math.max(...s.longTasks), 0) : null,
    readyMs: s.readyMs === null ? null : Math.round(s.readyMs),
  };
}

const ms = (n: number | null) => (n === null ? '–' : n + ' ms');

/** Plain text a tester can paste anywhere. */
export function reportText(head: Record<string, string | number | null>, startMs: number | null, rows: SegmentSummary[], en: boolean): string {
  const lines: string[] = [en ? 'Glasslight measurement' : 'Glasslight måling'];
  for (const [k, v] of Object.entries(head)) lines.push(k + ': ' + (v ?? '–'));
  lines.push((en ? 'Start to menu' : 'Start til meny') + ': ' + ms(startMs));
  for (const r of rows) {
    lines.push('');
    lines.push(r.label + ' (' + r.seconds + ' s, ' + r.frames + (en ? ' frames)' : ' bilder)'));
    if (r.readyMs !== null) lines.push((en ? 'Ready after tap' : 'Klar etter trykk') + ': ' + ms(r.readyMs));
    lines.push('FPS: ' + (r.fps ?? '–'));
    lines.push((en ? 'Frame time median / p95' : 'Bildetid median / p95') + ': ' + ms(r.intervalMedian) + ' / ' + ms(r.intervalP95));
    lines.push((en ? 'Work per frame median / p95' : 'Arbeid per bilde median / p95') + ': ' + ms(r.workMedian) + ' / ' + ms(r.workP95));
    lines.push((en ? 'Long tasks' : 'Lange oppgaver') + ': ' + r.longTasks + (r.longestTask !== null ? (en ? ', longest ' : ', lengste ') + ms(r.longestTask) : ''));
  }
  return lines.join('\n');
}
