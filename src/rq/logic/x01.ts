// X01 Ringlys: light every open pane. Light runs along rows and columns until a wall or the board edge
// (no wrapping). Lights may not see each other. A numbered wall needs exactly that many orthogonal neighbours lit.
import {tuples, type Csp, type Constraint, type Focus} from './csp';
import type {Adapter, Action, Check} from './types';

export interface X01Model { w: number; h: number; walls: [number, number, number][] }
export interface X01State { c: number[] } // per open pane: 0 open, 1 light, 2 marked dark

export interface X01Geometry {
  w: number; h: number; white: number[]; /** grid index -> variable index or -1 */ varOf: number[];
  wallCount: Map<number, number>; /** variable -> variables it sees (row and column, until a wall) */ sees: number[][];
}
export function x01Geometry(m: X01Model): X01Geometry {
  const wallCount = new Map(m.walls.map(([x, y, n]) => [y * m.w + x, n] as [number, number]));
  const white: number[] = [], varOf: number[] = Array(m.w * m.h).fill(-1);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (!wallCount.has(y * m.w + x)) { varOf[y * m.w + x] = white.length; white.push(y * m.w + x); }
  const sees = white.map(g => {
    const out: number[] = [], gx = g % m.w, gy = (g / m.w) | 0;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      let x = gx + dx, y = gy + dy;
      while (x >= 0 && y >= 0 && x < m.w && y < m.h && varOf[y * m.w + x] >= 0) { out.push(varOf[y * m.w + x]); x += dx; y += dy; }
    }
    return out;
  });
  return {w: m.w, h: m.h, white, varOf, wallCount, sees};
}
export function x01Lit(g: X01Geometry, s: X01State): Set<number> {
  const lit = new Set<number>();
  s.c.forEach((v, i) => { if (v === 1) { lit.add(i); g.sees[i].forEach(k => lit.add(k)); } });
  return lit;
}
const wallNeighbours = (g: X01Geometry, w: number): number[] => {
  const x = w % g.w, y = (w / g.w) | 0;
  return [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < g.w && b < g.h).map(([a, b]) => g.varOf[b * g.w + a]).filter(v => v >= 0);
};

export function x01(model: X01Model): Adapter<X01State> & {geo: X01Geometry} {
  const g = x01Geometry(model), n = g.white.length;
  const domains = Array.from({length: n}, () => [0, 1]);
  const cells = (vs: number[]): Focus[] => vs.map(v => ({t: 'cell', id: g.white[v]}));
  const constraints: Constraint[] = [];
  for (let i = 0; i < n; i++) {
    const vs = [i, ...g.sees[i]].sort((a, b) => a - b);
    constraints.push({vars: vs, allowed: tuples(domains, vs, t => t.some(Boolean)), label: 'Every open pane must be lit by a light in its row or column, with nothing in between.', focus: cells([i, ...g.sees[i]])});
  }
  for (let i = 0; i < n; i++) for (const k of g.sees[i]) if (i < k) constraints.push({vars: [i, k], allowed: [[0, 0], [0, 1], [1, 0]], label: 'Two panes that see each other along an open line cannot both hold a light.', focus: cells([i, k])});
  for (const [wall, count] of g.wallCount) {
    const vs = wallNeighbours(g, wall);
    if (!vs.length) continue;
    constraints.push({vars: vs, allowed: tuples(domains, vs, t => t.reduce((a, b) => a + b, 0) === count), label: `The wall marked ${count} needs exactly ${count} lit ${count === 1 ? 'neighbour' : 'neighbours'}.`, focus: [{t: 'wall', id: wall}, ...cells(vs)]});
  }
  const csp: Csp = {domains, constraints};
  const assume = (s: X01State, marks: number[]) => s.c.map((v, i) => (marks.includes(i) && v ? (v === 1 ? 1 : 0) : null));
  return {
    geo: g, csp,
    init: () => ({c: Array(n).fill(0)}),
    act(s, a: Action) {
      if (a.id < 0 || a.id >= n) return null;
      const c = [...s.c], want = a.type === 'tap' ? 1 : a.type === 'mark' ? 2 : 0;
      if (!want) return null;
      c[a.id] = c[a.id] === want ? 0 : want;
      return {c};
    },
    check(s): Check {
      const lit = x01Lit(g, s), conflicts: Focus[] = [], satisfied: Focus[] = [];
      const lights = s.c.flatMap((v, i) => (v === 1 ? [i] : []));
      const bad = new Set<number>();
      for (const i of lights) for (const k of g.sees[i]) if (s.c[k] === 1) { bad.add(i); bad.add(k); }
      bad.forEach(i => conflicts.push({t: 'cell', id: g.white[i]}));
      let wallsOk = true;
      for (const [wall, count] of g.wallCount) {
        const vs = wallNeighbours(g, wall), on = vs.filter(v => s.c[v] === 1).length, room = vs.filter(v => s.c[v] !== 2).length;
        if (on > count || room < count) { conflicts.push({t: 'wall', id: wall}); wallsOk = false; } else if (on === count && room === count) satisfied.push({t: 'wall', id: wall}); else if (on !== count) wallsOk = false;
      }
      lit.forEach(i => satisfied.push({t: 'cell', id: g.white[i]}));
      const solved = !bad.size && lit.size === n && wallsOk && [...g.wallCount].every(([wall, count]) => wallNeighbours(g, wall).filter(v => s.c[v] === 1).length === count);
      return {solved, conflicts, satisfied, progress: lit.size / n};
    },
    marks: s => s.c.flatMap((v, i) => (v ? [i] : [])),
    assume,
    markFocus: (_s, m) => [{t: 'cell', id: g.white[m]}],
    realize: d => [{type: d.value === 1 ? 'tap' : 'mark', id: d.variable}],
    describe(d) {
      const c = csp.constraints[d.constraint], v = d.variable;
      const target: Focus[] = [{t: 'cell', id: g.white[v]}];
      const light = d.value === 1;
      return {focus: c.focus, targets: target, text: c.label,
        detail: light ? `${c.label} Given what is already settled, only this pane can hold the light.` : `${c.label} Given what is already settled, this pane must stay dark: a light here would break the rule.`};
    },
  };
}
