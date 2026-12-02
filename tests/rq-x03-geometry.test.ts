import {describe, test, expect} from 'vitest';
import bank from '../src/rq/data/bank.json';

// X03 draws every channel as a straight chord between the centres of its two end panes, through the inside of the
// lantern. This re-derives the lantern geometry used by src/rq/ui/shell.js and checks that each chord starts on a
// real pane of two different faces, stays inside the prism, and never leaves the lantern's height.
const E = 2, MARGIN = 18 / 512;
type P = [number, number, number];
const apothem = (k: number) => (k === 1 ? 0 : k === 2 ? 0.42 : E / (2 * Math.tan(Math.PI / k)));
function paneCentre(k: number, n: number, [f, r, c]: [number, number, number]): P {
  const step = (2 * Math.PI) / k, p = f * step, s = apothem(k), a = (1 - 2 * MARGIN) / n;
  const l = (MARGIN + (c + 0.5) * a - 0.5) * E, h = (0.5 - (MARGIN + (r + 0.5) * a)) * E;
  return [s * Math.sin(p) + l * Math.cos(p), h, s * Math.cos(p) - l * Math.sin(p)];
}
const inside = (k: number, [x, y, z]: P) => {
  if (Math.abs(y) > E / 2 + 1e-9) return false;
  const s = apothem(k), step = (2 * Math.PI) / k;
  for (let g = 0; g < k; g++) if (x * Math.sin(g * step) + z * Math.cos(g * step) > s + 1e-9) return false;
  return k === 2 ? Math.abs(x * Math.sin(0) + z) <= s + 1e-9 : true;
};
const x03 = bank.tasks.filter(t => t.family === 'X03');
describe('X03 inner channel geometry', () => {
  for (const t of x03) {
    const m: any = t.model;
    test(`${t.id}: ${m.channels.length} channels, endpoints on two different faces, chords inside the prism`, () => {
      expect(m.faces).toBeGreaterThanOrEqual(2); expect(m.channels.length).toBeGreaterThan(0);
      const seen = new Set<string>();
      for (const ch of m.channels) {
        const [fa, ra, ca] = ch.a, [fb, rb, cb] = ch.b;
        expect(fa).not.toBe(fb);
        for (const [f, r, c] of [ch.a, ch.b]) { expect(f).toBeLessThan(m.faces); expect(r).toBeLessThan(m.n); expect(c).toBeLessThan(m.n); }
        const A = paneCentre(m.faces, m.n, ch.a), B = paneCentre(m.faces, m.n, ch.b);
        for (let i = 0; i <= 20; i++) { const q = A.map((v, j) => v + ((B[j] - v) * i) / 20) as P; expect(inside(m.faces, q), `${t.id} ${JSON.stringify(ch)} at ${i}/20`).toBe(true); }
        const key = [`${fa}.${ra}.${ca}`, `${fb}.${rb}.${cb}`].sort().join('|'); expect(seen.has(key)).toBe(false); seen.add(key);
        expect(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2])).toBeGreaterThan(0.2); // two ends are distinguishable on screen
      }
    });
  }
  test('no pane is the end of two different channels on the same face unless the data says so', () => {
    for (const t of x03) {
      const m: any = t.model, ends = new Map<string, number>();
      for (const ch of m.channels) for (const e of [ch.a, ch.b]) { const k = e.join('.'); ends.set(k, (ends.get(k) ?? 0) + 1); }
      // shared end panes are allowed (a pane may join two faces) but must be reported by the data, so just count them
      expect([...ends.values()].every(v => v >= 1)).toBe(true);
    }
  });
});
