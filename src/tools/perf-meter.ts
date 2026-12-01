// Developer-only frame meter for the performance protocol (docs/performance-protocol.md).
// Loaded only in dev builds with ?perf. Measures on the device it runs on; sends nothing anywhere.

export interface PerfSummary {frames: number; seconds: number; fps: number; avgMs: number; p95Ms: number; p99Ms: number; worstMs: number; longFrames: number}

/** Pure summary of frame durations in milliseconds. A "long frame" is slower than 33.4 ms (below 30 fps). */
export function summarizeFrames(durations: readonly number[]): PerfSummary {
  const n = durations.length;
  if (!n) return {frames: 0, seconds: 0, fps: 0, avgMs: 0, p95Ms: 0, p99Ms: 0, worstMs: 0, longFrames: 0};
  const total = durations.reduce((a, b) => a + b, 0);
  const sorted = [...durations].sort((a, b) => a - b);
  const pct = (p: number) => sorted[Math.min(n - 1, Math.floor(p * n))];
  const r = (v: number) => Math.round(v * 100) / 100;
  return {frames: n, seconds: r(total / 1000), fps: r(n / (total / 1000)), avgMs: r(total / n), p95Ms: r(pct(0.95)), p99Ms: r(pct(0.99)), worstMs: r(sorted[n - 1]), longFrames: durations.filter(d => d > 33.4).length};
}

export function startPerfMeter(win: Window = window) {
  const frames: number[] = [];
  let last = 0, running = true;
  const el = win.document.createElement('pre');
  el.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:99;margin:0;padding:4px 6px;font:10px monospace;color:#9f9;background:#000a;pointer-events:none';
  win.document.body.appendChild(el);
  const tick = (t: number) => {
    if (!running) return;
    if (last && !win.document.hidden) frames.push(Math.min(t - last, 1000)); // ignore time spent in the background
    last = win.document.hidden ? 0 : t;
    if (frames.length % 30 === 0 && frames.length) { const s = summarizeFrames(frames.slice(-300)); el.textContent = `${s.fps} fps  avg ${s.avgMs}  p95 ${s.p95Ms}  worst ${s.worstMs} ms`; }
    win.requestAnimationFrame(tick);
  };
  win.requestAnimationFrame(tick);
  const api = {reset: () => { frames.length = 0; }, summary: () => summarizeFrames(frames), stop: () => { running = false; el.remove(); }};
  (win as unknown as {__perf: typeof api}).__perf = api;
  return api;
}
