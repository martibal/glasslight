// D-9: make the stored `level` of every board equal to the technique the deductive solver needs.
// Only the metadata field changes; reg, sol, cons and given are never touched.
// Run: node scripts/fix-levels.mjs [--check]
import {readFileSync, writeFileSync} from 'node:fs';
import {PATH} from '../src/levels/path.js';
import {createTopology, solveDeductively} from '../src/engine/index.js';

export function needed(p) {
  const t = createTopology(p.k, p.n, !!p.open);
  const cons = p.cons.map(x => x.type === 'crystal' ? {...x, cells: t.nb[x.at].filter(i => p.reg[i] >= 0)} : x);
  const r = solveDeductively(t, p.reg, cons);
  return r.maxL;
}

const file = new URL('../src/levels/path.js', import.meta.url);
let text = readFileSync(file, 'utf8');
const before = text;
let changed = 0;
for (const p of PATH) {
  const want = needed(p);
  if (!Number.isInteger(want)) throw new Error(`${p.id}: solver gave no level`);
  if (want === p.level) continue;
  const re = new RegExp(`("id":"${p.id}"[^{}]*?"level":)${p.level}(,)`);
  if (!re.test(text)) throw new Error(`${p.id}: level field not found`);
  text = text.replace(re, `$1${want}$2`);
  changed++;
}
console.log(`${changed} of ${PATH.length} boards corrected`);
if (process.argv.includes('--check')) process.exit(changed ? 1 : 0);
if (text !== before) writeFileSync(file, text);
