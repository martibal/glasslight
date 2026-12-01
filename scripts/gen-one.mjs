// Generates one board from a JSON recipe (argv[2]) and prints it as JSON. Used by build-path.mjs,
// which runs it in a child process so a slow recipe can be timed out and simplified.
import {generatePuzzle, hashSeed, createTopology, solutionCells} from '../src/engine/index.js';
const r = JSON.parse(process.argv[2]);
const avoid = new Set(r.avoid || []);
let a = null;
for (let i = 0; i < 400 && !a; i++) {
  a = generatePuzzle(r.k, r.n, hashSeed(r.seed + '|' + i), {open: r.open, wrap: r.wrap, minL: r.minL, maxL: r.maxL, crystals: r.crystals || 0, pairs: r.pairs || 0, prisms: r.prisms || 0, stars: r.stars || 0});
  // Never reuse a solution already used by an earlier board of the same shape.
  if (a && avoid.has(a.sol.join(','))) a = null;
}
if (!a) process.exit(2);
const out = {k: a.k, n: a.n, reg: a.reg, sol: a.sol, cons: a.cons.map(c => c.type === 'crystal' ? {type: 'crystal', at: c.at, count: c.count} : {type: c.type, cells: c.cells, count: c.count})};
if (r.givens) {
  const cells = solutionCells(createTopology(a.k, a.n, !!r.open), a.sol), given = [];
  for (let i = 0; given.length < r.givens && i < cells.length * 3; i++) { const c = cells[(i * 7) % cells.length]; if (!given.includes(c)) given.push(c); }
  out.given = given.sort((x, y) => x - y);
}
process.stdout.write(JSON.stringify(out));
