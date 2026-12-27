import { describe, expect, it } from 'vitest';
import { localDay, untilMidnight } from '../src/daily/dayChange';

describe('day change', () => {
  it('formats the local date as the game stores it', () => {
    expect(localDay(new Date(2026, 11, 3, 23, 59))).toBe('2026-12-03');
    expect(localDay(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01');
  });
  it('waits until just past the next local midnight', () => {
    expect(untilMidnight(new Date(2026, 11, 27, 23, 59, 0))).toBe(61_000);
    // never a busy loop, even right at midnight
    expect(untilMidnight(new Date(2026, 11, 28, 0, 0, 0, 999))).toBeGreaterThanOrEqual(1000);
  });
});
