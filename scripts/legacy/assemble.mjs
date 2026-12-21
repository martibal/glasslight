#!/usr/bin/env node
// Folds a build back into one self-contained HTML file, the format used for quick device tests
// and for review packages:
//
//   npm run single            -> dist/Glasslight.html
//
// Classic scripts and styles are inlined in place and every media file becomes a data URI again.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir = 'dist', out = join(dir, 'Glasslight.html')] = process.argv.slice(2);
const MIME = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', ttf: 'font/ttf', woff2: 'font/woff2', woff: 'font/woff', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', opus: 'audio/ogg' };
const cache = new Map();
const dataUri = (name) => {
  if (!cache.has(name)) cache.set(name, 'data:' + MIME[name.split('.').pop()] + ';base64,' + readFileSync(join(dir, 'media', name)).toString('base64'));
  return cache.get(name);
};
const media = (text) => text.replace(/(?:\.\.\/\.\.\/|\.\/)?media\/((?:music\/|sfx\/)?[\w-]+\.\w+)/g, (all, n) => (n.includes('/') || /^[0-9a-f]{12}\./.test(n) ? dataUri(n) : all));
const read = (url) => readFileSync(join(dir, url.replace(/^\.?\//, '')), 'utf8');

let html = readFileSync(join(dir, 'index.html'), 'utf8');
html = html.replace(/<script([^>]*?) src="(\.?\/?(?:legacy|assets)\/[^"]+)"([^>]*)><\/script>/g, (_, a, url, b) => {
  const code = read(url);
  if (code.includes('</script')) throw new Error(url + ' contains </script and cannot be inlined');
  return '<script' + a + b + '>' + media(code) + '</script>';
});
html = html.replace(/<link rel="stylesheet"([^>]*?) href="(\.?\/?(?:legacy|assets)\/[^"]+)"([^>]*)>/g, (_, a, url, b) => '<style' + (a + b).replace(/\s?crossorigin/, '') + '>' + media(read(url)) + '</style>');
// The heavy hint data is fetched at run time in the normal build. A single file cannot fetch it,
// so it goes inline as window.GL_HINT_HEAVY, which HINT_MODELS32.js reads first.
const heavyFile = join(dir, 'legacy/data/hint-models-heavy.json');
if (existsSync(heavyFile)) {
  const tag = /<script[^>]*>(?=\/\* split by scripts\/legacy\/optimize\.mjs \*\/)/;
  if (!tag.test(html)) throw new Error('HINT_MODELS32 script not found in ' + dir + '/index.html');
  html = html.replace(tag, (t) => '<script>window.GL_HINT_HEAVY=' + readFileSync(heavyFile, 'utf8') + ';</script>' + t);
}
html = media(html);
writeFileSync(out, html);
console.log(out + ' ' + (html.length / 1e6).toFixed(1) + ' MB');
