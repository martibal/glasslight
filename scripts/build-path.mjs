// Builds the campaign path: 300 boards in six chapters of 50, from 4×4 window panes to
// six-sided lanterns with every mechanic. Each new mechanic is first met on a flat pane.
// Run: node scripts/build-path.mjs   (writes src/levels/path.js; takes several minutes)
import {spawn} from 'node:child_process';
import {writeFileSync} from 'node:fs';

const pane = n => ({k: 1, n, open: true, wrap: false});
const framed = (k, n) => ({k, n, open: true, wrap: false});
const joined = (k, n, wrap = false) => ({k, n, open: false, wrap});
// [count, shape, {minL,maxL,crystals,pairs,prisms,stars,givens:[...]}]
const CHAPTERS = [
  [ // The Quay: a few small panes, the first lantern by board 13, then lanterns with the odd bigger pane as a breather
    [3, pane(4), {maxL: 2, givens: [2, 1, 0]}],
    [5, pane(5), {maxL: 2, givens: [1, 0]}],
    [4, pane(6), {maxL: 2}],
    [4, framed(3, 5), {maxL: 2, givens: [4, 2, 0, 0]}],
    [1, pane(6), {maxL: 3}],
    [4, framed(3, 5), {maxL: 2}],
    [1, pane(7), {maxL: 2}],
    [4, framed(4, 5), {maxL: 2}],
    [1, pane(6), {maxL: 3}],
    [4, framed(3, 5), {maxL: 3}],
    [1, pane(7), {maxL: 2}],
    [4, framed(4, 5), {maxL: 3}],
    [1, pane(7), {maxL: 3}],
    [4, framed(5, 5), {maxL: 3}],
    [1, pane(6), {maxL: 3}],
    [4, framed(4, 5), {maxL: 3}],
    [4, framed(5, 5), {maxL: 3}],
  ],
  [ // Crystal Lane: crystals, bigger panes, more sides
    [6, pane(6), {maxL: 3, crystals: 1}], [8, pane(6), {maxL: 3, crystals: 2}],
    [8, framed(3, 6), {maxL: 3}], [8, framed(3, 5), {maxL: 3, crystals: 1}],
    [8, framed(4, 5), {maxL: 3, crystals: 1}], [6, pane(7), {maxL: 3, crystals: 2}],
    [6, framed(5, 5), {maxL: 3}],
  ],
  [ // Moon Steps: sides that touch at the corners, wrapping regions, pairs
    [10, joined(3, 5), {maxL: 3}], [10, joined(4, 5), {maxL: 3}],
    [10, joined(4, 5, true), {maxL: 3}], [10, joined(5, 5, true), {maxL: 4, crystals: 1}],
    [10, joined(4, 5, true), {maxL: 3, pairs: 1}],
  ],
  [ // Prism Row
    [8, pane(6), {maxL: 3, prisms: 1}], [12, joined(4, 5, true), {maxL: 4, prisms: 1}],
    [10, joined(5, 5, true), {maxL: 4, prisms: 2, crystals: 1}], [10, joined(6, 5, true), {maxL: 4, pairs: 2}],
    [10, joined(6, 5, true), {maxL: 5, prisms: 2}],
  ],
  [ // Star Hill
    [8, pane(6), {maxL: 3, stars: 1}], [12, joined(4, 5, true), {maxL: 4, stars: 1}],
    [10, joined(5, 5, true), {maxL: 4, stars: 1, prisms: 1}], [10, joined(6, 5, true), {maxL: 5, stars: 2, crystals: 1}],
    [10, pane(8), {maxL: 4, crystals: 1, prisms: 1, stars: 1}],
  ],
  [ // The Lighthouse: everything together
    [10, joined(6, 5, true), {maxL: 5, crystals: 1, prisms: 1}], [10, joined(4, 6, true), {maxL: 5, crystals: 1, pairs: 1}],
    [10, joined(5, 5, true), {maxL: 5, stars: 1, prisms: 1, crystals: 1}], [10, joined(6, 5, true), {maxL: 5, prisms: 1, pairs: 1, crystals: 1}],
    [10, joined(6, 5, true), {maxL: 5, crystals: 1, pairs: 1, prisms: 1, stars: 1}],
  ],
];
const WORDS = [
  ['Amber', 'Candle', 'Dawn', 'Harbour', 'Wick', 'Ember', 'Gull', 'Tide', 'Rope', 'Sail'],
  ['Quartz', 'Geode', 'Facet', 'Frost', 'Shard', 'Beryl', 'Opal', 'Mica', 'Salt', 'Glint'],
  ['Moon', 'Umbra', 'Dusk', 'Nadir', 'Eclipse', 'Tidepool', 'Silver', 'Night', 'Owl', 'Hush'],
  ['Prism', 'Iris', 'Spectrum', 'Chroma', 'Ray', 'Rainbow', 'Lens', 'Veil', 'Hue', 'Arc'],
  ['Star', 'Lyra', 'Orion', 'Comet', 'Draco', 'Vega', 'Polaris', 'Nova', 'Halo', 'Cygnus'],
  ['Beacon', 'Nave', 'Choir', 'Rosette', 'Spire', 'Vault', 'Lantern', 'Keeper', 'Crown', 'Aurora'],
];
const TAILS = ['Light', 'Glass', 'Pane', 'Glow', 'Spark', 'Flame', 'Gleam', 'Window', 'Mirror', 'Flicker'];

const jobs = [];
CHAPTERS.forEach((segs, ch) => {
  let i = 0;
  for (const [count, shape, opts] of segs) for (let j = 0; j < count; j++, i++) {
    const idx = jobs.length + 1, id = 'l' + String(idx).padStart(3, '0');
    const w = WORDS[ch], name = w[(i * 7 + ch) % w.length] + ' ' + TAILS[(i * 3 + Math.floor(i / 10)) % TAILS.length];
    jobs.push({id, name, ch, recipe: {...shape, minL: 1, maxL: opts.maxL, crystals: opts.crystals, pairs: opts.pairs, prisms: opts.prisms, stars: opts.stars, givens: opts.givens ? opts.givens[j] || 0 : 0, seed: 'path|' + id}});
  }
});

/** Simpler versions of a recipe to fall back on if it is slow: lower difficulty, then fewer extras. */
function fallbacks(r) {
  const out = [r];
  if (r.maxL > 2) out.push({...r, maxL: r.maxL - 1});
  for (const key of ['stars', 'pairs', 'prisms', 'crystals']) if (r[key]) out.push({...out[out.length - 1], [key]: r[key] - 1});
  out.push({...r, seed: r.seed + '|b', maxL: Math.max(2, r.maxL - 1)});
  out.push({...r, seed: r.seed + '|c', maxL: r.maxL + 1}); // last resort: a notch harder rather than nothing
  return out;
}
function runOne(recipe, ms) {
  return new Promise(resolve => {
    const p = spawn(process.execPath, [new URL('./gen-one.mjs', import.meta.url).pathname, JSON.stringify(recipe)]);
    let out = '';
    const timer = setTimeout(() => p.kill('SIGKILL'), ms);
    p.stdout.on('data', d => (out += d));
    p.on('close', code => { clearTimeout(timer); resolve(code === 0 && out ? JSON.parse(out) : null); });
  });
}
// Usage: node scripts/build-path.mjs [--only=0,1]   (other chapters are kept from the existing
// file, except boards whose solution repeats an earlier board of the same shape)
const only = (process.argv.find(x => x.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean).map(Number);
let existing = [];
if (only.length) existing = (await import('../src/levels/path.js?' + Date.now())).PATH;
const results = [], used = new Map(); // shape -> solutions already used
const shapeOf = b => b.k + 'x' + b.n + (b.open ? 'o' : '');
let regenerated = 0;
for (const job of jobs) {
  const keep = only.length && !only.includes(job.ch) && existing.find(b => b.id === job.id);
  const shape = shapeOf(job.recipe), seen = used.get(shape) || new Set();
  let board = null, used_r = null;
  if (keep && !seen.has(keep.sol.join(','))) { board = keep; used_r = null; }
  else {
    for (const r of fallbacks(job.recipe)) {
      board = await runOne({...r, avoid: [...seen]}, 30000);
      if (board) { used_r = r; break; }
    }
    if (!board) for (const r of fallbacks(job.recipe)) { board = await runOne(r, 30000); if (board) { used_r = r; console.log('  repeat allowed for', job.id); break; } }
    if (!board) throw new Error('could not generate ' + job.id);
    regenerated++;
  }
  seen.add(board.sol.join(',')); used.set(shape, seen);
  results.push(used_r ? {id: job.id, name: job.name, ch: job.ch, k: board.k, n: board.n, wrap: !!used_r.wrap, ...(used_r.open ? {open: true} : {}), level: used_r.maxL, reg: board.reg, sol: board.sol, cons: board.cons, ...(board.given ? {given: board.given} : {})} : keep);
  if (results.length % 25 === 0) console.log(results.length + '/' + jobs.length, 'regenerated so far', regenerated);
}
writeFileSync(new URL('../src/levels/path.js', import.meta.url),
  '// Generated by scripts/build-path.mjs: the campaign path of ' + results.length + ' boards.\nexport const PATH = ' + JSON.stringify(results) + ';\n');
console.log('wrote', results.length, 'boards, regenerated', regenerated);
