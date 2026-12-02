// X06 Crosscut: rebuild the crystal inside the lantern from its shadows. Every voxel is filled or empty; each
// line of voxels along one of the three axes has an exact count of filled voxels.
import {tuples, type Csp, type Constraint, type Focus} from './csp';
import type {Adapter, Action, Check} from './types';

export interface X06Model { dims: [number, number, number]; clues: {axis: number; at: [number, number]; count: number}[] }
export interface X06State { v: number[] } // 0 open, 1 filled, 2 marked empty
export const voxelIndex = (d: number[], x: number, y: number, z: number): number => (x * d[1] + y) * d[2] + z;
export const voxelXYZ = (d: number[], i: number): [number, number, number] => [Math.floor(i / (d[1] * d[2])), Math.floor(i / d[2]) % d[1], i % d[2]];
export function lineCells(d: number[], axis: number, at: [number, number]): number[] {
  const out: number[] = [];
  for (let i = 0; i < d[0] * d[1] * d[2]; i++) { const p = voxelXYZ(d, i), rest = [0, 1, 2].filter(a => a !== axis).map(a => p[a]); if (rest[0] === at[0] && rest[1] === at[1]) out.push(i); }
  return out;
}
export function x06(model: X06Model): Adapter<X06State> & {lines: number[][]} {
  const d = model.dims, N = d[0] * d[1] * d[2];
  const lines = model.clues.map(c => lineCells(d, c.axis, c.at));
  const domains = Array.from({length: N}, () => [0, 1]);
  const AX = ['across', 'up', 'deep'];
  const constraints: Constraint[] = model.clues.map((c, j) => ({
    vars: lines[j], allowed: tuples(domains, lines[j], t => t.reduce((a, b) => a + b, 0) === c.count),
    label: `This line of ${lines[j].length} voxels holds exactly ${c.count} filled ${c.count === 1 ? 'voxel' : 'voxels'}.`,
    focus: [{t: 'line', id: j}, ...lines[j].map((v): Focus => ({t: 'voxel', id: v}))],
  }));
  void AX;
  const csp: Csp = {domains, constraints};
  return {
    lines, csp,
    init: () => ({v: Array(N).fill(0)}),
    act(s, a: Action) {
      if (a.id < 0 || a.id >= N) return null;
      const want = a.type === 'tap' ? 1 : a.type === 'mark' ? 2 : 0;
      if (!want) return null;
      const v = [...s.v]; v[a.id] = v[a.id] === want ? 0 : want; return {v};
    },
    check(s): Check {
      const conflicts: Focus[] = [], satisfied: Focus[] = [];
      let ok = 0;
      model.clues.forEach((c, j) => {
        const on = lines[j].filter(i => s.v[i] === 1).length, room = lines[j].filter(i => s.v[i] !== 2).length;
        if (on > c.count || room < c.count) conflicts.push({t: 'line', id: j}); else if (on === c.count) { satisfied.push({t: 'line', id: j}); ok++; }
      });
      return {solved: ok === model.clues.length, conflicts, satisfied, progress: ok / model.clues.length};
    },
    marks: s => s.v.flatMap((x, i) => (x ? [i] : [])),
    assume: (s, ms) => s.v.map((x, i) => (ms.includes(i) && x ? (x === 1 ? 1 : 0) : null)),
    markFocus: (_s, m) => [{t: 'voxel', id: m}],
    realize: d => [{type: d.value === 1 ? 'tap' : 'mark', id: d.variable}],
    describe(dd) {
      const c = csp.constraints[dd.constraint];
      return {focus: c.focus, targets: [{t: 'voxel', id: dd.variable}], text: c.label,
        detail: `${c.label} With the voxels already settled, this one must be ${dd.value ? 'filled' : 'empty'}.`};
    },
  };
}
