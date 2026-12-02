// X03 Gjennomsyn: ordinary Queens on each 4x4 face (one light per row, column and row-region, no touching,
// including diagonally; no seam rule). Marked interior channels join exactly two panes on two faces:
// they cannot both hold a light. The player lights single panes; face layouts are only used inside hints.
import {tuples, type Csp, type Constraint, type Focus} from './csp';
import type {Adapter, Action, Check} from './types';

export interface X03Model { n: number; faces: number; channels: {a: [number, number, number]; b: [number, number, number]}[]; givens: [number, number, number][] }
export interface X03State { c: number[] } // face*n*n + row*n + col : 0 open, 1 light, 2 marked dark

/** The complete non-touching layouts of one face (derived from the native rule, not stored). */
export function facePatterns(n: number): number[][] {
  const out: number[][] = [];
  const go = (row: number[], used: Set<number>): void => {
    if (row.length === n) { out.push([...row]); return; }
    for (let c = 0; c < n; c++) if (!used.has(c) && (!row.length || Math.abs(row[row.length - 1] - c) > 1)) { row.push(c); used.add(c); go(row, used); row.pop(); used.delete(c); }
  };
  go([], new Set());
  return out;
}
export const cellId = (n: number, f: number, r: number, c: number): number => f * n * n + r * n + c;

export function x03(model: X03Model): Adapter<X03State> {
  const {n, faces} = model, N = faces * n * n, pats = facePatterns(n);
  const lit = (f: number, p: number, r: number, c: number): boolean => pats[p][r] === c;
  const cell = (f: number, r: number, c: number): Focus => ({t: 'cell', id: cellId(n, f, r, c)});
  const domains = Array.from({length: faces}, () => pats.map((_, i) => i));
  const constraints: Constraint[] = [];
  for (const [f, r, c] of model.givens) constraints.push({vars: [f], allowed: tuples(domains, [f], t => lit(f, t[0], r, c)), label: 'This pane already holds a light.', focus: [cell(f, r, c)]});
  // Channels between the same two faces are read together: the layouts that survive all of them.
  const groups = new Map<string, number[]>();
  model.channels.forEach((ch, k) => { const key = [ch.a[0], ch.b[0]].sort((x, y) => x - y).join('-'); groups.set(key, [...(groups.get(key) ?? []), k]); });
  for (const [key, ks] of groups) {
    const [fa, fb] = key.split('-').map(Number);
    const free = (p: number, q: number, k: number): boolean => {
      const ch = model.channels[k], la = ch.a[0] === fa ? p : q, lb = ch.a[0] === fa ? q : p; // layouts of the faces holding endpoints a and b
      return !(lit(ch.a[0], la, ch.a[1], ch.a[2]) && lit(ch.b[0], lb, ch.b[1], ch.b[2]));
    };
    const vars = fa === fb ? [fa] : [fa, fb];
    const focus: Focus[] = ks.flatMap(k => [{t: 'channel', id: k} as Focus, cell(...model.channels[k].a), cell(...model.channels[k].b)]);
    const label = ks.length === 1 ? 'Both ends of this channel are marked: they cannot both hold a light.'
      : `Read together, the ${ks.length} marked channels between faces ${fa + 1} and ${fb + 1} cannot have light at both ends.`;
    constraints.push({vars, allowed: fa === fb ? tuples(domains, vars, t => ks.every(k => free(t[0], t[0], k))) : tuples(domains, vars, t => ks.every(k => free(t[0], t[1], k))), label, focus});
  }
  const csp: Csp = {domains, constraints};
  const givenSet = new Set(model.givens.map(([f, r, c]) => cellId(n, f, r, c)));
  return {
    csp,
    init() { const c = Array(N).fill(0); givenSet.forEach(i => (c[i] = 1)); return {c}; },
    act(s, a: Action) {
      if (a.id < 0 || a.id >= N || givenSet.has(a.id)) return null;
      const want = a.type === 'tap' ? 1 : a.type === 'mark' ? 2 : 0;
      if (!want) return null;
      const c = [...s.c]; c[a.id] = c[a.id] === want ? 0 : want; return {c};
    },
    check(s): Check {
      const conflicts: Focus[] = [], satisfied: Focus[] = [], bad = new Set<number>();
      let lights = 0, solved = true;
      for (let f = 0; f < faces; f++) {
        const ls: number[] = [];
        for (let k = 0; k < n * n; k++) if (s.c[f * n * n + k] === 1) ls.push(k);
        lights += ls.length;
        for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
          const [r1, c1, r2, c2] = [(ls[i] / n) | 0, ls[i] % n, (ls[j] / n) | 0, ls[j] % n];
          if (r1 === r2 || c1 === c2 || (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1)) { bad.add(f * n * n + ls[i]); bad.add(f * n * n + ls[j]); }
        }
        const rows = new Set(ls.map(k => (k / n) | 0)), cols = new Set(ls.map(k => k % n));
        if (ls.length !== n || rows.size !== n || cols.size !== n) solved = false; else if (!ls.some(k => bad.has(f * n * n + k))) satisfied.push({t: 'face', id: f});
      }
      model.channels.forEach((ch, k) => {
        const a = cellId(n, ...ch.a), b = cellId(n, ...ch.b);
        if (s.c[a] === 1 && s.c[b] === 1) { bad.add(a); bad.add(b); conflicts.push({t: 'channel', id: k}); }
      });
      bad.forEach(i => conflicts.push({t: 'cell', id: i}));
      if (bad.size) solved = false;
      return {solved, conflicts, satisfied, progress: Math.min(1, lights / (faces * n))};
    },
    marks: s => s.c.flatMap((v, i) => (v && !givenSet.has(i) ? [i] : [])),
    assume(s, ms) {
      return Array.from({length: faces}, (_, f) => {
        const ok = pats.map((_, p) => p).filter(p => ms.every(i => {
          if (((i / (n * n)) | 0) !== f) return true;
          const k = i % (n * n), r = (k / n) | 0, c = k % n;
          return s.c[i] === 1 ? lit(f, p, r, c) : !lit(f, p, r, c);
        }));
        return ok.length === pats.length ? null : ok;
      });
    },
    markFocus: (_s, m) => [{t: 'cell', id: m}],
    pending: s => (f, p) => !pats[p].every((c, r) => s.c[cellId(n, f, r, c)] === 1),
    realize(d, s) { const f = d.variable, p = d.value; let row = pats[p].findIndex((col, r) => s.c[cellId(n, f, r, col)] !== 1); if (row < 0) row = 0; return [{type: 'tap', id: cellId(n, f, row, pats[p][row])}]; },
    describe(d, s) {
      const c = csp.constraints[d.constraint], f = d.variable, p = d.value;
      let row = pats[p].findIndex((col, r) => s.c[cellId(n, f, r, col)] !== 1);
      if (row < 0) row = 0;
      const target = cell(f, row, pats[p][row]);
      return {focus: c ? c.focus : [], targets: [target], text: c ? c.label : 'A face can only be filled in a few ways.',
        detail: `${c ? c.label + ' ' : ''}Face ${f + 1} can be filled in ${pats.length} ways. With what is already fixed, only one remains, so the light in row ${row + 1} goes in column ${pats[p][row] + 1}.`};
    },
  };
}
