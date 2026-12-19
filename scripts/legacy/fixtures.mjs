#!/usr/bin/env node
// Copies the reward table and time budgets out of the legacy code into tests/fixtures/economy.json,
// so the TypeScript economy engine is tested against exactly what the game pays today.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dir = join(root, 'public/legacy/js');
const js = readdirSync(dir).filter((f) => f !== 'economy.js').map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
function objectAfter(marker) {
  const at = js.indexOf(marker);
  if (at < 0) throw new Error('missing ' + marker);
  const s = js.indexOf('{', at + marker.length - 1);
  let depth = 0;
  for (let i = s; i < js.length; i++) {
    if (js[i] === '{') depth++;
    else if (js[i] === '}' && --depth === 0) return JSON.parse(js.slice(s, i + 1));
  }
  throw new Error('unterminated ' + marker);
}
const awards = objectAfter('const awards27=');
const journey = js.indexOf('const GL30Journey=(()=>{');
const seconds = (() => {
  const at = js.indexOf('seconds=', journey);
  const s = js.indexOf('{', at);
  return JSON.parse(js.slice(s, js.indexOf('}', s) + 1));
})();
mkdirSync(join(root, 'tests/fixtures'), { recursive: true });
writeFileSync(join(root, 'tests/fixtures/economy.json'), JSON.stringify({ awards, seconds }) + '\n');
console.log('fixtures: ' + Object.keys(awards).length + ' rewards, ' + Object.keys(seconds).length + ' budgets');
