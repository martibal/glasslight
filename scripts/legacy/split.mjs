#!/usr/bin/env node
// Split a single-file Glasslight build (a "CP" HTML) into the repository layout.
//
//   node scripts/legacy/split.mjs path/to/Glasslight_CPxx.html
//
// Output (all regenerated, never edited by hand):
//   index.html                  the page markup, with external script and style tags in the original order
//   public/legacy/js/*.js       every inline classic script, in load order
//   public/legacy/css/*.css     every inline style block, in load order
//   public/legacy/data/*.js     very large data constants hoisted out of the scripts
//   public/media/*             every embedded data URI (images, fonts) as a real file
//   src/economy/config.json     the economy engine configuration (window.GLEconomy)
//   legacy-manifest.json        what was split, with sizes and hashes
//
// The browser semantics are kept: classic scripts still run in the same order and share one global
// scope, styles keep their cascade order, and assets are fetched by URL instead of decoded from text.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const input = process.argv[2];
if (!input) {
  console.error('Usage: node scripts/legacy/split.mjs <Glasslight_CPxx.html>');
  process.exit(1);
}

const html = readFileSync(input, 'utf8');
const MIN_ASSET = 1024; // smaller data URIs stay inline
const HOIST = 1_000_000; // data constants larger than this get their own file
const EXT = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'font/ttf': 'ttf', 'font/woff2': 'woff2', 'font/woff': 'woff', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav' };

for (const d of ['public/legacy', 'public/media']) rmSync(join(root, d), { recursive: true, force: true });
for (const d of ['public/legacy/js', 'public/legacy/css', 'public/legacy/data', 'public/media', 'src/economy']) mkdirSync(join(root, d), { recursive: true });

const assets = new Map();
const sha = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);

// Replace every large data URI with a file. `prefix` is the path from the place the text is
// evaluated in to the site root: '' for the document, '../../' for a stylesheet in legacy/css.
function extractAssets(text, prefix) {
  return text.replace(/data:([a-zA-Z0-9.+/-]+);base64,([A-Za-z0-9+/=]+)/g, (all, mime, data) => {
    if (data.length < MIN_ASSET || !EXT[mime]) return all;
    const name = sha(data) + '.' + EXT[mime];
    if (!assets.has(name)) {
      writeFileSync(join(root, 'public/media', name), Buffer.from(data, 'base64'));
      assets.set(name, { mime, bytes: Math.floor((data.length * 3) / 4) });
    }
    return prefix + 'media/' + name;
  });
}

// Scan a JSON-like literal from `start` (pointing at [ or {) and return the index after it.
function literalEnd(s, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  throw new Error('Unterminated literal at ' + start);
}

// Hoist `const NAME=<huge literal>;` into its own classic script that loads first.
function hoistData(js, out) {
  const re = /(^|[;\n}])\s*const\s+([A-Za-z_$][\w$]*)\s*=\s*(?=[[{])/g;
  const cuts = [];
  for (let m; (m = re.exec(js)); ) {
    const start = m.index + m[0].length;
    let end;
    try {
      end = literalEnd(js, start);
    } catch {
      continue; // code, not data: leave it in place
    }
    if (end - start < HOIST) continue;
    const semi = js[end] === ';' ? end + 1 : end;
    cuts.push({ name: m[2], from: m.index + m[1].length, to: semi, start, end });
    re.lastIndex = end;
  }
  for (const c of cuts.reverse()) {
    out.push({ name: c.name, code: 'const ' + c.name + '=' + js.slice(c.start, c.end) + ';\n' });
    js = js.slice(0, c.from) + '/* ' + c.name + ' lives in public/legacy/data/' + c.name + '.js */' + js.slice(c.to);
  }
  return js;
}

// Pull the economy configuration out as JSON so code and tests share one source.
let economy = null;
function extractEconomy(js) {
  const key = 'window.GLEconomy=';
  const at = js.indexOf(key);
  if (at < 0) return js;
  const start = at + key.length;
  const end = literalEnd(js, start);
  economy = JSON.parse(js.slice(start, end));
  const semi = js[end] === ';' ? end + 1 : end;
  return js.slice(0, at) + '/* window.GLEconomy is defined by legacy/js/economy.js, generated from src/economy/config.json */' + js.slice(semi);
}

// Walk the document in HTML context. Script and style content runs to the first closing tag,
// exactly as the browser tokenizer does, so '<script' text inside JavaScript is never mistaken
// for a tag.
const parts = [];
const manifest = { source: input.split('/').pop(), scripts: [], styles: [], data: [], assets: 0 };
let pos = 0;
let n = 0;
const lower = html.toLowerCase();
while (pos < html.length) {
  const nextScript = lower.indexOf('<script', pos);
  const nextStyle = lower.indexOf('<style', pos);
  const nextComment = lower.indexOf('<!--', pos);
  const cands = [nextScript, nextStyle, nextComment].filter((x) => x >= 0);
  if (!cands.length) {
    parts.push(extractAssets(html.slice(pos), ''));
    break;
  }
  const at = Math.min(...cands);
  parts.push(extractAssets(html.slice(pos, at), ''));
  if (at === nextComment) {
    const end = html.indexOf('-->', at) + 3;
    parts.push(html.slice(at, end));
    pos = end;
    continue;
  }
  const isScript = at === nextScript;
  const tagEnd = html.indexOf('>', at) + 1;
  const tag = html.slice(at, tagEnd);
  const close = isScript ? '</script' : '</style';
  const bodyEnd = lower.indexOf(close, tagEnd);
  const closeEnd = html.indexOf('>', bodyEnd) + 1;
  const body = html.slice(tagEnd, bodyEnd);
  pos = closeEnd;
  n++;
  const id = (/\sid="([^"]+)"/.exec(tag) || [])[1];
  const label = String(n).padStart(3, '0') + (id ? '-' + id.replace(/[^\w-]/g, '') : '');
  if (isScript) {
    const type = (/\stype="([^"]+)"/.exec(tag) || [])[1];
    if (/\ssrc=/.test(tag) || (type && type !== 'text/javascript' && type !== 'module')) {
      // data blocks (application/json) are read through textContent, so they stay inline
      parts.push(tag + extractAssets(body, '') + '</script>');
      continue;
    }
    const hoisted = [];
    let js = extractEconomy(extractAssets(body, ''));
    js = hoistData(js, hoisted);
    for (const h of hoisted) {
      writeFileSync(join(root, 'public/legacy/data', h.name + '.js'), h.code);
      parts.push('<script src="/legacy/data/' + h.name + '.js"></script>');
      manifest.data.push({ name: h.name, bytes: h.code.length, before: label });
    }
    if (economy && !manifest.economyBefore) {
      parts.push('<script src="/legacy/js/economy.js"></script>');
      manifest.economyBefore = label;
    }
    writeFileSync(join(root, 'public/legacy/js', label + '.js'), js);
    const attrs = tag.replace(/^<script/i, '').replace(/>$/, '');
    parts.push('<script' + attrs + ' src="/legacy/js/' + label + '.js"></script>');
    manifest.scripts.push({ file: label + '.js', bytes: js.length, sha: sha(js), module: type === 'module' });
  } else {
    const css = extractAssets(body, '../../');
    writeFileSync(join(root, 'public/legacy/css', label + '.css'), css);
    const attrs = tag.replace(/^<style/i, '').replace(/>$/, '');
    parts.push('<link rel="stylesheet"' + attrs + ' href="/legacy/css/' + label + '.css">');
    manifest.styles.push({ file: label + '.css', bytes: css.length });
  }
}

if (!economy) throw new Error('window.GLEconomy was not found; the economy engine is required');
writeFileSync(join(root, 'src/economy/config.json'), JSON.stringify(economy, null, 2) + '\n');
manifest.assets = assets.size;
manifest.assetBytes = [...assets.values()].reduce((s, a) => s + a.bytes, 0);
let page = parts.join('');
// The TypeScript entry runs after every classic script (module scripts are deferred).
page = page.replace(/<\/body>/i, '<script type="module" src="/src/main.ts"></script>\n</body>');
writeFileSync(join(root, 'index.html'), page);
writeFileSync(join(root, 'legacy-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`split ${manifest.scripts.length} scripts, ${manifest.styles.length} styles, ${manifest.data.length} data files, ${assets.size} assets`);
