import { describe, expect, it } from 'vitest';
import { atmInterval, DEFAULT_POWER, readPower, report } from '../src/diag/power';

describe('power profile', () => {
  it('starts at 60 frames, automatic resolution and a 15 a second atmosphere in play', () => {
    expect(readPower(null)).toEqual({ fps: 60, dpr: 0, atm: 15 });
  });
  it('keeps only the offered values', () => {
    expect(readPower('{"fps":90,"dpr":1.5,"atm":5}')).toEqual({ fps: 60, dpr: 1.5, atm: 15 });
    expect(readPower('not json')).toEqual(DEFAULT_POWER);
  });
  it('draws the atmosphere at the set rate in play, never slower than 30 in menus, and still when still', () => {
    expect(atmInterval({ ...DEFAULT_POWER, atm: 15 }, true)).toBeCloseTo(1000 / 15);
    expect(atmInterval({ ...DEFAULT_POWER, atm: 15 }, false)).toBeCloseTo(1000 / 30);
    expect(atmInterval({ ...DEFAULT_POWER, atm: 0 }, true)).toBe(Infinity);
  });
  it('reports the change in battery and the highest temperature', () => {
    const t = report(DEFAULT_POWER, { start: Date.now() - 600000, level0: 80, temp0: 30.5, level: 76, temp: 34, tempMax: 35.2, charging: false, currentMa: null }, { board: 0, atm: 15 });
    expect(t).toContain('endring -4 %');
    expect(t).toContain('høyeste 35,2 °C');
    expect(t).toContain('brett 0,0 bilder/s');
  });
});
