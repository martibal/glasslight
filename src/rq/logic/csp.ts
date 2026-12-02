// Finite-domain constraint propagation for RQ-X01. Pure logic: no DOM, no rendering, no storage.
// Constraints are local allowed-tuple tables derived from the rules in the family adapters.
// Nothing in here reads a stored solution: hints are computed from rules plus the player's own marks.

/** A reference to something the player can see: a pane, an edge, a tile, a ring, a wall, a channel, a line. */
export interface Focus { t: 'cell' | 'edge' | 'tile' | 'ring' | 'wall' | 'channel' | 'line' | 'voxel' | 'face'; id: number | string }

export interface Constraint {
  vars: number[];
  allowed: number[][];
  /** Plain-English rule behind this constraint (player-facing). */
  label: string;
  /** What the player should look at to see the constraint. */
  focus: Focus[];
}
export interface Csp { domains: number[][]; constraints: Constraint[] }
/** Per variable: a fixed value, a restricted set of values, or null (open). */
export type Assume = (number | number[] | null)[];
const keep = (a: number | number[] | null, v: number): boolean => a == null || (Array.isArray(a) ? a.includes(v) : a === v);

export interface Step { constraint: number; variable: number; before: number[]; after: number[] }
export interface Propagation { contradiction: boolean; constraint?: number; domains: number[][]; trace: Step[] }

/** Builds the allowed tuples of a constraint by depth-first search with optional partial pruning. */
export function tuples(domains: number[][], vars: number[], ok: (t: number[]) => boolean, prune?: (partial: number[]) => boolean): number[][] {
  const out: number[][] = [], cur: number[] = [];
  const go = (k: number): void => {
    if (k === vars.length) { if (ok(cur)) out.push([...cur]); return; }
    for (const v of domains[vars[k]]) {
      cur.push(v);
      if (!prune || prune(cur)) go(k + 1);
      cur.pop();
    }
  };
  go(0);
  return out;
}

/** Generalised arc consistency. `assume[i]` fixes variable i to a value; null leaves it open. */
export function propagate(csp: Csp, assume: Assume = []): Propagation {
  const d = csp.domains.map((x, i) => x.filter(v => keep(assume[i] ?? null, v)));
  const trace: Step[] = [];
  if (d.some(x => !x.length)) return {contradiction: true, domains: d, trace};
  for (;;) {
    let changed = false;
    for (let j = 0; j < csp.constraints.length; j++) {
      const c = csp.constraints[j];
      const live = c.allowed.filter(t => t.every((x, k) => d[c.vars[k]].includes(x)));
      if (!live.length) return {contradiction: true, constraint: j, domains: d, trace};
      for (let k = 0; k < c.vars.length; k++) {
        const i = c.vars[k], next = d[i].filter(x => live.some(t => t[k] === x));
        if (next.length < d[i].length) { trace.push({constraint: j, variable: i, before: d[i], after: next}); d[i] = next; changed = true; }
      }
    }
    if (!changed) return {contradiction: false, domains: d, trace};
  }
}

/** Counts solutions (up to `limit`) by search with propagation at every node. */
export function countSolutions(csp: Csp, limit = 2, assume: Assume = []): {count: number; first: number[] | null} {
  let count = 0, first: number[] | null = null;
  const go = (a: Assume): void => {
    if (count >= limit) return;
    const p = propagate(csp, a);
    if (p.contradiction) return;
    const open = p.domains.findIndex(x => x.length > 1);
    if (open < 0) { count++; first ??= p.domains.map(x => x[0]); return; }
    for (const v of p.domains[open]) { const b = p.domains.map((x, i) => (x.length === 1 ? x[0] : null)); b[open] = v; go(b); }
  };
  go(assume);
  return {count, first};
}

/**
 * Smallest set of the player's marks that cannot all be right (deletion-based; deterministic).
 * `marks` are mark ids; `toAssume` turns any subset of them into assumptions.
 */
export function minimalConflict(csp: Csp, marks: number[], toAssume: (subset: number[]) => Assume): number[] {
  if (!propagate(csp, toAssume(marks)).contradiction) return [];
  let set = [...marks];
  for (const m of marks) {
    const without = set.filter(x => x !== m);
    if (propagate(csp, toAssume(without)).contradiction) set = without;
  }
  return set;
}

const isSet = (a: number | number[] | null | undefined): boolean => typeof a === 'number';

export interface Deduction { constraint: number; variable: number; value: number; before: number[]; remaining: number[] }

/**
 * The first logical step that settles a part the player has not realised yet, in the order the reasoning runs.
 * `pending(variable, value)` says whether the player has already realised that value (default: the variable is
 * not fixed by a plain mark). Returns null when nothing is forced from the current marks.
 * `constraint` is -1 when the player's own marks already leave only one possibility.
 */
export function nextDeduction(csp: Csp, assume: Assume, pending?: (variable: number, value: number) => boolean): Deduction | null {
  const p = propagate(csp, assume);
  if (p.contradiction) return null;
  const open = (v: number, val: number): boolean => (pending ? pending(v, val) : !isSet(assume[v]));
  for (const s of p.trace) if (s.after.length === 1 && open(s.variable, s.after[0])) return {constraint: s.constraint, variable: s.variable, value: s.after[0], before: s.before, remaining: s.after};
  for (let i = 0; i < p.domains.length; i++) {
    if (p.domains[i].length !== 1 || !open(i, p.domains[i][0])) continue;
    const c = assume[i] == null ? csp.constraints.findIndex(x => x.vars.includes(i)) : -1;
    return {constraint: c, variable: i, value: p.domains[i][0], before: csp.domains[i], remaining: p.domains[i]};
  }
  return null;
}
