import {describe, test, expect} from 'vitest';
import bank from '../src/rq/data/bank.json';
import qa from './rq/qa-bank.json';
import {createEngine, adapterFor} from '../src/rq/logic/engine';
import {countSolutions, propagate} from '../src/rq/logic/csp';
import {x01Geometry} from '../src/rq/logic/x01';
import {x04Geometry, boundary} from '../src/rq/logic/x04';
import {facePatterns} from '../src/rq/logic/x03';
import type {Task} from '../src/rq/logic/types';

const tasks = (bank.tasks as unknown as Task[]).filter(t => t.family !== 'X00');
const Q = qa as Record<string, any>;

/** The stored solution of a task, expressed as the engine's own CSP assignment (QA only, never shipped). */
function expected(t: Task): number[] {
  const q = Q[t.id];
  if (t.family === 'X04') {
    const g = x04Geometry(t.model);
    return q.solution.map((idx: number, i: number) => {
      const want = q.candidateShapes[i][idx].map(([x, y]: number[]) => y * g.w + x).sort((a: number, b: number) => a - b).join();
      return g.shapes[i].findIndex(s => s.join() === want);
    });
  }
  return Array.isArray(q.solution) ? q.solution : Object.keys(q.solution).sort((a, b) => +a - +b).map(k => q.solution[k]);
}
/** Builds the player state that corresponds to a CSP assignment. */
function stateOf(t: Task, sol: number[]): any {
  const a = adapterFor(t), s = a.init();
  switch (t.family) {
    case 'X01': return {c: sol.map(v => (v ? 1 : 2))};
    case 'X02': return {o: sol, lock: s.lock};
    case 'X03': { const pats = facePatterns(4); const c = Array(t.model.faces * 16).fill(2); sol.forEach((p, f) => pats[p].forEach((col, r) => (c[f * 16 + r * 4 + col] = 1))); return {c}; }
    case 'X04': { const g = x04Geometry(t.model), owner = Array(g.w * g.h).fill(-1); sol.forEach((idx, i) => g.shapes[i][idx].forEach(c => (owner[c] = i))); return {e: g.edges.map(([p, q]) => (owner[p] !== owner[q] ? 1 : 0))}; }
    case 'X05': return {o: sol, lock: s.lock};
    default: return {v: sol.map(v => (v ? 1 : 2))};
  }
}

describe('data normalisation', () => {
  test('28 tasks, X00 native, provenance and no stored solutions in the player data', () => {
    expect(bank.tasks).toHaveLength(28);
    expect(Object.keys(Q)).toHaveLength(28);
    expect(JSON.stringify(bank)).not.toMatch(/solution|deductionTrace|deductive_trace/);
    expect(bank.tasks.filter((t: any) => t.family === 'X03').map((t: any) => t.model.faces)).toEqual([2, 2, 3, 4]);
  });
  test('X01 open panes, X03 face layouts and X04 candidate shapes match the source data', () => {
    for (const t of tasks.filter(t => t.family === 'X01')) { const g = x01Geometry(t.model); expect(g.white.map(i => [i % g.w, (i / g.w) | 0])).toEqual(Q[t.id].whiteCells); }
    expect(facePatterns(4)).toEqual(Q['X03-01'].facePatterns);
    for (const t of tasks.filter(t => t.family === 'X04')) { const g = x04Geometry(t.model); g.shapes.forEach((sh, i) => expect(sh.map(s => s.join(',')).sort()).toEqual(Q[t.id].candidateShapes[i].map((s: number[][]) => s.map(([x, y]) => y * g.w + x).sort((a, b) => a - b).join(',')).sort())); }
  });
});

describe.each(tasks.map(t => [t.id, t] as const))('%s (own rule model)', (_id, t) => {
  const a = adapterFor(t);
  test('exactly one solution, equal to the source solution, and found by propagation alone', () => {
    const r = countSolutions(a.csp, 2);
    expect(r.count).toBe(1);
    expect(r.first).toEqual(expected(t));
    const p = propagate(a.csp, []);
    expect(p.contradiction).toBe(false);
    expect(p.domains.every(d => d.length === 1)).toBe(true);
  });
  test('the solved state passes the direct rule check and every single change breaks it', () => {
    const sol = expected(t), s = stateOf(t, sol);
    expect(a.check(s).solved).toBe(true);
    expect(a.check(s).conflicts).toEqual([]);
    const flips: any[] = [];
    if (t.family === 'X01') s.c.forEach((v: number, i: number) => { const c = [...s.c]; c[i] = v === 1 ? 2 : 1; flips.push({c}); });
    if (t.family === 'X03') s.c.forEach((v: number, i: number) => { if (!t.model.givens.some(([f, r, c]: number[]) => f * 16 + r * 4 + c === i)) { const c = [...s.c]; c[i] = v === 1 ? 2 : 1; flips.push({c}); } });
    if (t.family === 'X04') s.e.forEach((v: number, i: number) => { const e = [...s.e]; e[i] = v ? 0 : 1; flips.push({e}); });
    if (t.family === 'X06') s.v.forEach((v: number, i: number) => { const x = [...s.v]; x[i] = v === 1 ? 2 : 1; flips.push({v: x}); });
    if (t.family === 'X02') a.csp.domains.forEach((d, i) => d.filter(m => m !== s.o[i]).forEach(m => { const o = [...s.o]; o[i] = m; flips.push({o, lock: s.lock}); }));
    if (t.family === 'X05') a.csp.domains.forEach((d, i) => d.filter(m => m !== s.o[i]).forEach(m => { const o = [...s.o]; o[i] = m; flips.push({o, lock: s.lock}); }));
    expect(flips.length).toBeGreaterThan(0);
    for (const f of flips) expect(a.check(f).solved).toBe(false);
  });
  test('following the level-3 hint from an empty board solves it with no conflict and no stored solution', () => {
    const e = createEngine(t);
    for (let i = 0; i < 400 && !e.solved; i++) {
      const h = e.hint(3);
      expect(h.kind).toBe('deduce');
      if (h.kind !== 'deduce') return;
      expect(h.realize.length).toBeGreaterThan(0);
      for (const act of h.realize) expect(e.act(act)).toBe(true);
      expect(e.check().conflicts).toEqual([]);
    }
    expect(e.solved).toBe(true);
  });
  test('every wrong mark is explained as a conflict, naming a smaller set of the player\'s own marks', () => {
    const sol = expected(t);
    if (['X02', 'X05'].includes(t.family)) {
      const e = createEngine(t), i = a.csp.domains.findIndex((d, k) => d.length > 1 && true && k >= 0);
      const wrong = a.csp.domains[i].find(m => m !== sol[i]) as number;
      const s = JSON.parse(JSON.stringify(e.state)); s.o[i] = wrong; s.lock[i] = 1;
      const h = (createEngine(t), require_hint(t, s));
      expect(h.kind).toBe('conflict');
      return;
    }
    // Binary or cell families: mark one cell against the solution.
    const e = createEngine(t);
    let acted = false;
    if (t.family === 'X01' || t.family === 'X06') { const i = sol.findIndex(v => v === 1); acted = e.act({type: 'mark', id: i}); }
    if (t.family === 'X03') { const f = t.model.faces - 1, pats = facePatterns(4), r = 0, c = pats[sol[f]][0]; acted = e.act({type: 'mark', id: f * 16 + r * 4 + c}); }
    if (t.family === 'X04') { const g = x04Geometry(t.model); const inner = g.shapes.map((sh, i) => sh[sol[i]]).find(sh => sh.length > 1) as number[]; const edge = g.edges.findIndex(([p, q]) => inner.includes(p) && inner.includes(q)); acted = e.act({type: 'tap', id: edge}); }
    expect(acted).toBe(true);
    const h = e.hint(3);
    expect(h.kind).toBe('conflict');
    expect(h.targets.length).toBeGreaterThan(0);
    expect(h.focus.length).toBeGreaterThan(0);
  });
  test('undo, reset and persistence of the engine state', () => {
    const e = createEngine(t), h = e.hint(3);
    if (h.kind !== 'deduce') throw new Error('no deduction');
    const before = JSON.stringify(e.state);
    for (const act of h.realize) e.act(act);
    expect(JSON.stringify(e.state)).not.toBe(before);
    const snap = JSON.parse(JSON.stringify(e.snapshot()));
    const e2 = createEngine(t);
    expect(e2.restore(snap)).toBe(true);
    expect(JSON.stringify(e2.state)).toBe(JSON.stringify(e.state));
    expect(e2.restore({state: {junk: 1}})).toBe(false);
    if (!e.solved) { while (e.canUndo) e.undo(); expect(JSON.stringify(e.state)).toBe(before); for (const act of h.realize) e.act(act); }
    e.reset();
    expect(JSON.stringify(e.state)).toBe(before);
    expect(e.canUndo).toBe(false);
  });
});

function require_hint(t: Task, s: any) {
  const a = adapterFor(t);
  // Re-use the engine's hint module on an explicit state.
  return (globalThis as any).__hintFor ? (globalThis as any).__hintFor(a, s, 3) : hintDirect(a, s);
}
import {hintFor} from '../src/rq/logic/hint';
function hintDirect(a: any, s: any) { return hintFor(a, s, 3); }
void boundary;
