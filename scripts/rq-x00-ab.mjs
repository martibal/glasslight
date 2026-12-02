// Visual A/B for the four native X00 boards: verified 0.6.0 reference HTML (baseline) against the RQ-X01 build (candidate).
// Usage: node scripts/rq-x00-ab.mjs <reference.html> <dist-rq/index.html> <outDir>
// Same viewport, reduced motion, same seeded save. Then: python3 scripts/visual-diff.py <outDir>
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync, mkdirSync} from 'node:fs';
import {join} from 'node:path';
const [ref, cand, out] = process.argv.slice(2);
if (!ref || !cand || !out) { console.error('usage: rq-x00-ab.mjs <reference.html> <rq index.html> <outDir>'); process.exit(2); }
const SEEN = {corners: true, wrap: true, crystal: true, pair: true, prism: true, stars: true, turn: true, frames: true};
const SAVE = {unlocked: 300, cv: 4, hints: 3, sound: false, music: false, intro: true, seenHow: true, seen: SEEN, daily: {}, openCh: null, saves: {}, done: {}};
const BOARDS = [['X00-01', 0], ['X00-02', 1], ['X00-03', 12], ['X00-04', 100]];
const executablePath = process.env.CHROMIUM_PATH || undefined;
const serve = file => new Promise(res => { const html = readFileSync(file); const s = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(html); }).listen(0, '127.0.0.1', () => res(s)); });
async function capture(label, file, open) {
  const s = await serve(file), origin = 'http://127.0.0.1:' + s.address().port;
  const b = await chromium.launch({executablePath, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  mkdirSync(join(out, label), {recursive: true});
  for (const [id, idx] of BOARDS) {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, reducedMotion: 'reduce', deviceScaleFactor: 1});
    await ctx.addInitScript(sv => { if (!localStorage.getItem('glasslys-lanterns-v1')) localStorage.setItem('glasslys-lanterns-v1', JSON.stringify(sv)); }, SAVE);
    const p = await ctx.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
    await p.goto(origin + '/'); await p.waitForTimeout(900);
    await open(p, id, idx); await p.waitForSelector('#bBack', {state: 'visible'}); await p.waitForTimeout(1800);
    await p.screenshot({path: join(out, label, id + '.png')});
    if (errors.length) console.error(label, id, errors);
    await ctx.close();
  }
  await b.close(); s.close();
}
await capture('baseline', ref, async (p, id, idx) => { await p.evaluate(i => { const b = document.querySelector('[data-play="' + i + '"]'); b.scrollIntoView(); b.click(); }, idx); });
const refOpen = async (p, id, idx) => { await p.evaluate(i => { const b = document.querySelector('[data-play="' + i + '"]'); b.scrollIntoView(); b.click(); }, idx); };
// SELF=1 measures the noise floor (reference against reference: animated backdrop, lantern bob, sparkles).
await capture('candidate', cand, process.env.SELF ? refOpen : async (p, id) => { await p.evaluate(i => window.__rq.open(i, false), id); });
console.log('captured to', out);
