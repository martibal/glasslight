// Exports per-board structure and solver difficulty for tuning the learning curve.
// Run: node scripts/export-board-data.mjs   (writes docs/data/board-difficulty.csv)
import {writeFileSync, mkdirSync} from 'node:fs';
import {PATH} from '../src/levels/path.js';
import {createTopology, solveDeductively} from '../src/engine/index.js';

// Regions whose cells lie on more than one face: the only place faces share a deduction through regions.
function crossFace(t, p) {
  const faces = new Map();
  p.reg.forEach((g, c) => { if (g >= 0) (faces.get(g) || faces.set(g, new Set()).get(g)).add(t.face(c)); });
  return [...faces.values()].filter(f => f.size > 1).length;
}

const rows = [['index', 'id', 'name', 'chapter', 'faces', 'size', 'cells', 'regions', 'multi_face','cross_face_regions', 'open', 'wrap', 'givens', 'constraints', 'constraint_types', 'level', 'solver_steps', 'solved_deductively']];
PATH.forEach((p, i) => {
  const t = createTopology(p.k, p.n, !!p.open);
  const cons = p.cons.map(x => x.type === 'crystal' ? {...x, cells: t.nb[x.at].filter(c => p.reg[c] >= 0)} : x);
  const r = solveDeductively(t, p.reg, cons);
  const types = [...new Set(p.cons.map(c => c.type))].sort().join('+');
  rows.push([i + 1, p.id, p.name, p.ch + 1, p.k, p.n, t.N, Math.max(...p.reg) + 1, p.k > 1 ? 1 : 0, crossFace(t, p), p.open ? 1 : 0, p.wrap ? 1 : 0, (p.given || []).length, p.cons.length, types, r.maxL, r.steps, r.solved ? 1 : 0]);
});
mkdirSync(new URL('../docs/data/', import.meta.url), {recursive: true});
writeFileSync(new URL('../docs/data/board-difficulty.csv', import.meta.url), rows.map(r => r.join(',')).join('\n') + '\n');
console.log(`${rows.length - 1} boards written`);
