import { describe, expect, it } from 'vitest';
import { percentile, reportText, summarize, type Segment } from '../src/diag/stats';

describe('measurement statistics', () => {
  it('uses nearest rank for percentiles', () => {
    const a = Array.from({ length: 20 }, (_, i) => i + 1);
    expect(percentile(a, 50)).toBe(10);
    expect(percentile(a, 95)).toBe(19);
    expect(percentile([], 95)).toBeNull();
    expect(percentile([NaN, 4], 50)).toBe(4);
  });

  it('counts frames the governor spaced out as rest, not as slow frames', () => {
    const frames = [];
    let at = 0;
    for (let i = 0; i < 60; i++) frames.push({ at: (at += 16.7), work: 2, paced: false });
    // two seconds of rest at 4 frames a second
    for (let i = 0; i < 8; i++) frames.push({ at: (at += 250), work: 1, paced: true });
    const s: Segment = { label: 'Brett', start: 0, end: at, frames, longTasks: [80, 120], readyMs: 640.4 };
    const r = summarize(s);
    expect(r.fps).toBe(60);
    expect(r.intervalMedian).toBe(16.7);
    expect(r.intervalP95).toBe(16.7);
    expect(r.workMedian).toBe(2);
    expect(r.longTasks).toBe(2);
    expect(r.longestTask).toBe(120);
    expect(r.readyMs).toBe(640);
    expect(r.frames).toBe(68);
  });

  it('shows a slow phone as slow', () => {
    const frames = Array.from({ length: 40 }, (_, i) => ({ at: i * 40, work: 30, paced: false }));
    const r = summarize({ label: 'x', start: 0, end: 1600, frames, longTasks: [], readyMs: null });
    expect(r.fps).toBe(25);
    expect(r.intervalP95).toBe(40);
    expect(r.readyMs).toBeNull();
  });

  it('writes a plain report in both languages without semicolons', () => {
    const r = summarize({ label: 'Klassisk (k1)', start: 0, end: 2000, frames: [{ at: 0, work: 1, paced: false }, { at: 16, work: 1, paced: false }], longTasks: [], readyMs: 500 });
    const nb = reportText({ Versjon: '0.51.0', Commit: 'abc1234' }, 1800, [r], false);
    expect(nb).toContain('Start til meny: 1800 ms');
    expect(nb).toContain('Klar etter trykk: 500 ms');
    expect(nb).toContain('Bildetid median / p95: 16 ms / 16 ms');
    expect(nb).not.toContain(';');
    const en = reportText({}, null, [r], true);
    expect(en).toContain('Start to menu: –');
    expect(en).toContain('Ready after tap: 500 ms');
  });
});
