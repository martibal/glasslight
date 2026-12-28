#!/usr/bin/env node
// CI guard for the patch layer (docs/metodikk-analyse.md 5.2): optimize.mjs must change nothing
// when it runs again, no top-level function may be defined twice by a patch, and every legacy
// script must parse. A later step that moves the text an earlier step looks for makes the earlier
// one patch again; this catches it before it reaches a build.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ALLOWED = new Set(); // file:function pairs that are allowed twice (none)
const root = new URL('../..', import.meta.url).pathname;
const dir = join(root, 'public/legacy/js');
const snap = () => Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => [f, createHash('sha256').update(readFileSync(join(dir, f))).digest('hex')]));
const before = snap();
execFileSync('node', [join(root, 'scripts/legacy/optimize.mjs')], { stdio: 'pipe' });
const after = snap();
const problems = [];
for (const f of Object.keys(before)) if (before[f] !== after[f]) problems.push(f + ': a second run of optimize.mjs changed it');
// functions the patches add (gl…): a second definition means a step patched twice
for (const f of Object.keys(after)) {
  const s = readFileSync(join(dir, f), 'utf8');
  const seen = new Map();
  for (const m of s.matchAll(/function (gl[A-Za-z0-9_]+)\(/g)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
  // glDailyResumable was added twice before step 28 removed the copy; any repeat now is new
  for (const [name, n] of seen) if (n > 1 && !ALLOWED.has(f + ':' + name)) problems.push(f + ': function ' + name + ' is defined ' + n + ' times');
  try {
    execFileSync('node', ['--check', join(dir, f)], { stdio: 'pipe' });
  } catch (e) {
    problems.push(f + ': does not parse: ' + String(e.stderr || e.message).split('\n').find((l) => /Error/.test(l)));
  }
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('patch layer: idempotent, no repeated functions, every script parses');
