import { describe, expect, it } from 'vitest';
import { undot } from '../src/style/unify';

describe('UI strings without middle dots', () => {
  it('joins the parts with a comma', () => {
    expect(undot('{count} {count|region|regioner} · {p} trykk')).toBe('{count} {count|region|regioner}, {p} trykk');
    expect(undot('Åpne alle · 60 lumen')).toBe('Åpne alle, 60 lumen');
    expect(undot('Kapittel 3')).toBe('Kapittel 3');
  });
});
