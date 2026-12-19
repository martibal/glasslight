#!/usr/bin/env node
// Writes public/legacy/js/economy.js from src/economy/config.json, the single source of the economy.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(readFileSync(join(root, 'src/economy/config.json'), 'utf8'));
mkdirSync(join(root, 'public/legacy/js'), { recursive: true });
writeFileSync(
  join(root, 'public/legacy/js/economy.js'),
  '/* Generated from src/economy/config.json by scripts/gen-economy.mjs. Do not edit. */\nwindow.GLEconomy=Object.freeze(' + JSON.stringify(config) + ');\n',
);
console.log('economy.js written, version ' + config.version);
