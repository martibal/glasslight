import { describe, expect, it } from 'vitest';
import { dayState, splitAction } from '../src/menu/dailyLook';
import { cleanDetail, isLocked, priceOf } from '../src/menu/soundLook';

describe('daily look', () => {
  it('reads the calendar marks as states', () => {
    expect(['✓', '○', '·', '–'].map(dayState)).toEqual(['done', 'owned', 'open', 'none']);
  });
  it('splits a label and its price', () => {
    expect(splitAction('De siste 7 dagene — Lås opp for 80 lumen')).toEqual(['De siste 7 dagene', '80 lumen']);
    expect(splitAction('Ett lys — Spill nå')).toEqual(['Ett lys', 'Spill nå']);
    expect(splitAction('The last 7 days — Unlock for 80 lumen')).toEqual(['The last 7 days', '80 lumen']);
    expect(splitAction('Rekkefrys for 100 lumen')).toBeNull();
  });
});

describe('sound look', () => {
  it('keeps only the length in the detail line', () => {
    expect(cleanDetail('70 s  /  Lås opp')).toBe('70 s');
    expect(cleanDetail('68 s  /  Eid')).toBe('68 s');
    expect(cleanDetail('Inkludert')).toBe('Inkludert');
  });
  it('knows a locked row and its price', () => {
    const b = { getAttribute: () => 'Lås opp Månehav I' } as unknown as Element;
    expect(isLocked(b)).toBe(true);
    expect(isLocked({ getAttribute: () => 'Bruk Hagen' } as unknown as Element)).toBe(false);
    expect(priceOf('500 lumen')).toBe(500);
    expect(priceOf('1 000 lumen')).toBe(1000);
  });
});
