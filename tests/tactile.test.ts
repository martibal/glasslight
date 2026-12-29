import { describe, expect, it } from 'vitest';
import { PROFILES, strongest, waveform } from '../src/game/tactile';

const total = (k: keyof typeof PROFILES) => PROFILES[k].timings.reduce((a, b) => a + b, 0);

describe('tactile profiles', () => {
  it('have the approved lengths', () => {
    expect([total('on'), total('off'), total('invalid'), total('side'), total('board')]).toEqual([12, 8, 70, 115, 220]);
  });
  it('give every pulse a strength and keep the pauses silent', () => {
    const w = waveform(PROFILES.board);
    expect(w.timings).toEqual([15, 30, 20, 30, 30, 40, 55]);
    expect(w.amps).toEqual([89, 0, 140, 0, 204, 0, 255]);
    for (const k of Object.keys(PROFILES) as (keyof typeof PROFILES)[])
      expect(PROFILES[k].amps.length).toBe(Math.ceil(PROFILES[k].timings.length / 2));
  });
  it('play only the strongest of one action', () => {
    expect(strongest(['on', 'side', 'board'])).toBe('board');
    expect(strongest(['on', 'side'])).toBe('side');
    expect(strongest(['invalid'])).toBe('invalid');
    expect(strongest([])).toBeNull();
  });
});
