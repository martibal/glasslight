#!/usr/bin/env node
// Runs one browser test group from scripts/ci/test-groups.json (CI): node scripts/ci/test-group.mjs <name>
// With "matrix" instead of a name it prints the group names as JSON, for the workflow matrix.
// The group "rest" runs every spec file that no other group names, so a new file is never skipped.
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const { groups } = JSON.parse(readFileSync('scripts/ci/test-groups.json', 'utf8'));
const arg = process.argv[2];
if (arg === 'matrix') {
  process.stdout.write(JSON.stringify(groups.map((g) => g.name)));
  process.exit(0);
}
const all = readdirSync('tests/browser').filter((f) => f.endsWith('.spec.ts'));
const named = new Set(groups.flatMap((g) => [...g.files, ...(g.also || [])]));
for (const f of named) if (!all.includes(f)) throw new Error('scripts/ci/test-groups.json names a missing file: ' + f);
const g = groups.find((x) => x.name === arg);
if (!g) throw new Error('no test group ' + arg);
const run = (files, extra = []) => {
  if (!files.length) return 0;
  const r = spawnSync('npx', ['playwright', 'test', ...files.map((f) => 'tests/browser/' + f), ...extra], { stdio: 'inherit' });
  return r.status ?? 1;
};
let status = 0;
if (g.name === 'rest') status = run(all.filter((f) => !named.has(f)));
else if (g.shard) {
  const a = run(g.files, ['--fully-parallel', '--shard=' + g.shard]);
  const b = run(g.also || []);
  status = a || b;
}
else status = run(g.files);
process.exit(status);
