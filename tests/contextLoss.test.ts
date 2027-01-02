import { describe, expect, it } from 'vitest';
import { mayReload, WINDOW_MS } from '../src/game/contextLoss';

describe('reload after a lost 3D surface', () => {
  it('reloads the first time, and again after a minute', () => {
    expect(mayReload(null, 1000)).toBe(true);
    expect(mayReload(1000, 1000 + WINDOW_MS + 1)).toBe(true);
  });
  it('does not reload twice within a minute', () => {
    expect(mayReload(1000, 1000 + 5000)).toBe(false);
  });
  it('treats a clock that went back, or a broken value, as no earlier reload', () => {
    expect(mayReload(5000, 1000)).toBe(true);
    expect(mayReload(NaN, 1000)).toBe(true);
  });
});
