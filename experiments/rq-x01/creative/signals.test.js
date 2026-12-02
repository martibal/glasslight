// Tests for the RQ-X01 creative signal layer. Run: npx vitest run experiments/rq-x01/creative
import {describe, it, expect} from 'vitest';
import * as S from './signals.js';
import {createCues, LEVEL} from './sfx.js';

// Minimal recording 2D context: records calls, accepts any property.
function mockCtx() {
  const calls = [];
  const grad = {addColorStop() {}};
  return new Proxy({calls}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad;
      return (...a) => { calls.push([k, a]); };
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}

describe('layout', () => {
  it('matches 0.6.0 face geometry (512, margin 18)', () => {
    const q = S.cellRect(5, 0, 0);
    expect(q.x).toBe(18); expect(q.s).toBeCloseTo((512 - 36) / 5);
    const z = S.cellRect(5, 4, 4); expect(z.x + z.s).toBeCloseTo(512 - 18);
  });
});

describe('every drawing function runs and draws', () => {
  const n = 5;
  const cases = {
    drawFocus: c => S.drawFocus(c, n, [[0, 0]]),
    drawTarget: c => S.drawTarget(c, n, 1, 1, 0.3),
    drawConflict: c => S.drawConflict(c, n, [[0, 0], [1, 1]]),
    drawSatisfied: c => S.drawSatisfied(c, n, [[0, 0], [0, 1]]),
    drawContinuation: c => S.drawContinuation(c, n, 2, 'left'),
    drawLight: c => S.drawLight(c, n, 2, 2, true),
    drawExcluded: c => S.drawExcluded(c, n, 2, 2),
    drawBeam: c => S.drawBeam(c, n, [[1, 0], [1, 1], [1, 2]], 0.5),
    drawBar: c => S.drawBar(c, n, 0, 0, 2, true),
    drawDark: c => S.drawDark(c, n, 3, 3),
    drawThroughGhost: c => S.drawThroughGhost(c, n, 1, 1),
    drawEclipse: c => S.drawEclipse(c, n, 1, 1),
    drawSightline: c => S.drawSightline(c, n, 1, 1),
    drawChannel: c => S.drawChannel(c, n, 1, 1, 'NE', true),
    drawNode: c => S.drawNode(c, n, 1, 1, 'sink', true),
    drawRotateHint: c => S.drawRotateHint(c, n, 1, 1),
    drawCut: c => S.drawCut(c, n, {r: 1, c: 1, side: 'E'}, 'invalid'),
    drawSizeClue: c => S.drawSizeClue(c, n, 1, 1, 4, true),
    drawRingBand: c => S.drawRingBand(c, n, 1, 2, 3, 2),
    drawAlignTick: c => S.drawAlignTick(c, n, 1, 1, 'E', false),
    drawProjection: c => S.drawProjection(c, n, 'row', 1, [1, 2], false),
    drawProjectionStrip: c => S.drawProjectionStrip(c, n, [[1], [2, 1]], [true, false]),
    drawVoxel: c => S.drawVoxel(c, n, 1, 1, 'filled'),
    drawLayerPips: c => S.drawLayerPips(c, 3, 1),
  };
  for (const [name, fn] of Object.entries(cases)) {
    it(name, () => { const c = mockCtx(); fn(c); expect(c.calls.length).toBeGreaterThan(0); });
  }
  it('reduced motion (t = 0) still draws the target and beam completely', () => {
    const a = mockCtx(); S.drawTarget(a, n, 1, 1, 0); expect(a.calls.some(([k]) => k === 'arc')).toBe(true);
    const b = mockCtx(); S.drawBeam(b, n, [[0, 0], [0, 1]], 0); expect(b.calls.filter(([k]) => k === 'stroke').length).toBeGreaterThanOrEqual(2);
  });
});

describe('vocabulary: no state is carried by colour alone', () => {
  it('every state has a colour token that exists and a non-empty form', () => {
    for (const v of S.VOCABULARY) { expect(S.TOKENS[v.color] || v.color === 'shade').toBeTruthy(); expect(v.form.length).toBeGreaterThan(3); }
  });
  it('states that share a family never share the same form', () => {
    const fams = ['X00', 'X01', 'X02', 'X03', 'X04', 'X05', 'X06'];
    for (const f of fams) {
      const forms = S.VOCABULARY.filter(v => v.families === 'all' || v.families.includes(f)).map(v => v.form);
      expect(new Set(forms).size).toBe(forms.length);
    }
  });
});

describe('sound cues', () => {
  it('exposes the same cue names for all families and never exceeds the loudest existing cue (0.06)', () => {
    const played = []; const cues = createCues({ye: (f, d, v) => played.push(v)});
    for (const k of Object.keys(LEVEL)) { expect(typeof cues[k]).toBe('function'); cues[k](); }
    expect(Math.max(...played)).toBeLessThanOrEqual(0.06);
  });
  it('higher levels use more voices, not more volume', () => {
    const voices = k => { let n = 0; createCues({ye: () => n++})[k](); return n; };
    expect(voices('partial')).toBeGreaterThan(voices('place'));
    expect(voices('group')).toBeGreaterThan(voices('partial'));
    expect(voices('face')).toBeGreaterThan(voices('group'));
    expect(voices('solved')).toBeGreaterThan(voices('face'));
  });
});
