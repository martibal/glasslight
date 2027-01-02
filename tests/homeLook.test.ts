import { describe, expect, it } from 'vitest';
import { commaJoin, sentenceCase, LIGHT_SKIES } from '../src/menu/homeLook';

describe('home look texts', () => {
  it('uses a comma where the legacy text has a middle dot', () => {
    expect(commaJoin('Kapittel 7 · Brett 5')).toBe('Kapittel 7, Brett 5');
  });
  it('keeps a capital only on the first part', () => {
    expect(sentenceCase('Kapittel 7 · Brett 5')).toBe('Kapittel 7, brett 5');
    expect(sentenceCase('Chapter 2 · Board 11')).toBe('Chapter 2, board 11');
    expect(sentenceCase('Kapittel 1, brett 1')).toBe('Kapittel 1, brett 1');
  });
  it('knows the bright skies', () => {
    expect(LIGHT_SKIES.has(2)).toBe(true);
    expect(LIGHT_SKIES.has(1)).toBe(false);
    expect(LIGHT_SKIES.has(4)).toBe(false);
  });
});
