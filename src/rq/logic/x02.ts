// X02 Relay / Glass Weave: turn panes (rotatable port masks N=1 E=2 S=4 W=8) so every port meets a port,
// no port opens off the board, and all panes form one connected network from the flame with no loop.
// Hints use local port matching only (no global network reasoning). Connectivity is part of the win check.
import {tuples, type Csp, type Constraint, type Focus} from './csp';
import type {Adapter, Action, Check} from './types';

export interface X02Model { w: number; h: number; masks: number[]; source: number }
export interface X02State { o: number[]; lock: number[] }
export const DIRS: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const rot = (m: number): number => ((m << 1) & 15) | (m >> 3);
export const orientations = (m: number): number[] => { const a = new Set<number>(); for (let i = 0; i < 4; i++) { a.add(m); m = rot(m); } return [...a].sort((x, y) => x - y); };
const NAMES = ['north', 'east', 'south', 'west'];
export const portNames = (m: number): string => NAMES.filter((_, d) => m & (1 << d)).join(' + ') || 'none';

export interface X02Net { matched: Set<number>; powered: Set<number>; mismatches: string[]; leaks: number[]; cycles: string[]; edges: number }
export function x02Net(m: X02Model, s: X02State): X02Net {
  const {w, h} = m, n = w * h, mismatches: string[] = [], leaks: number[] = [], matched = new Set<number>();
  const adj: number[][] = Array.from({length: n}, () => []);
  for (let i = 0; i < n; i++) {
    const x = i % w, y = (i / w) | 0;
    DIRS.forEach(([dx, dy], d) => {
      const nx = x + dx, ny = y + dy, open = !!(s.o[i] & (1 << d));
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) { if (open) leaks.push(i); return; }
      const j = ny * w + nx, back = !!(s.o[j] & (1 << ((d + 2) % 4)));
      if (open && back) { adj[i].push(j); if (i < j) matched.add(i * 1000 + j); }
    });
  }
  // Each touching pair is checked once: a port that is open on one side only is a mismatch.
  for (let i = 0; i < n; i++) for (const j of [i + 1, i + w]) {
    if (j >= n || (j === i + 1 && (i % w) === w - 1)) continue;
    const d = j === i + 1 ? 1 : 2, a = !!(s.o[i] & (1 << d)), b = !!(s.o[j] & (1 << ((d + 2) % 4)));
    if (a !== b) mismatches.push(`${i}|${j}`);
  }
  const powered = new Set<number>([m.source]), stack = [m.source], cycles: string[] = [], parent = new Map<number, number>([[m.source, -1]]);
  while (stack.length) {
    const a = stack.pop() as number;
    for (const b of adj[a]) {
      if (!powered.has(b)) { powered.add(b); parent.set(b, a); stack.push(b); }
      else if (parent.get(a) !== b && a < b) cycles.push(`${a}|${b}`);
    }
  }
  const edges = adj.reduce((t, a) => t + a.length, 0) / 2;
  return {matched, powered, mismatches, leaks, cycles, edges};
}

export function x02(model: X02Model): Adapter<X02State> {
  const {w, h} = model, n = w * h, doms = model.masks.map(orientations);
  const tile = (i: number): Focus => ({t: 'tile', id: i});
  const constraints: Constraint[] = [];
  for (let i = 0; i < n; i++) {
    const x = i % w, y = (i / w) | 0;
    DIRS.forEach(([dx, dy], d) => {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) constraints.push({vars: [i], allowed: tuples(doms, [i], t => !(t[0] & (1 << d))), label: 'No port may open off the edge of the lantern.', focus: [tile(i)]});
      else { const j = ny * w + nx; if (i < j) constraints.push({vars: [i, j], allowed: tuples(doms, [i, j], t => !!(t[0] & (1 << d)) === !!(t[1] & (1 << ((d + 2) % 4)))), label: 'Where two panes touch, either both open towards each other or neither does.', focus: [tile(i), tile(j)]}); }
    });
  }
  const csp: Csp = {domains: doms, constraints};
  const marks = (s: X02State) => s.lock.flatMap((v, i) => (v ? [i] : []));
  return {
    csp,
    init: () => ({o: [...model.masks], lock: Array(n).fill(0)}),
    act(s, a: Action) {
      if (a.id < 0 || a.id >= n) return null;
      if (a.type === 'lock') { const lock = [...s.lock]; lock[a.id] = lock[a.id] ? 0 : 1; return {o: s.o, lock}; }
      if (a.type !== 'rotate' || s.lock[a.id]) return null;
      const next = rot(s.o[a.id]);
      if (next === s.o[a.id]) return null;
      const o = [...s.o]; o[a.id] = next; return {o, lock: s.lock};
    },
    check(s): Check {
      const net = x02Net(model, s), conflicts: Focus[] = [], satisfied: Focus[] = [];
      // Open ends are normal while turning; only locked panes (the player's certain ones) make a definite conflict.
      for (const k of net.mismatches) { const [a, b] = k.split('|').map(Number); if (s.lock[a] && s.lock[b]) conflicts.push(tile(a), tile(b)); }
      for (const i of net.leaks) if (s.lock[i]) conflicts.push(tile(i));
      for (const k of net.cycles) { const [a, b] = k.split('|').map(Number); conflicts.push(tile(a), tile(b)); }
      net.powered.forEach(i => satisfied.push(tile(i)));
      const solved = !net.mismatches.length && !net.leaks.length && !net.cycles.length && net.powered.size === n && net.edges === n - 1;
      return {solved, conflicts, satisfied, progress: Math.min(1, (net.matched.size + 0) / Math.max(1, n - 1)) * (net.mismatches.length || net.leaks.length ? .6 : 1)};
    },
    marks,
    assume: (s, ms) => s.o.map((v, i) => (ms.includes(i) ? v : null)),
    markFocus: (_s, m) => [tile(m)],
    pending: s => (v, val) => !s.lock[v] && s.o[v] !== val,
    realize(d, s) { const acts: Action[] = []; let m = s.o[d.variable]; while (m !== d.value && acts.length < 4) { acts.push({type: 'rotate', id: d.variable}); m = rot(m); } return acts; },
    describe(d, s) {
      const c = csp.constraints[d.constraint], i = d.variable;
      const forced = d.value;
      return {focus: c.focus, targets: [tile(i)], text: c.label,
        detail: `${c.label} With the panes you have locked, this pane can only open ${portNames(forced)}.${s.o[i] === forced ? '' : ' Turn it until its ports show exactly that.'}`};
    },
  };
}
