// X05 Facet Lock: stacked rings of sockets. Turning a ring shifts its sockets by whole slots. At every seam the
// marked sockets that face each other must carry the same symbol; blank sockets match anything. Frame rings
// (the top ring, and the bottom ring on later boards) are fixed.
import {tuples, type Csp, type Constraint, type Focus} from './csp';
import type {Adapter, Action, Check} from './types';

export interface X05Model { slots: number; rings: number; top: (number | null)[][] | null[]; bottom: (number | null)[][] | null[]; fixed: number[]; offsets: number[] }
export interface X05State { o: number[]; lock: number[] }
const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** Symbol shown at world slot p of a socket row turned by t (null: blank or no row). */
export const socketAt = (row: (number | null)[] | null, t: number, p: number, n: number): number | null => (row ? row[mod(p - t, n)] : null);
export const seamOk = (m: X05Model, i: number, ti: number, tj: number): boolean => {
  for (let p = 0; p < m.slots; p++) { const a = socketAt(m.bottom[i] as (number | null)[] | null, ti, p, m.slots), b = socketAt(m.top[i + 1] as (number | null)[] | null, tj, p, m.slots); if (a != null && b != null && a !== b) return false; }
  return true;
};
export function x05(model: X05Model): Adapter<X05State> & {rep: number[][]} {
  const n = model.slots, k = model.rings, fixed = new Set(model.fixed);
  // Offsets with an identical visible pattern are one state; the representative is the smallest offset.
  const rep = Array.from({length: k}, (_, i) => {
    const seen = new Map<string, number>(), out: number[] = [];
    for (let r = 0; r < n; r++) {
      const sig = JSON.stringify([0, 1].map(side => Array.from({length: n}, (_, p) => socketAt((side ? model.bottom[i] : model.top[i]) as (number | null)[] | null, r, p, n))));
      if (!seen.has(sig)) seen.set(sig, r);
      out.push(seen.get(sig) as number);
    }
    return out;
  });
  const domains = rep.map((r, i) => (fixed.has(i) ? [0] : [...new Set(r)]));
  const constraints: Constraint[] = [];
  for (let i = 0; i < k - 1; i++) constraints.push({vars: [i, i + 1], allowed: tuples(domains, [i, i + 1], t => seamOk(model, i, t[0], t[1])), label: `At seam ${i + 1}, every marked socket must meet the same symbol; blank sockets match anything.`, focus: [{t: 'ring', id: i}, {t: 'ring', id: i + 1}]});
  const csp: Csp = {domains, constraints};
  const ring = (i: number): Focus => ({t: 'ring', id: i});
  return {
    rep, csp,
    init: () => ({o: [...model.offsets], lock: Array(k).fill(0)}),
    act(s, a: Action) {
      if (a.id < 0 || a.id >= k || fixed.has(a.id)) return null;
      if (a.type === 'lock') { const lock = [...s.lock]; lock[a.id] = lock[a.id] ? 0 : 1; return {o: s.o, lock}; }
      if (a.type !== 'turn' || s.lock[a.id]) return null;
      const o = [...s.o]; o[a.id] = mod(o[a.id] + (a.value ?? 1), n); return {o, lock: s.lock};
    },
    check(s): Check {
      const conflicts: Focus[] = [], satisfied: Focus[] = [], open: Focus[] = [];
      const settled = (i: number): boolean => fixed.has(i) || !!s.lock[i];
      let good = 0, total = 0, solved = true;
      for (let i = 0; i < k - 1; i++) for (let p = 0; p < n; p++) {
        const a = socketAt(model.bottom[i] as (number | null)[] | null, s.o[i], p, n), b = socketAt(model.top[i + 1] as (number | null)[] | null, s.o[i + 1], p, n);
        total++;
        if (a != null && b != null && a !== b) { (settled(i) && settled(i + 1) ? conflicts : open).push({t: 'edge', id: `${i}:${p}`}); solved = false; }
        else { good++; if (a != null && b != null) satisfied.push({t: 'edge', id: `${i}:${p}`}); }
      }
      return {solved, conflicts, satisfied, open, progress: total ? good / total : 1};
    },
    marks: s => s.lock.flatMap((v, i) => (v && !fixed.has(i) ? [i] : [])),
    assume: (s, ms) => s.o.map((v, i) => (ms.includes(i) ? rep[i][v] : null)),
    markFocus: (_s, m) => [ring(m)],
    pending: s => (v, val) => !fixed.has(v) && !s.lock[v] && rep[v][s.o[v]] !== val,
    realize(d, s) {
      const i = d.variable, acts: Action[] = [];
      let steps = Array.from({length: n}, (_, r) => r).filter(r => rep[i][mod(s.o[i] + r, n)] === d.value).map(r => (r > n / 2 ? r - n : r)).sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0;
      while (steps !== 0) { acts.push({type: 'turn', id: i, value: steps > 0 ? 1 : -1}); steps += steps > 0 ? -1 : 1; }
      return acts;
    },
    describe(d, s) {
      const c = csp.constraints[d.constraint], i = d.variable;
      const steps = Array.from({length: n}, (_, r) => r).filter(r => rep[i][mod(s.o[i] + r, n)] === d.value).map(r => (r > n / 2 ? r - n : r)).sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0;
      const how = steps === 0 ? 'It is already in place.' : `Turn it ${Math.abs(steps)} ${Math.abs(steps) === 1 ? 'step' : 'steps'} ${steps > 0 ? 'to the left' : 'to the right'}.`;
      return {focus: c ? c.focus : [ring(i)], targets: [ring(i)], text: c ? c.label : 'Seams decide how a ring can sit.',
        detail: `${c ? c.label + ' ' : ''}Given the rings already fixed or locked, ring ${i + 1} has only one position that fits. ${how}`};
    },
  };
}
