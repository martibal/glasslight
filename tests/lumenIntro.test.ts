import { describe, expect, it } from 'vitest';
import { decide } from '../src/onboarding/lumenIntro';

const board = (amount: number) => ({ kind: 'board', amount });

describe('lumen intro', () => {
  it('waits until a board has paid lumen', () => {
    expect(decide([], false)).toBe('wait');
    expect(decide([{ kind: 'reveal_credit', amount: 20 }, board(0)], false)).toBe('wait');
  });
  it('shows after the first paid board', () => {
    expect(decide([board(35)], false)).toBe('show');
    expect(decide([board(35), board(20), board(10)], false)).toBe('show');
  });
  it('skips players who knew lumen already, and after it was shown', () => {
    expect(decide([board(1), board(1), board(1), board(1)], false)).toBe('skip');
    expect(decide([board(35)], true)).toBe('skip');
  });
});
