import { describe, expect, it } from 'vitest';
import { governor, IDLE_AFTER_MS } from '../src/game/frameGovernor';

// A fake display: frames every 8.33 ms (120 Hz).
function display() {
  let t = 0;
  const waiting: FrameRequestCallback[] = [];
  return {
    native: { request: (cb: FrameRequestCallback) => (waiting.push(cb), waiting.length), cancel: () => undefined },
    clock: () => t,
    frames(n: number) {
      for (let i = 0; i < n; i++) {
        t += 1000 / 120;
        const run = waiting.splice(0);
        for (const cb of run) cb(t);
      }
    },
  };
}

describe('frame governor', () => {
  it('runs at most 60 a second while the player touches, and 30 a second when still', () => {
    const d = display();
    let busy = false;
    const g = governor(d.native, () => busy, d.clock);
    let runs = 0;
    const loop = () => {
      runs++;
      g.request(loop);
    };
    g.request(loop);
    g.input(d.clock());
    d.frames(120); // one second, touching at the start
    const active = runs;
    expect(active).toBeGreaterThanOrEqual(59);
    expect(active).toBeLessThanOrEqual(61);
    d.frames(Math.ceil((IDLE_AFTER_MS / 1000) * 120)); // past the idle point
    runs = 0;
    d.frames(120);
    expect(runs).toBeGreaterThanOrEqual(29);
    expect(runs).toBeLessThanOrEqual(31);
    // a celebration runs at the full 60 even without touching
    busy = true;
    runs = 0;
    d.frames(120);
    expect(runs).toBeGreaterThanOrEqual(59);
    expect(runs).toBeLessThanOrEqual(61);
  });

  it('runs a cancelled callback never, and every queued one once', () => {
    const d = display();
    const g = governor(d.native, () => false, d.clock);
    const seen: string[] = [];
    const a = g.request(() => seen.push('a'));
    g.request(() => seen.push('b'));
    g.cancel(a);
    d.frames(10);
    expect(seen).toEqual(['b']);
  });

  it('says when frames are spaced out, so frame rates are not measured then', () => {
    const d = display();
    let busy = false;
    const g = governor(d.native, () => busy, d.clock);
    g.input(d.clock());
    expect(g.paced()).toBe(false);
    d.frames(Math.ceil((IDLE_AFTER_MS / 1000) * 120) + 2);
    expect(g.paced()).toBe(true);
    busy = true;
    expect(g.paced()).toBe(false);
    busy = false;
    g.input(d.clock());
    expect(g.paced()).toBe(false);
  });
});
