// X04 Glassmesteren: cut the glass along the joints into connected pieces. Every piece holds exactly one
// numbered pane, and the number is the size of the piece. The player draws and removes borders on the joints
// between panes; finished candidate shapes are never offered as choices (they exist only inside the hint solver).
import {tuples, type Csp, type Constraint, type Focus} from './csp';
import type {Adapter, Action, Check} from './types';

export interface X04Model { w: number; h: number; anchors: [number, number][]; sizes: number[] }
export interface X04State { e: number[] } // per joint: 0 open, 1 border, 2 marked joined

export interface X04Geometry { w: number; h: number; hCount: number; edges: [number, number][]; anchorCell: number[]; sizes: number[]; shapes: number[][][] }
export function x04Geometry(m: X04Model): X04Geometry {
  const {w, h} = m, edges: [number, number][] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w - 1; x++) edges.push([y * w + x, y * w + x + 1]);
  const hCount = edges.length;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) edges.push([y * w + x, (y + 1) * w + x]);
  const anchorCell = m.anchors.map(([x, y]) => y * w + x);
  const nbr = (c: number): number[] => { const x = c % w, y = (c / w) | 0, o: number[] = []; if (x > 0) o.push(c - 1); if (x < w - 1) o.push(c + 1); if (y > 0) o.push(c - w); if (y < h - 1) o.push(c + w); return o; };
  const shapes = anchorCell.map((a, i) => {
    const others = new Set(anchorCell.filter((_, k) => k !== i));
    let layer = new Map<string, number[]>([[String(a), [a]]]);
    for (let k = 1; k < m.sizes[i]; k++) {
      const next = new Map<string, number[]>();
      for (const sh of layer.values()) for (const c of sh) for (const q of nbr(c)) if (!sh.includes(q) && !others.has(q)) { const t = [...sh, q].sort((x, y) => x - y); next.set(t.join(','), t); }
      layer = next;
    }
    return [...layer.values()].sort((x, y) => (x.join(',') < y.join(',') ? -1 : 1));
  });
  return {w, h, hCount, edges, anchorCell, sizes: m.sizes, shapes};
}

export interface X04Pieces { comp: number[]; comps: number[][]; closed: boolean[]; redundant: number[]; bad: Set<number>; good: Set<number> }
export function x04Pieces(g: X04Geometry, s: X04State): X04Pieces {
  const n = g.w * g.h, comp = Array(n).fill(-1), adj: number[][] = Array.from({length: n}, () => []);
  g.edges.forEach(([a, b], i) => { if (s.e[i] !== 1) { adj[a].push(b); adj[b].push(a); } });
  const comps: number[][] = [];
  for (let i = 0; i < n; i++) if (comp[i] < 0) { const id = comps.length, st = [i], list: number[] = []; comp[i] = id; while (st.length) { const a = st.pop() as number; list.push(a); for (const b of adj[a]) if (comp[b] < 0) { comp[b] = id; st.push(b); } } comps.push(list); }
  const redundant = g.edges.flatMap(([a, b], i) => (s.e[i] === 1 && comp[a] === comp[b] ? [i] : []));
  const bad = new Set<number>(), good = new Set<number>(), closed = comps.map(() => true);
  // Definite errors only: a piece with no number, or a fenced-in piece already smaller than its number.
  // Pieces that are still too big or still hold two numbers are simply unfinished, not wrong.
  comps.forEach((list, id) => {
    const anchors = g.anchorCell.map((c, i) => (comp[c] === id ? i : -1)).filter(i => i >= 0);
    if (anchors.length === 0 || (anchors.length === 1 && list.length < g.sizes[anchors[0]])) list.forEach(c => bad.add(c));
    else if (anchors.length === 1 && list.length === g.sizes[anchors[0]]) list.forEach(c => good.add(c));
  });
  return {comp, comps, closed, redundant, bad, good};
}
export const boundary = (g: X04Geometry, shape: number[]): number[] => g.edges.flatMap(([a, b], i) => (shape.includes(a) !== shape.includes(b) ? [i] : []));

export function x04(model: X04Model): Adapter<X04State> & {geo: X04Geometry} {
  const g = x04Geometry(model), n = g.w * g.h, k = g.anchorCell.length;
  const domains = g.shapes.map(s => s.map((_, i) => i));
  const cell = (c: number): Focus => ({t: 'cell', id: c});
  const constraints: Constraint[] = [];
  for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) constraints.push({vars: [a, b], allowed: tuples(domains, [a, b], t => !g.shapes[a][t[0]].some(c => g.shapes[b][t[1]].includes(c))), label: 'Two pieces cannot share a pane.', focus: [cell(g.anchorCell[a]), cell(g.anchorCell[b])]});
  for (let c = 0; c < n; c++) {
    const vs = g.shapes.flatMap((sh, i) => (sh.some(x => x.includes(c)) ? [i] : []));
    constraints.push({vars: vs, allowed: tuples(domains, vs, t => t.filter((x, j) => g.shapes[vs[j]][x].includes(c)).length === 1, t => t.filter((x, j) => g.shapes[vs[j]][x].includes(c)).length <= 1), label: 'Every pane belongs to exactly one piece.', focus: [cell(c)]});
  }
  const csp: Csp = {domains, constraints};
  return {
    geo: g, csp,
    init: () => ({e: Array(g.edges.length).fill(0)}),
    act(s, a: Action) {
      if (a.id < 0 || a.id >= g.edges.length) return null;
      const want = a.type === 'tap' ? 1 : a.type === 'mark' ? 2 : 0;
      if (!want) return null;
      const e = [...s.e]; e[a.id] = e[a.id] === want ? 0 : want; return {e};
    },
    check(s): Check {
      const p = x04Pieces(g, s), conflicts: Focus[] = [], satisfied: Focus[] = [];
      p.bad.forEach(c => conflicts.push(cell(c)));
      p.good.forEach(c => satisfied.push(cell(c)));
      const solved = p.comps.every((list, id) => { const an = g.anchorCell.map((c, i) => (p.comp[c] === id ? i : -1)).filter(i => i >= 0); return an.length === 1 && list.length === g.sizes[an[0]]; }) && !p.redundant.length;
      return {solved, conflicts, satisfied, progress: p.good.size / n};
    },
    marks: s => s.e.flatMap((v, i) => (v ? [i] : [])),
    assume(s, ms) {
      return g.shapes.map(shapes => {
        const ok = shapes.map((sh, i) => i).filter(i => ms.every(e => {
          const [a, b] = g.edges[e], ia = shapes[i].includes(a), ib = shapes[i].includes(b);
          return s.e[e] === 1 ? !(ia && ib) : (ia === ib);
        }));
        return ok.length === shapes.length ? null : ok;
      });
    },
    markFocus: (_s, m) => [{t: 'edge', id: m}],
    pending: s => (v, val) => boundary(g, g.shapes[v][val]).some(e => s.e[e] !== 1),
    realize(d, s) { const e = boundary(g, g.shapes[d.variable][d.value]).filter(i => s.e[i] !== 1)[0]; return e == null ? [] : [{type: 'tap', id: e}]; },
    describe(d, s) {
      const c = d.constraint >= 0 ? csp.constraints[d.constraint] : null, sh = g.shapes[d.variable][d.value];
      const missing = boundary(g, sh).filter(e => s.e[e] !== 1);
      const target: Focus[] = missing.slice(0, 1).map(e => ({t: 'edge', id: e}));
      const size = g.sizes[d.variable];
      const why = c ? c.label : 'The borders you drew leave one possible shape.';
      return {focus: c ? c.focus : [cell(g.anchorCell[d.variable])], targets: target, text: why,
        detail: `${why} The piece holding the ${size} can only be this shape, so a border belongs on this joint.`};
    },
  };
}
