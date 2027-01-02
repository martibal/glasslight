import { describe, expect, it } from 'vitest';
import { damp, heightAt, localDecay, LOCAL_RANGE, LOCAL_CUTOFF, readTune, SHAPE, surfaceDist, waveAt } from '../src/game/glassWave';

describe('glass wave', () => {
  it('follows the approved damping table', () => {
    expect([0, 0.25, 0.5, 0.75, 1].map(damp)).toEqual([1, 0.85, 0.6, 0.3, 0]);
  });
  it('lasts 410 ms and never propagates to the far side', () => {
    expect(SHAPE.dur).toBe(410);
    expect(waveAt(410, 15)).toBeNull();
    expect(waveAt(409, 15)!.R).toBeCloseTo(LOCAL_RANGE);
    expect(localDecay(1)).toBeGreaterThan(.6);
    expect(localDecay(LOCAL_CUTOFF)).toBe(0);
    expect(localDecay(5)).toBe(0);
  });
  it('keeps only the offered strengths and lengths', () => {
    expect(readTune(null)).toEqual({ strength: 0.9, dur: 410 });
    expect(readTune('{"strength":2,"dur":300}')).toEqual({ strength: 0.9, dur: 300 });
  });
  it('carries the height on the moving crest, not at the touch', () => {
    const W = waveAt(65, 5)!;
    const [crest] = heightAt(W.R, W);
    const [centre] = heightAt(0, W);
    expect(crest).toBeGreaterThan(0.4);
    expect(crest).toBeGreaterThan(2 * Math.abs(centre));
  });
  it('measures over the surface across a cube edge', () => {
    // touch on the front face (z = 1), point on the right face (x = 1), 0.5 from the edge
    const d = surfaceDist([1, 0, 0.5], [1, 0, 0], [0, 0, 1], [0, 0, 1]);
    expect(d).toBeCloseTo(1.5);
    expect(surfaceDist([0.5, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1])).toBeCloseTo(0.5);
  });
});
