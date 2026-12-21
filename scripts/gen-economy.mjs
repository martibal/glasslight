#!/usr/bin/env node
// Writes public/legacy/js/economy.js: the economy config (src/economy/config.json) and the engine's
// formulas (src/economy/engine.ts), bundled as a classic script for the legacy game.
import { build } from 'esbuild';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(root, 'src/economy/config.json'), 'utf8'));
mkdirSync(join(root, 'public/legacy/js'), { recursive: true });
await build({
  entryPoints: [join(root, 'src/economy/legacy-entry.ts')],
  outfile: join(root, 'public/legacy/js/economy.js'),
  bundle: true,
  format: 'iife',
  target: 'es2020',
  legalComments: 'none',
  banner: { js: '/* Generated from src/economy by scripts/gen-economy.mjs. Do not edit. */' },
  logLevel: 'warning',
});
console.log('economy.js written, version ' + config.version);
