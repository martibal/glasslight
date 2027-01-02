// T4.4 for the geometry boards: runs the game's own rule (function blocked in 117.js) for one
// board of each geometry family and light count, with one light at a time, and prints which
// cells it rules out. tools/validate/boards.py compares that with its own model.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../public/legacy/js/117.js', import.meta.url), 'utf8');
const a = src.indexOf('function blocked(b,on,i){');
const end = src.indexOf('\nconst offset=', a);
if (a < 0 || end < 0) throw new Error('117.js: function blocked not found');
const blocked = new Function(src.slice(a, end) + '\nreturn blocked;')();
const head = "bank=JSON.parse('";
const s = src.indexOf(head) + head.length;
const bank = JSON.parse(src.slice(s, src.indexOf("')", s)));
const out = [];
const seen = new Set();
bank.forEach((b, idx) => {
  const kind = b.f + ':' + b.k;
  if (seen.has(kind)) return;
  seen.add(kind);
  const N = b.n * b.n;
  const rows = [];
  for (let i = 0; i < N; i++) {
    const r = [];
    for (let j = 0; j < N; j++) if (j !== i && blocked(b, [i], j)) r.push(j);
    rows.push(r);
  }
  out.push({ idx, f: b.f, k: b.k, blocked: rows });
});
process.stdout.write(JSON.stringify(out));
