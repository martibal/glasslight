import { describe, expect, it } from 'vitest';
import { forgetGeoResume, GEO_STORE } from '../src/menu/journeyResume';

const store = (v: unknown) => {
  const m = new Map<string, string>(v === undefined ? [] : [[GEO_STORE, JSON.stringify(v)]]);
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, x: string) => void m.set(k, x), m };
};

describe('geometry resume', () => {
  it('forgets the unfinished geometry board and keeps the rest of its store', () => {
    const s = store({ resume37: 4, medals: { 1: 3 }, saves: { 4: { on: [2] } } });
    expect(forgetGeoResume(s)).toBe(true);
    expect(JSON.parse(s.m.get(GEO_STORE)!)).toEqual({ resume37: null, medals: { 1: 3 }, saves: { 4: { on: [2] } } });
  });
  it('leaves an empty or missing store alone', () => {
    expect(forgetGeoResume(store(undefined))).toBe(false);
    expect(forgetGeoResume(store({ resume37: null }))).toBe(false);
  });
});
