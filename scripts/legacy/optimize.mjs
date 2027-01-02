#!/usr/bin/env node
// Startup optimisations applied to the split legacy layer. Runs after split.mjs (npm run import),
// so a re-imported build gets the same treatment. Every step checks what it expects to find and
// stops with an error if the legacy code has changed shape.
//
// 1. Music: the 15 Opus tracks were base64 text inside MUSIC107 (12.5 MB the browser had to parse
//    at start). They become real files in public/media/music/, and playMusic107 plays them by URL.
// 2. Data constants: object literals become JSON.parse('...'). V8 parses JSON text much faster
//    than the same object as JavaScript, and the values are identical.

import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dataDir = join(root, 'public/legacy/data');
const read = (p) => readFileSync(p, 'utf8');

// T4.8: a patch must find its text exactly once; a second copy means the edit would land in the
// wrong place, so the run stops instead.
function once(s, from, label) {
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(label + ': expected 1 match, found ' + n + ': ' + from.slice(0, 60));
  return s;
}

function literalOf(file, name) {
  const s = read(file).trim();
  if (s.startsWith('/* split by scripts/legacy/optimize.mjs */')) return null; // already split (step 6)
  const head = 'const ' + name + '=';
  if (!s.startsWith(head)) throw new Error(file + ' does not start with ' + head);
  if (s.startsWith(head + 'JSON.parse(')) return null; // already optimised
  return s.slice(head.length).replace(/;\s*$/, '');
}

// The JSON text goes in a single-quoted string. JSON itself uses double quotes, so almost nothing
// needs escaping and V8 can scan the string at full speed.
function jsonString(value) {
  const json = JSON.stringify(value).replace(/[\\'\n\r\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  return "JSON.parse('" + json + "')";
}
function asJsonParse(name, value) {
  return 'const ' + name + '=' + jsonString(value) + ';\n';
}

// 1. Music
{
  const file = join(dataDir, 'MUSIC107.js');
  const lit = literalOf(file, 'MUSIC107');
  if (lit) {
    const tracks = JSON.parse(lit);
    mkdirSync(join(root, 'public/media/music'), { recursive: true });
    for (const t of tracks) {
      if (typeof t.opus !== 'string') throw new Error('MUSIC107 track ' + t.id + ' has no opus data');
      writeFileSync(join(root, 'public/media/music', t.id + '.opus'), Buffer.from(t.opus, 'base64'));
      delete t.opus;
      t.src = 'media/music/' + t.id + '.opus';
    }
    writeFileSync(file, asJsonParse('MUSIC107', tracks));
    console.log('music: ' + tracks.length + ' tracks moved to public/media/music');
  }
  const core = join(root, 'public/legacy/js/063.js');
  const s = read(core);
  const decode =
    "const parts=[];for(let i=0;i<a.opus.length;i+=65536){const raw=atob(a.opus.slice(i,i+65536)),bytes=new Uint8Array(raw.length);for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j);parts.push(bytes);}musicURL116=URL.createObjectURL(new Blob(parts,{type:'audio/ogg; codecs=opus'}));";
  const byUrl = 'musicURL116=a.src;/* music is a file in media/music (scripts/legacy/optimize.mjs) */';
  if (s.includes(decode)) {
    writeFileSync(core, once(s, decode, 'playMusic107').replace(decode, byUrl));
    console.log('music: playMusic107 now plays by URL');
  } else if (!s.includes(byUrl)) {
    throw new Error('playMusic107 has changed; update scripts/legacy/optimize.mjs');
  }
}

// 2. Data constants as JSON
for (const name of ['HINT_MODELS32', 'GL_HINT_CERTIFICATES', 'CALIBRATION38']) {
  const file = join(dataDir, name + '.js');
  if (!existsSync(file)) continue;
  const lit = literalOf(file, name);
  if (!lit) continue;
  let value;
  try {
    value = JSON.parse(lit);
  } catch (e) {
    throw new Error(name + ' is not plain JSON, so it cannot be converted: ' + e.message);
  }
  writeFileSync(file, asJsonParse(name, value));
  console.log('data: ' + name + ' as JSON.parse');
}

// 3. Sound effects: GL20_SAMPLES held every effect and finale as base64 inside 063.js (about 16 MB
//    of the 22 MB file). Each sample becomes a file in public/media/sfx/ and gl20Decode fetches it.
//    The finales were uncompressed WAV; they are encoded to Opus 160 kbit/s, which is transparent
//    for these recordings and about a tenth of the size.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

function literalEnd(s, start) {
  // start points at '{'; returns the index after the matching '}' (strings respected).
  let depth = 0, inStr = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (c === '\\') i++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  throw new Error('unterminated literal at ' + start);
}

{
  const core = join(root, 'public/legacy/js/063.js');
  let s = read(core);
  const sfxDir = join(root, 'public/media/sfx');
  const heads = ['const GL20_SAMPLES=', 'Object.assign(GL20_SAMPLES,'];
  let moved = 0;
  for (const head of heads) {
    const at = s.indexOf(head);
    if (at < 0) throw new Error('063.js: ' + head + ' not found; update scripts/legacy/optimize.mjs');
    const open = at + head.length;
    const end = literalEnd(s, open);
    const samples = JSON.parse(s.slice(open, end));
    const firstValue = Object.values(samples)[0]?.[0] || '';
    if (firstValue.startsWith('media/sfx/')) continue; // already optimised
    mkdirSync(sfxDir, { recursive: true });
    for (const [id, list] of Object.entries(samples)) {
      samples[id] = list.map((b64, i) => {
        const bytes = Buffer.from(b64, 'base64');
        const kind = bytes.subarray(0, 4).toString('latin1');
        const name = id + '_' + i;
        if (kind === 'OggS') {
          writeFileSync(join(sfxDir, name + '.opus'), bytes);
        } else if (kind === 'RIFF') {
          const tmp = mkdtempSync(join(tmpdir(), 'glsfx-'));
          try {
            writeFileSync(join(tmp, 'in.wav'), bytes);
            execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(tmp, 'in.wav'), '-c:a', 'libopus', '-b:a', '160k', '-vbr', 'on', join(sfxDir, name + '.opus')]);
          } finally {
            rmSync(tmp, { recursive: true, force: true });
          }
        } else {
          throw new Error('GL20 sample ' + name + ' has an unknown format: ' + kind);
        }
        moved++;
        return 'media/sfx/' + name + '.opus';
      });
    }
    s = s.slice(0, open) + JSON.stringify(samples) + s.slice(end);
  }
  const decode = 'const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));const p=ctx.decodeAudioData(bytes.buffer).then(';
  const byUrl = 'const p=fetch(data).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();}).then(buf=>ctx.decodeAudioData(buf)).then(';
  if (s.includes(decode)) s = once(s, decode, 'gl20Decode').replace(decode, byUrl);
  else if (!s.includes(byUrl)) throw new Error('gl20Decode has changed; update scripts/legacy/optimize.mjs');
  writeFileSync(core, s);
  if (moved) console.log('sfx: ' + moved + ' samples moved to public/media/sfx');
}

// 4. Large data constants inside the code files get the same JSON.parse treatment as step 2,
//    when the literal is plain JSON. Anything that is not (functions, comments, trailing commas)
//    is left alone.
{
  const files = ['063.js', '117.js', '061-glCP13Quota.js', '065-gl-steps-b-c.js'];
  for (const f of files) {
    const file = join(root, 'public/legacy/js', f);
    if (!existsSync(file)) continue;
    let s = read(file);
    const re = /(^|\n)(const|let|var) ([A-Za-z_$][\w$]*)=(?=[[{])/g;
    const edits = [];
    let m;
    while ((m = re.exec(s))) {
      const open = m.index + m[0].length;
      const end = literalEnd(s, open);
      if (end - open < 20000) continue;
      const lit = s.slice(open, end);
      if (lit.includes('"__proto__"')) continue; // JSON.parse and literals differ here
      let value;
      try { value = JSON.parse(lit); } catch { continue; }
      edits.push([open, end, jsonString(value), m[3]]);
    }
    for (const [open, end, text] of edits.reverse()) s = s.slice(0, open) + text + s.slice(end);
    if (edits.length) {
      writeFileSync(file, s);
      console.log('data: ' + f + ' ' + edits.map((e) => e[3]).reverse().join(', ') + ' as JSON.parse');
    }
  }
}

// 5. Large background images (1 megapixel and up) are re-encoded as WebP quality 90. The user
//    compared original, 90 and 85 side by side on a phone and chose 90: no visible difference,
//    about 40 % smaller. New files get a new content name and every reference is rewritten.
//    scripts/legacy/recompressed.json lists files that are already done, so a second run never
//    compresses the same image twice.
{
  const { default: sharp } = await import('sharp');
  const { createHash } = await import('node:crypto');
  const { readdirSync, unlinkSync, statSync } = await import('node:fs');
  const mediaDir = join(root, 'public/media');
  const doneFile = join(root, 'scripts/legacy/recompressed.json');
  const done = new Set(existsSync(doneFile) ? JSON.parse(read(doneFile)) : []);
  const renames = new Map();
  for (const name of readdirSync(mediaDir).sort()) {
    if (!/^[0-9a-f]{12}\.webp$/.test(name) || done.has(name)) continue;
    const file = join(mediaDir, name);
    const meta = await sharp(file).metadata();
    if (meta.width * meta.height < 1_000_000) continue;
    const out = await sharp(file).webp({ quality: 90, alphaQuality: 100, effort: 4 }).toBuffer();
    if (out.length >= statSync(file).size) { done.add(name); continue; }
    const next = createHash('sha1').update(out.toString('base64')).digest('hex').slice(0, 12) + '.webp';
    writeFileSync(join(mediaDir, next), out);
    unlinkSync(file);
    renames.set(name, next);
    done.add(next);
  }
  if (renames.size) {
    const files = ['index.html'];
    for (const d of ['public/legacy/js', 'public/legacy/css', 'public/legacy/data'])
      for (const f of readdirSync(join(root, d))) files.push(join(d, f));
    for (const rel of files) {
      const p = join(root, rel);
      const s = read(p);
      const t = s.replace(/media\/([0-9a-f]{12}\.webp)/g, (all, n) => (renames.has(n) ? 'media/' + renames.get(n) : all));
      if (t !== s) writeFileSync(p, t);
    }
    console.log('images: ' + renames.size + ' large WebP files re-encoded at quality 90');
  }
  writeFileSync(doneFile, JSON.stringify([...done].sort(), null, 1) + '\n');
}

// 6. HINT_MODELS32 (26 MB) is split. The small fields every board needs at once (full, size,
//    cols, faces) stay in HINT_MODELS32.js. The heavy groups and conflicts masks move to
//    hint-models-heavy.json, fetched after the page has loaded. Each entry has getters for groups
//    and conflicts: if a board needs them before the fetch is done, they are read at once with a
//    synchronous request, so every caller still gets its data at the moment it asks.
//    The single-file build inlines the JSON as window.GL_HINT_HEAVY (assemble.mjs).
{
  const file = join(dataDir, 'HINT_MODELS32.js');
  const s = read(file);
  const marker = '/* split by scripts/legacy/optimize.mjs */';
  if (!s.includes(marker)) {
    const m = s.match(/^const HINT_MODELS32=JSON\.parse\('([\s\S]*)'\);\s*$/);
    if (!m) throw new Error('HINT_MODELS32.js has an unexpected shape; update scripts/legacy/optimize.mjs');
    const text = m[1].replace(/\\u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    const models = JSON.parse(text);
    const light = {}, heavy = {};
    for (const [k, v] of Object.entries(models)) {
      const keys = Object.keys(v).sort().join(',');
      if (keys !== 'cols,conflicts,faces,full,groups,size') throw new Error('HINT_MODELS32.' + k + ' has fields ' + keys);
      light[k] = [v.full, v.size, v.cols, v.faces];
      heavy[k] = [v.groups, v.conflicts];
    }
    writeFileSync(join(dataDir, 'hint-models-heavy.json'), JSON.stringify(heavy));
    const code = `${marker}
const HINT_MODELS32=(()=>{
 const URL_='legacy/data/hint-models-heavy.json';
 let heavy=window.GL_HINT_HEAVY||null,pending=null;
 const take=h=>{heavy=heavy||h;return heavy;};
 const now=()=>{if(heavy)return heavy;const x=new XMLHttpRequest();x.open('GET',URL_,false);x.send();if(x.status&&x.status!==200)throw new Error('hint models: '+x.status);return take(JSON.parse(x.responseText));};
 const warm=()=>heavy?Promise.resolve(heavy):pending||(pending=fetch(URL_).then(r=>{if(!r.ok)throw new Error('hint models: '+r.status);return r.json();}).then(take).catch(e=>{pending=null;console.warn(e);}));
 const light=${jsonString(light)};
 const out={};
 for(const k in light){const [full,size,cols,faces]=light[k],e={full,size,cols,faces};
  for(const [f,i] of [['groups',0],['conflicts',1]])Object.defineProperty(e,f,{enumerable:true,configurable:true,get(){const v=now()[k][i];Object.defineProperty(e,f,{value:v,enumerable:true,writable:true,configurable:true});return v;}});
  out[k]=e;}
 Object.defineProperty(window,'glHintModelsWarm',{value:warm});
 if(!heavy)addEventListener('load',()=>(window.requestIdleCallback||setTimeout)(()=>warm(),{timeout:2000}),{once:true});
 return out;
})();
`;
    writeFileSync(file, code);
    console.log('data: HINT_MODELS32 split into ' + (code.length / 1e3).toFixed(0) + ' kB + hint-models-heavy.json');
  }
}

// 7. Start screen: the lantern scene from tools/splash replaces the text-only splash. The markup
//    lives in tools/splash/markup.html (written by tools/splash/make-layers.py), the styles and
//    controller in public/splash/. The game calls window.glSplash.finish() when it is ready.
{
  const index = join(root, 'index.html');
  let html = read(index);
  const markup = read(join(root, 'tools/splash/markup.html')).trim();
  const block = '<!--splash:start-->' + markup + '<!--splash:end--><script src="/splash/splash.js"></script>';
  const old = '<div id="glIntroSplash" role="img" aria-label="Glasslight"><div class="wvLogo">Glasslight</div></div>';
  const marked = /<!--splash:start-->[\s\S]*?<!--splash:end--><script src="\/splash\/splash.js"><\/script>/;
  if (marked.test(html)) html = html.replace(marked, () => block);
  else if (html.includes(old)) html = html.replace(old, () => block);
  else throw new Error('index.html: start screen not found; update scripts/legacy/optimize.mjs');
  const css = '<link rel="stylesheet" href="/splash/splash.css">';
  if (!html.includes(css)) {
    const first = html.indexOf('<link rel="stylesheet"');
    if (first < 0) throw new Error('index.html: no stylesheet to put the splash styles before');
    html = html.slice(0, first) + css + html.slice(first);
  }
  writeFileSync(index, html);
  const f = join(root, 'public/legacy/js/102-glWelcomeV3Module.js');
  const s = read(f);
  const hide = 'requestAnimationFrame(()=>{splash.hidden=true;});';
  const finish = 'requestAnimationFrame(()=>{if(window.glSplash)window.glSplash.finish();else splash.hidden=true;});';
  if (s.includes(hide)) writeFileSync(f, once(s, hide, 'splash hide').replace(hide, finish));
  else if (!s.includes(finish)) throw new Error('102-glWelcomeV3Module.js: splash hide not found; update scripts/legacy/optimize.mjs');
}

// 8. Economy formulas: the legacy reward and price formulas call the engine in src/economy
//    (bundled into economy.js as GLEconomy.engine), so the numbers the game uses are computed by
//    the code the tests check. The reward table itself (awards27) stays in the legacy data.
{
  const f = join(root, 'public/legacy/js/063.js');
  let s = read(f);
  const swaps = [
    [
      "const reward=(k,r,mode='normal')=>Math.round((awards27[k]?.[r]||0)*(['daily','daily2'].includes(mode)?GLEconomy.dailyMultiplier:mode==='master'?GLEconomy.masterMultiplier:1));",
      "const reward=(k,r,mode='normal')=>GLEconomy.engine.payout(awards27[k]||[],r,mode);",
    ],
    ['const price21k=k=>Math.max(GLEconomy.minAccess,r5e(GLEconomy.access*reward(k,3)));', 'const price21k=k=>GLEconomy.engine.singleAccessPrice(reward(k,3));'],
    [
      'const bundle21=keys=>keys.length?Math.max(25,r5e(GLEconomy.access*keys.reduce((s,k)=>s+reward(k,3),0))):0;',
      'const bundle21=keys=>GLEconomy.engine.bundleAccessPrice(keys.map(k=>reward(k,3)));',
    ],
    ['const archivePrice=k=>Math.max(GLEconomy.minArchive,r5e(GLEconomy.archive*reward(k,3)));', 'const archivePrice=k=>GLEconomy.engine.archiveDayPrice(reward(k,3));'],
    [
      'price:r5e(cfg.factor*days.reduce((s,d)=>s+archivePrice(archiveKey(mode,d)),0))',
      'price:GLEconomy.engine.archivePackTotal(days.map(d=>archivePrice(archiveKey(mode,d))),kind)',
    ],
    ['Math.min(GLEconomy.streakCap,GLEconomy.streakStep*streak(e,d))', 'GLEconomy.engine.streakBonus(streak(e,d))'],
  ];
  let changed = 0;
  for (const [from, to] of swaps) {
    if (s.includes(from)) {
      s = once(s, from, '063.js economy formula').replace(from, () => to);
      changed++;
    } else if (!s.includes(to)) throw new Error('063.js: economy formula not found: ' + from.slice(0, 60));
  }
  if (changed) {
    writeFileSync(f, s);
    console.log('economy: ' + changed + ' legacy formulas now call GLEconomy.engine');
  }
}

// 9. Result receipt: the result sheet shows what the board paid and each bonus on its own line
//    (src/result/receipt.ts). G13.settle reports its bonuses as structured `awards`, and the
//    sheet asks window.GLReceipt to draw the lumen part.
{
  const patch = (file, swaps) => {
    const f = join(root, 'public/legacy/js', file);
    let s = read(f);
    let changed = 0;
    for (const [from, to] of swaps) {
      if (s.includes(from)) {
        s = once(s, from, file + ' receipt hook').replace(from, () => to);
        changed++;
      } else if (!s.includes(to)) throw new Error(file + ': receipt hook not found: ' + from.slice(0, 60));
    }
    if (changed) writeFileSync(f, s);
    return changed;
  };
  const a = patch('063.js', [
    ['let earn=0,bonus=0,events=[],adId=null;', 'let earn=0,bonus=0,events=[],awards=[],adId=null;'],
    [
      "if(book(e,'daily:'+d,n,'streak')){bonus+=n;events.push('Rekke · +'+n);}",
      "if(book(e,'daily:'+d,n,'streak')){bonus+=n;events.push('Rekke · +'+n);awards.push({kind:'streak',id:'daily:'+d,n,days:streak(e,d)});}",
    ],
    [
      "if(book(e,id,n,'milestone',label)){bonus+=n;events.push(label+' · +'+n);}",
      "if(book(e,id,n,'milestone',label)){bonus+=n;events.push(label+' · +'+n);awards.push({kind:id.split(':')[0],id,n,label});}",
    ],
    ['return {earned:earn+bonus,baseEarned:earn,bonus,events,adId,previous:old};}', 'return {earned:earn+bonus,baseEarned:earn,bonus,events,awards,adId,previous:old};}'],
  ]);
  const b = patch('127-gl47-result.js', [
    [' let counter=null;\n if(d.earned){', ' let counter=null;\n const receipt=window.GLReceipt?.build?.(data,d);if(receipt)content.append(receipt.el);\n else if(d.earned){'],
    ['quiet?go():later(go,1000);}\n return a;', 'quiet?go():later(go,1000);}\n if(receipt)later(()=>receipt.play(quiet,buzz49),1000);\n return a;'],
    [
      "noUpgrade:['daily','daily2','archive','archive2'].includes(x.mode),earned},{",
      // previous: the medal held before (T3.8, step 26), so an improvement reads as an upgrade
      "noUpgrade:['daily','daily2','archive','archive2'].includes(x.mode),earned,base:s.replayed45?0:(x.baseEarned??earned),previous:x.previous||0,awards:s.replayed45?[]:(x.awards||[]),mode:x.mode},{",
    ],
  ]);
  if (a + b) console.log('receipt: ' + (a + b) + ' hooks in the result sheet');
}

// 10. Press feedback: a cell reacts the moment a finger touches it. The game only knows what a
//     touch means when the finger lifts (tap lights, holding sets a cross, dragging turns the
//     lantern), so lighting still happens on release. On touch the cell sinks a little, its
//     press glow is clearer and window.GLPressTick plays a soft tick (src/game/pressTick.ts).
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  let changed = 0;
  for (const [from, to] of [
    [
      'm.scale.x*=k;m.scale.y*=k;m.position.x+=x;}}}s4SyncFaceFrames(now);',
      'm.scale.x*=k;m.scale.y*=k;m.position.x+=x;}}const pc=s4Press?.cell;if(pc?.anchor?.parent&&pc.mesh&&!s4Events.has(pc)){const m=pc.mesh,k=1-.07*Math.min(1,(now-s4Press.at)/50);changed.push([m,m.scale.x,m.scale.y,m.position.x]);m.scale.x*=k;m.scale.y*=k;}}s4SyncFaceFrames(now);',
    ],
    ["g.fillStyle='rgba(255,226,176,.14)';g.beginPath();g.arc(p.x,p.y,p.r*.73,0,Math.PI*2);g.fill();", "g.fillStyle='rgba(255,226,176,.22)';g.beginPath();g.arc(p.x,p.y,p.r*.73,0,Math.PI*2);g.fill();"],
    [
      's4Press={id:e.pointerId,x:e.clientX,y:e.clientY,cell:c,at:performance.now(),logged:false};s4Schedule();},{capture:true});',
      's4Press={id:e.pointerId,x:e.clientX,y:e.clientY,cell:c,at:performance.now(),logged:false};s4Schedule();dirty=true;try{window.GLPressTick?.()}catch{}},{capture:true});',
    ],
  ]) {
    if (s.includes(from)) {
      s = once(s, from, '063.js press hook').replace(from, () => to);
      changed++;
    } else if (!s.includes(to)) throw new Error('063.js: press hook not found: ' + from.slice(0, 60));
  }
  if (changed) {
    writeFileSync(f, s);
    console.log('press feedback: ' + changed + ' hooks');
  }
}

// 11. Geometry screens: the same comma instead of a middle dot in their own strings (117.js builds
//     them in code, not from the locale resources that src/style/unify.ts rewrites).
{
  const f = join(root, 'public/legacy/js', '117.js');
  const s = read(f);
  const n = s.split("' · '").length - 1;
  if (n) {
    writeFileSync(f, s.split("' · '").join("', '"));
    console.log('geometry strings: ' + n + ' middle dots');
  }
}

// 12. Two-light families as a gentle staircase. scripts/legacy/two-light-<family>.json holds boards
//     made by tools/difficulty/gen2.c (flat) or gen2g.c (cube). Each takes the key of a surplus easy board, so every table
//     that lists boards stays complete. The new layout goes into the board tables, the hint groups
//     and the pattern signature, and the difficulty fields (rewards, time, grading) are copied from
//     the existing board that the analysis rates the same (its "analog"). The chapters get the new
//     order. Applied once: a board whose map already matches is left alone.
{
  const { createHash } = await import('node:crypto');
  for (const planName of ['two-light-klassisk.json', 'two-light-kuber.json', 'two-light-sylindre.json', 'two-light-sfaerer.json', 'two-light-formbrett.json', 'one-light-fase4.json', 'one-light-fase5.json']) {
  const plan = JSON.parse(read(join(root, 'scripts/legacy', planName)));
  const cube = plan.kind === 'cube', LIB = cube ? 'LANTERN_LIBRARY' : 'BOARD_LIBRARY', F = plan.family;
  const layoutOf = (b) => (cube ? b.regions : b.map);
  // a "mixed" plan (fase 5) holds flat boards (BOARD_LIBRARY) and lanterns or cubes with one light
  // (LANTERN_LIBRARY, a map per face); a lantern keeps its whole map in layout5 for the next run
  const mixed = plan.kind === 'mixed';
  const libOf = (t, key) => (mixed && entryOr(t, 'LANTERN_LIBRARY', key) ? 'LANTERN_LIBRARY' : LIB);
  const libLayout = (lib) => (mixed && lib.faces ? lib.layout5 ?? null : layoutOf(lib));
  const js = (n) => join(root, 'public/legacy/js', n);
  const f063 = js('063.js'), f061 = js('061-glCP13Quota.js'), fCal = join(dataDir, 'CALIBRATION38.js'), fHeavy = join(dataDir, 'hint-models-heavy.json');
  let s = read(f063);

  // end of the JSON value that starts at i
  const valueEnd = (t, i) => {
    let depth = 0, str = false;
    for (let j = i; j < t.length; j++) {
      const c = t[j];
      if (str) { if (c === '\\') j++; else if (c === '"') str = false; continue; }
      if (c === '"') { str = true; if (depth === 0 && j > i) return j; continue; }
      if (c === '{' || c === '[') depth++;
      else if (c === '}' || c === ']') { depth--; if (depth === 0) return j + 1; }
      else if (depth === 0 && (c === ',' || c === ')')) return j;
    }
    throw new Error('unterminated value');
  };
  // a table written as an object literal: "const NAME=" then optional Object.freeze( or JSON.parse('
  const table = (t, name) => {
    const m = new RegExp('(?:const|let|var)\\s+' + name + '\\s*=\\s*(Object\\.freeze\\(|JSON\\.parse\\(\')?').exec(t);
    if (!m) throw new Error('table ' + name + ' not found');
    const start = m.index + m[0].length;
    return { start, end: valueEnd(t, start), parsed: m[1] === "JSON.parse('" };
  };
  const entry = (t, name, key) => {
    const tb = table(t, name), k = '"' + key + '":', i = t.indexOf(k, tb.start);
    if (i < 0 || i > tb.end) throw new Error(name + ' has no ' + key);
    const a = i + k.length, b = valueEnd(t, a);
    return { a, b, value: JSON.parse(t.slice(a, b)) };
  };
  const entryOr = (t, name, key) => {
    try {
      return entry(t, name, key);
    } catch {
      return null;
    }
  };
  const setEntry = (t, name, key, value) => {
    const e = entry(t, name, key);
    return t.slice(0, e.a) + JSON.stringify(value) + t.slice(e.b);
  };
  const decode = (x) => JSON.parse(x.replace(/\\u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))));
  const parsedTable = (t, name) => {
    const tb = table(t, name);
    if (!tb.parsed) throw new Error(name + ' is not JSON.parse');
    const end = t.indexOf("')", tb.start);
    return { start: tb.start - "JSON.parse('".length, end: end + 2, value: decode(t.slice(tb.start, end)) };
  };
  const replaceParsed = (t, p, value) => t.slice(0, p.start) + jsonString(value) + t.slice(p.end);

  const todo = Object.entries(plan.boards).filter(([key, b]) => JSON.stringify(libLayout(entry(s, libOf(s, key), key).value)) !== JSON.stringify(mixed ? b.map : layoutOf(b)));
  // every chapter, not only the first: fase 4 changed orders further in
  const orderStale = !!plan.chapters && plan.chapters.some((keys, i) => !s.includes('"' + F + ':' + (i + 1) + '":' + JSON.stringify(keys)));
  if (todo.length || orderStale) {
    const heavy = JSON.parse(read(fHeavy));
    let s061 = read(f061), cal = read(fCal);
    const calP = { start: 0, end: 0, value: null };
    {
      const m = cal.match(/^const CALIBRATION38=JSON\.parse\('([\s\S]*)'\);\s*$/);
      if (!m) throw new Error('CALIBRATION38.js has an unexpected shape');
      calP.value = decode(m[1]);
    }
    const g27 = parsedTable(s, 'GL27_DATA');
    const specs = parsedTable(s061, 'GLCP13_SPECS');
    const byId = new Map(g27.value.boards.map((b) => [b.id, b]));
    for (const [key, b] of todo) {
      const L = libOf(s, key);
      const map = mixed ? b.map : layoutOf(b), an = b.analog, sol = b.solution, lib = entry(s, L, key).value;
      if (mixed && lib.faces) {
        // a lantern or cube with one light: each face its own map with region ids 0..n-1 by first
        // appearance, its row-by-row solution and ids; regions stay inside a face
        const size = b.faceSize, n = lib.faces[0].n;
        if (lib.faces.length * size !== map.length) throw new Error('lantern size mismatch ' + key);
        const faces = lib.faces.map((f, i) => {
          const part = map.slice(size * i, size * i + size), ids = new Map();
          const local = part.map((v) => (v < 0 ? v : (ids.has(v) ? ids.get(v) : (ids.set(v, ids.size), ids.size - 1))));
          const own = sol.filter((c) => Math.floor(c / size) === i).map((c) => c - size * i).sort((x, y) => x - y);
          return { ...f, map: local, solution: own.map((c) => c % n), solutionIds: own };
        });
        s = setEntry(s, L, key, { ...lib, faces, proof: sol, layout5: map });
      } else if (cube) {
        if (!key.startsWith('R4k2_cube_4_') || !an.startsWith('R4k2_cube_4_') || map.length !== 96 || lib.faces?.length !== 6) throw new Error('cube mismatch ' + key);
        // global ids are face*16+row*4+col
        const faces = lib.faces.map((f, i) => {
          const local = sol.filter((c) => Math.floor(c / 16) === i).map((c) => c - 16 * i);
          return { ...f, map: map.slice(16 * i, 16 * i + 16), solution: local.map((c) => c % 4), solutionIds: local };
        });
        s = setEntry(s, LIB, key, { ...lib, faces, proof: sol, regions: map, solutionIds: sol });
      } else {
        // flat, cylinder and sphere boards: n columns, map.length / n rows
        const n = lib.n, prefix = (k) => k.split('_').slice(0, 3).join('_');
        if (prefix(key) !== prefix(an) || lib.map.length !== map.length) throw new Error('size mismatch ' + key);
        const first = Array.from({ length: map.length / n }, (_, r) => sol.find((c) => Math.floor(c / n) === r) % n);
        s = setEntry(s, L, key, { ...lib, map, solution: first, solutionIds: sol });
      }
      // only two-light boards have a CP13 spec; a one-light board must not get one (fase 4)
      if (specs.value[key]) specs.value[key] = { ...specs.value[key], regions: map, solution: sol };
      // a one-light board lists the cells of its own groups as conflicts, so a new layout brings its own (fase 4)
      const [groups, conflicts0] = heavy[key];
      const conflicts = b.conflicts ?? conflicts0;
      const faceOf = (g) => (mixed && lib.faces ? Math.floor(map.indexOf(g) / b.faceSize) : 0);
      const regionGroups = [...new Set(map)].filter((g) => g >= 0).sort((x, y) => x - y).map((g) => [['region', faceOf(g), g], map.reduce((m, v, i) => (v === g ? m | (1n << BigInt(i)) : m), 0n).toString(16)]);
      heavy[key] = [[...groups.filter((g) => g[0][0] !== 'region'), ...regionGroups], conflicts];
      // difficulty, copied from the analog
      for (const name of ['S45_FEATURES', 'PRESS_REWARDS', 'REWARDS_LEGACY51', 'REWARDS45', 'awards27old', 'awards27', 'seconds']) {
        const tb = table(s, name);
        if (tb.parsed) {
          const p = parsedTable(s, name);
          p.value[key] = p.value[an];
          s = replaceParsed(s, p, p.value);
        } else s = setEntry(s, name, key, entry(s, name, an).value);
      }
      const prog = entry(s, 'PROGRESSION31', an).value;
      s = setEntry(s, 'PROGRESSION31', key, { ...entry(s, 'PROGRESSION31', key).value, difficulty: prog.difficulty, score: prog.score, referenceSeconds: prog.referenceSeconds });
      const g11 = parsedTable(s, 'GL11_DATA');
      g11.value.rows[key] = { ...g11.value.rows[key], score: g11.value.rows[an].score };
      s = replaceParsed(s, g11, g11.value);
      const sig = createHash('sha256').update(JSON.stringify({ map, solution: sol })).digest('hex');
      const c0 = calP.value[an];
      calP.value[key] = { ...calP.value[key], ...Object.fromEntries(['difficulty', 'score', 'referenceSeconds', 'initialForced', 'initialDistinctForced', 'initialForcedRatio', 'deductions', 'pairs', 'maxEliminationChain', 'candidateBurden', 'goldReward51'].filter((f) => f in c0).map((f) => [f, c0[f]])), checksum: sig, signature: sig, strongSignature51: sig, solutionSignature: sig };
      const a = byId.get(an), own = byId.get(key);
      for (const f of ['score', 'E', 'bottlenecks', 'highestTechnique']) if (f in a) own[f] = a[f]; else delete own[f];
    }
    // the family's chapters in GL27_DATA, and each board's chapter and level (a plan without
    // chapters only brings new layouts)
    if (plan.chapters) {
    const ch = g27.value.chapters.filter((c) => c.family === F).sort((x, y) => x.chapter - y.chapter);
    if (ch.length !== plan.chapters.length) throw new Error(planName + ': family has ' + ch.length + ' chapters');
    const before = new Set(ch.flatMap((c) => c.keys)), after = new Set(plan.chapters.flat());
    if (before.size !== after.size || [...after].some((k) => !before.has(k))) throw new Error(planName + ' does not use the same boards');
    ch.forEach((c, i) => {
      c.keys = plan.chapters[i];
      c.keys.forEach((k, j) => { const x = byId.get(k); x.chapter = c.chapter; x.level = j + 1; });
    });
    }
    // GL27_DATA was located before the edits above changed 063.js; find it again
    s = replaceParsed(s, parsedTable(s, 'GL27_DATA'), g27.value);
    // the chapter order the game applies at start (const order={"0:1":[...],...})
    if (plan.chapters) {
      const head = 'const order={"0:1":';
      const at = s.indexOf(head);
      if (at < 0 || s.indexOf(head, at + 1) >= 0) throw new Error('chapter order table not found once');
      const start = at + 'const order='.length, end = valueEnd(s, start);
      const order = JSON.parse(s.slice(start, end));
      plan.chapters.forEach((keys, i) => {
        if (!order[F + ':' + (i + 1)]) throw new Error('order has no ' + F + ':' + (i + 1));
        order[F + ':' + (i + 1)] = keys;
      });
      s = s.slice(0, start) + JSON.stringify(order) + s.slice(end);
    }
    // bygg 241 gave the replaced one-light sphere a CP13 spec by mistake; one-light plans have none
    if (planName === 'one-light-fase4.json' || planName === 'one-light-fase5.json') for (const key of Object.keys(plan.boards)) delete specs.value[key];
    s061 = replaceParsed(s061, specs, specs.value);
    writeFileSync(f063, s);
    writeFileSync(f061, s061);
    writeFileSync(fCal, 'const CALIBRATION38=' + jsonString(calP.value) + ';\n');
    writeFileSync(fHeavy, JSON.stringify(heavy));
    console.log(planName + ': ' + todo.length + ' new boards, chapters re-ordered');
  }
  }
}

// 13. Ett lys: rising order inside each chapter (scripts/legacy/one-light-order.json, made by
//     tools/difficulty/onelight_order.py). Chapters keep their boards; only the order changes, in
//     the start-up order table and in GL27_DATA.
{
  const plan = JSON.parse(read(join(root, 'scripts/legacy/one-light-order.json'))).families;
  const f063 = join(root, 'public/legacy/js', '063.js');
  let s = read(f063);
  const head = 'const order={"0:1":';
  const at = s.indexOf(head);
  if (at < 0) throw new Error('chapter order table not found');
  const start = at + 'const order='.length;
  let end = start, depth = 0;
  for (; end < s.length; end++) { const c = s[end]; if (c === '{') depth++; else if (c === '}' && --depth === 0) { end++; break; } }
  const order = JSON.parse(s.slice(start, end));
  let changed = 0;
  for (const [f, rows] of Object.entries(plan)) {
    // fase 5B may move a board to the chapter before or after: the family keeps its boards
    const had = rows.map((_, i) => order[f + ':' + (i + 1)]);
    if (had.some((x) => !x) || [...had.flat()].sort().join() !== [...rows.flat()].sort().join()) throw new Error('one-light order of family ' + f + ' does not use the same boards');
    rows.forEach((keys, i) => {
      const k = f + ':' + (i + 1), old = order[k];
      if (old.length !== keys.length) throw new Error('one-light order ' + k + ' changes the chapter size');
      if (old.join() !== keys.join()) { order[k] = keys; changed++; }
    });
  }
  if (changed) {
    s = s.slice(0, start) + JSON.stringify(order) + s.slice(end);
    const h = "const GL27_DATA=JSON.parse('", a = s.indexOf(h) + h.length, b = s.indexOf("')", a);
    const g = JSON.parse(s.slice(a, b).replace(/\\u([0-9a-f]{4})/g, (_, x) => String.fromCharCode(parseInt(x, 16))));
    const byId = new Map(g.boards.map((x) => [x.id, x]));
    for (const c of g.chapters) {
      const keys = order[c.family + ':' + c.chapter];
      if (plan[c.family] && keys) { c.keys = keys; keys.forEach((k, j) => { const x = byId.get(k); if (x) { x.level = j + 1; x.chapter = c.chapter; } }); }
    }
    s = s.slice(0, a - "JSON.parse('".length) + jsonString(g) + s.slice(b + 2);
    writeFileSync(f063, s);
    console.log('Ett lys order: ' + changed + ' chapters');
  }
}

// 14. New boards for Dagens To lys (scripts/legacy/daily-two-extra.json, made by
//     tools/difficulty/daily_two.py). A new board is a copy of its analog, an existing daily board
//     the analysis rates the same, in every table that lists the analog: rewards, time, grading,
//     hint models, calibration. Only the layout, the hint regions and the pattern signature are its
//     own. The keys are appended to GL27_DATA.dailyTwo, so every day already played keeps its board.
{
  const { createHash } = await import('node:crypto');
  const plan = JSON.parse(read(join(root, 'scripts/legacy/daily-two-extra.json'))).boards;
  const files = ['063.js', '061-glCP13Quota.js', '065-gl-steps-b-c.js'].map((n) => join(root, 'public/legacy/js', n)).concat([join(dataDir, 'CALIBRATION38.js'), join(dataDir, 'HINT_MODELS32.js')]);
  const fHeavy = join(dataDir, 'hint-models-heavy.json');
  const lib = read(files[0]);
  const todo = plan.filter((b) => !lib.includes('"' + b.key + '":{"n":'));
  if (todo.length) {
    // end of the JSON value that starts at i (object, array, string or number)
    const valueEnd = (t, i) => {
      if (t[i] === '"') { for (let j = i + 1; ; j++) { if (t[j] === '\\') j++; else if (t[j] === '"') return j + 1; } }
      if (t[i] !== '{' && t[i] !== '[') { let j = i; while (!',}]'.includes(t[j])) j++; return j; }
      let depth = 0, str = false;
      for (let j = i; j < t.length; j++) {
        const c = t[j];
        if (str) { if (c === '\\') j++; else if (c === '"') str = false; continue; }
        if (c === '"') str = true;
        else if (c === '{' || c === '[') depth++;
        else if ((c === '}' || c === ']') && --depth === 0) return j + 1;
      }
      throw new Error('unterminated value');
    };
    const objectStart = (t, i) => { let depth = 0; for (let j = i; j >= 0; j--) { const c = t[j]; if (c === '}') depth++; else if (c === '{') { if (depth === 0) return j; depth--; } } throw new Error('no object'); };
    const arr = (a) => '[' + a.join(',') + ']';
    const byAnalog = new Map();
    for (const b of todo) { if (!byAnalog.has(b.analog)) byAnalog.set(b.analog, []); byAnalog.get(b.analog).push(b); }
    const liveMask = (b) => b.map.reduce((m, v, i) => (v >= 0 ? m | (1n << BigInt(i)) : m), 0n).toString(16);
    const own = (b, slice) => {
      let x = slice.split('"' + b.analog + '"').join('"' + b.key + '"');
      // the light hint model starts with the mask of the playable cells
      if (/^\["[0-9a-f]+",100,10,1\]$/.test(x)) x = '["' + liveMask(b) + '",100,10,1]';
      const sig = createHash('sha256').update(JSON.stringify({ map: b.map, solution: b.solution })).digest('hex');
      if (x.includes('"map":[') && x.includes('"solutionIds":[')) {
        const n = 10, first = Array.from({ length: n }, (_, r) => b.solution.find((c) => Math.floor(c / n) === r) % n);
        x = x.replace(/"map":\[[^\]]*\]/, '"map":' + arr(b.map)).replace(/"solutionIds":\[[^\]]*\]/, '"solutionIds":' + arr(b.solution)).replace(/"solution":\[[^\]]*\]/, '"solution":' + arr(first));
      } else if (x.startsWith('{"n":') && x.includes('"regions":[')) {
        x = x.replace(/"regions":\[[^\]]*\]/, '"regions":' + arr(b.map)).replace(/"solution":\[[^\]]*\]/, '"solution":' + arr(b.solution));
      }
      return x.replace(/"(checksum|signature|strongSignature51|solutionSignature)":"[0-9a-f]+"/g, (_, f) => '"' + f + '":"' + sig + '"');
    };
    for (const f of files) {
      let t = read(f);
      const inserts = [];
      for (const [an, boards] of byAnalog) {
        for (let i = t.indexOf('"' + an + '"'); i >= 0; i = t.indexOf('"' + an + '"', i + 1)) {
          const after = i + an.length + 2;
          if (t[after] === ':') {
            // "analog":value in a table
            const end = valueEnd(t, after + 1), slice = t.slice(after + 1, end);
            inserts.push([end, boards.map((b) => ',"' + b.key + '":' + own(b, slice)).join('')]);
          } else if (t.slice(i - 5, i) === '"id":') {
            // {"id":"analog",...} in a list of boards
            const s0 = objectStart(t, i), end = valueEnd(t, s0), slice = t.slice(s0, end);
            if (t[s0 - 1] !== ':') inserts.push([end, boards.map((b) => ',' + own(b, slice)).join('')]);
          } else if (t.slice(i - 12, i).includes('dailyTwo":[') || /"dailyTwo":\[[^\]]*$/.test(t.slice(Math.max(0, i - 4000), i))) {
            // the daily list itself gets the new days at its end, below
          } else if (t[after] === ',' || t[after] === ']') {
            inserts.push([after, boards.map((b) => ',"' + b.key + '"').join('')]);
          }
        }
      }
      inserts.sort((a, b) => b[0] - a[0]);
      for (const [at, text] of inserts) t = t.slice(0, at) + text + t.slice(at);
      if (f === files[0]) {
        const h = '"dailyTwo":[', a = t.indexOf(h), e = t.indexOf(']', a);
        if (a < 0 || t.indexOf(h, a + 1) >= 0) throw new Error('dailyTwo list not found once');
        t = t.slice(0, e) + todo.map((b) => ',"' + b.key + '"').join('') + t.slice(e);
      }
      writeFileSync(f, t);
    }
    const heavy = JSON.parse(read(fHeavy));
    for (const b of todo) {
      const [groups, conflicts] = heavy[b.analog];
      const regions = [...new Set(b.map)].filter((g) => g >= 0).sort((x, y) => x - y).map((g) => [['region', 0, g], b.map.reduce((m, v, i) => (v === g ? m | (1n << BigInt(i)) : m), 0n).toString(16)]);
      // a shaped board's rows, columns and touching cells follow its own outline, so they come from
      // the generated layout's playable cells; a classic board shares them with its analog
      if (b.map.some((v) => v < 0)) {
        const live = b.map.map((v) => v >= 0), mask = (cs) => cs.reduce((m, c) => m | (1n << BigInt(c)), 0n).toString(16);
        const lines = Array.from({ length: 10 }, (_, r) => [
          [['row', 0, r], mask(Array.from({ length: 10 }, (_, c) => r * 10 + c).filter((i) => live[i]))],
          [['col', 0, r], mask(Array.from({ length: 10 }, (_, q) => q * 10 + r).filter((i) => live[i]))],
        ]).flat();
        const conf = {};
        for (let i = 0; i < 100; i++) if (live[i]) {
          const r = Math.floor(i / 10), c = i % 10, near = [];
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if ((dr || dc) && rr >= 0 && rr < 10 && cc >= 0 && cc < 10 && live[rr * 10 + cc]) near.push(rr * 10 + cc); }
          conf[i] = mask(near);
        }
        heavy[b.key] = [[...lines, ...regions], conf];
      } else heavy[b.key] = [[...groups.filter((g) => g[0][0] !== 'region'), ...regions], conflicts];
    }
    writeFileSync(fHeavy, JSON.stringify(heavy));
    console.log('Dagens To lys: ' + todo.length + ' new boards');
  }
}

// 15. Excluded cells on curved boards (spheres, cylinders) sink and shrink less: on a curve the
//     shrink opens gaps between the tiles that show straight through the board. Flat boards keep
//     the full step down.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  const from = "const SK=(window.gl50Sink??1)*kb;t.me.position.set(t.x,t.y,t.z0+.08+press*(k==='sjo'?.6:1)-.046*kb-S.depth*t.pd-latch+zExtra);";
  const to = "const SK=(window.gl50Sink??1)*kb*(F.curved?.25:1);t.me.position.set(t.x,t.y,t.z0+.08+press*(k==='sjo'?.6:1)-.046*kb*(F.curved?.35:1)-S.depth*t.pd-latch+zExtra);";
  if (!s.includes(to)) {
    if (s.split(from).length !== 2) throw new Error('excluded-cell sink not found once');
    s = s.replace(from, to);
    writeFileSync(f, s);
    console.log('curved boards: shallower excluded cells');
  }
}

// 16. Geometry families open step by step, as the others do (src/menu/geoAccess.ts holds the
//     rules): a locked board does not load, the board list marks locked boards, and suggestions
//     never point at a locked board.
{
  const f = join(root, 'public/legacy/js', '117.js');
  let s = read(f);
  const edits = [
    ['function load(i){clear47();bg38.reset();', "function load(i){if(window.glGeoAccess&&bank[i]&&!window.glGeoAccess.board(i,book)){const b0=bank[i];menu(b0.f,b0.k-1,b0.ch);q('p').textContent=window.glGeoAccess.reason(i,book);q('p').classList.add('geoWhy');return}clear47();bg38.reset();"],
    ["  if(book.history?.length)q('section').innerHTML+=btn('report37'", "  window.glGeoAccess?.mark(q('section'),f,book)\n  if(book.history?.length)q('section').innerHTML+=btn('report37'"],
    ['function route37(e,normal){', 'function route37(e,normal){const r=route37raw(e,normal);return r!=null&&window.glGeoAccess&&!window.glGeoAccess.board(r)?null:r}\nfunction route37raw(e,normal){'],
  ];
  let n = 0;
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    if (s.split(from).length !== 2) throw new Error('geometry access hook not found once: ' + from.slice(0, 40));
    s = s.replace(from, to);
    n++;
  }
  if (n) {
    writeFileSync(f, s);
    console.log('geometry access: ' + n + ' hooks');
  }
}

// 17. The daily screen says what a streak freeze does, under the count.
{
  const f = join(root, 'public/legacy/js', '092-glCP25Menu.js');
  let s = read(f);
  const from = "st.append(week,node35('p','glCP25ProgressText',t(`${e.freeze} av 2 rekkefrys`,`${e.freeze} of 2 streak freezes`)));";
  const to = "st.append(week,node35('p','glCP25ProgressText',t(`${e.freeze} av 2 rekkefrys`,`${e.freeze} of 2 streak freezes`)),node35('p','glCP25ProgressText glUIBFreezeNote',t('Står du over en dag, holder en rekkefrys rekken i live. Den brukes av seg selv neste gang du spiller.','Miss a day and a streak freeze keeps your streak alive. It is used by itself the next time you play.')));";
  if (!s.includes(to)) {
    if (s.split(from).length !== 2) throw new Error('streak freeze count not found once');
    writeFileSync(f, s.replace(from, to));
    console.log('daily: streak freeze note');
  }
}

// 18. Restart clears revealed lights too. The attempt keeps a count of reveals used
//     (revealSpent), so a restart never lifts the Silver cap a reveal set.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  const edits = [
    ['let glRevealLocks=[],glRevealApplying=false;', 'let glRevealLocks=[],glRevealApplying=false,glRevealSpent=0;'],
    ["errors=0;hints=0;glRevealLocks=[];lightPresses=0;finishLatched=false;resultSnapshot=null;", "errors=0;hints=0;glRevealLocks=[];glRevealSpent=0;lightPresses=0;finishLatched=false;resultSnapshot=null;"],
    ['presses:lightPresses,reveals:glRevealLocks.length};celebration=', 'presses:lightPresses,reveals:glRevealLocks.length+glRevealSpent};celebration='],
    ['presses:lightPresses,reveals:glRevealLocks.length}:null;paused35=null;', 'presses:lightPresses,reveals:glRevealLocks.length+glRevealSpent}:null;paused35=null;'],
    ['s45Grade(t,{presses:lightPresses,hints,reveals:glRevealLocks.length})', 's45Grade(t,{presses:lightPresses,hints,reveals:glRevealLocks.length+glRevealSpent})'],
    ['hints===0&&!glRevealLocks.length)mastered34', 'hints===0&&!glRevealLocks.length&&!glRevealSpent)mastered34'],
    ['presses:lightPresses,revealed:glRevealLocks.slice()};write35();', 'presses:lightPresses,revealed:glRevealLocks.slice(),revealSpent:glRevealSpent};write35();'],
    ['function restore35(key){const a=save35.attempts[key];glRevealLocks=a?.revealed?.slice()||[];', 'function restore35(key){const a=save35.attempts[key];glRevealLocks=a?.revealed?.slice()||[];glRevealSpent=Number.isSafeInteger(a?.revealSpent)&&a.revealSpent>0?a.revealSpent:0;'],
    ['revealed:glRevealValidLocks(k,a.revealed,faces),', 'revealed:glRevealValidLocks(k,a.revealed,faces),revealSpent:Number.isSafeInteger(a.revealSpent)&&a.revealSpent>0&&a.revealSpent<1e6?a.revealSpent:0,'],
    ['const keep=!finishLatched&&(startedAt!==null||lightPresses>0||hints>0||glRevealLocks.length>0);', 'const keep=!finishLatched&&(startedAt!==null||lightPresses>0||hints>0||glRevealLocks.length>0||glRevealSpent>0);'],
    ['presses:lightPresses,revealed:glRevealLocks.slice()}:null;const wasLoading', 'presses:lightPresses,spent:glRevealSpent+glRevealLocks.length}:null;const wasLoading'],
    ['if(old){glRevealLocks=old.revealed;glRevealReapply();startedAt=', 'if(old){glRevealLocks=[];glRevealSpent=old.spent;startedAt='],
    ["'Plasser ett riktig lys på brettet. Lyset blir låst, og du kan maksimalt få sølv i dette forsøket.','Place one correct light on the board. It stays locked, and Silver is the highest medal you can earn in this attempt.'", "'Plasser ett riktig lys på brettet. Lyset blir låst, og du kan maksimalt få sølv i dette forsøket. Starter du på nytt, fjernes lyset, men sølvgrensen gjelder til brettet er løst.','Place one correct light on the board. It stays locked, and Silver is the highest medal you can earn in this attempt. Restarting removes the light, but the Silver limit stays until the board is solved.'"],
  ];
  let n = 0;
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    if (s.split(from).length !== 2) throw new Error('restart reveal hook not found once: ' + from.slice(0, 50));
    s = s.replace(from, to);
    n++;
  }
  if (n) {
    writeFileSync(f, s);
    console.log('restart clears revealed lights: ' + n + ' edits');
  }
}

// 18b. The help text no longer says that restarting keeps revealed lights.
{
  const f = join(root, 'public/legacy/js', '092-glCP25Menu.js');
  const s = read(f);
  const from = 'Restarting does not reset presses or revealed lights.';
  if (s.includes(from)) {
    writeFileSync(f, s.split(from).join('Restarting does not reset presses or hints.'));
    console.log('help: restart text');
  }
}

// 19. Resolution, Android back and a lost 3D surface.
//  a) The automatic resolution measures frames only while the player uses the screen. Frames the
//     idle governor spaces out (src/game/frameGovernor.ts) read as a slow phone, and every step
//     down and back up resizes the whole 3D surface: a flicker each time.
//  b) One listener for Android back: src/native/shell.ts. Two listeners took two steps back per
//     press, the second while the screen before was still being built.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  const edits = [
    [
      'function gl9Rendered(r,now,scope,frozen=false){const rate=gl9Rate(r);if(r===renderer&&gl31Zooming()){',
      'function gl9Rendered(r,now,scope,frozen=false){const rate=gl9Rate(r);if(window.glFramePaced?.()){rate.last=0;rate.highMs=0;return rate;}if(r===renderer&&gl31Zooming()){',
    ],
    [
      "if(window.Capacitor?.Plugins?.App?.addListener){try{window.Capacitor.Plugins.App.addListener('backButton',()=>{if(document.getElementById('glWelcomeV3')||screen35==='browse'||screen35==='game')gl12BackAction();else if(window.Capacitor.Plugins.App.minimizeApp)window.Capacitor.Plugins.App.minimizeApp();});}catch{}}",
      '/* Android back: src/native/shell.ts */',
    ],
  ];
  let n = 0;
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    if (s.split(from).length !== 2) throw new Error('step 19 hook not found once: ' + from.slice(0, 50));
    s = s.replace(from, to);
    n++;
  }
  if (n) {
    writeFileSync(f, s);
    console.log('resolution and back: ' + n + ' edits');
  }
}

// 20. Prices the player reads come from the economy, never from numbers typed into the text.
//  a) "Lumen brukes til": reveal and streak freeze from GLEconomy; chapter and archive prices vary,
//     so the sheet says where to find them instead of one made-up number.
//  b) The store row for board packs shows the real range of the pack prices.
{
  const f74 = join(root, 'public/legacy/js', '074-glP32BPresentation.js');
  let s = read(f74);
  const from = "const rows=[[glRevealText(\"Avslør et lys\",\"Reveal a light\"),10],[t.chapter,160],[t.archive,40],[t.freeze,60],[t.master,40]];for(const [label,n] of rows){const row=node35('div','glP32BPriceRow');row.append(node35('span','',label),node35('strong','',gl12Num(n)+' '+t.lumen));panel.append(row);}";
  const to = "const rows=[[glRevealText(\"Avslør et lys\",\"Reveal a light\"),GLEconomy.reveal],[t.chapter,t.chapterVaries],[t.archive,t.archiveVaries],[t.freeze,GLEconomy.freeze],[t.master,40]];for(const [label,n] of rows){const row=node35('div','glP32BPriceRow');row.append(node35('span','',label),node35('strong','',typeof n==='number'?gl12Num(n)+' '+t.lumen:n));panel.append(row);}";
  // step 26 later takes the continue price from config.json; that copy counts as done here too
  if (!s.includes(to) && !s.includes(to.replace('[t.master,40]', '[t.master,GLEconomy.masterContinue]'))) {
    const parts = s.split(from);
    if (parts.length < 2) throw new Error('price sheet rows not found');
    writeFileSync(f74, parts.join(to));
    console.log('price sheet: ' + (parts.length - 1) + ' copies');
  }
  const f63 = join(root, 'public/legacy/js', '063.js');
  let t = read(f63);
  const a = "GL34.t(GLP36_PLAYER?'store.packsPrice':'store.testPacksPrice')";
  const b = "GL34.t(GLP36_PLAYER?'store.packsPrice':'store.testPacksPrice',{min:GL34.number(Math.min(...Object.values(GLEconomy.packs))),max:GL34.number(Math.max(...Object.values(GLEconomy.packs)))})";
  if (!t.includes(b)) {
    if (t.split(a).length !== 2) throw new Error('packs price row not found once');
    writeFileSync(f63, t.replace(a, b));
    console.log('store: packs price range');
  }
}

// 21. Build identity and the measurement view (docs/kravspesifikasjon.md T0.1, T0.2).
//  The About screen showed a version typed into the code. It now shows the real version, commit
//  and build from window.GLBuild (src/diag/diagnostics.ts), and a long press on the value opens
//  the hidden measurement view. Five taps for the effects debug stay as they were.
{
  const f = join(root, 'public/legacy/js', '076-glP33Module.js');
  let s = read(f);
  const edits = [
    ['const v=GL_P33_BUILD;', 'const v=window.GLBuild?.about||GL_P33_BUILD;'],
    ["if(label===t('version')){let taps=0;", "if(label===t('version')){window.glDiagAttach?.(val);let taps=0;"],
  ];
  let n = 0;
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    if (s.split(from).length !== 2) throw new Error('step 21 hook not found once: ' + from.slice(0, 50));
    s = s.replace(from, to);
    n++;
  }
  if (n) {
    writeFileSync(f, s);
    console.log('about: build identity and measurement view, ' + n + ' edits');
  }
}

// 22. Dagens date (docs/kravspesifikasjon.md fase 1, T1.1–T1.8, B1, B1b).
//  a) The date only moves forward, but straight to the phone's date however long the player was
//     away. It used to move one day per start, so after a week away the player met an old board.
//     A clock set back gives neither a new board nor a new reward (the save rules need it).
//  b) A daily attempt belongs to the date it was started on: entry records that date, and the
//     settlement pays for it as long as it is not after today and was not paid before. A board
//     started at 23.58 and solved at 00.03 pays for the day before.
//  c) Daily attempts are stored per date (daily:<date>:<key>), so the same board in a later round
//     of the rotation starts fresh. An attempt in progress under the old name moves over once.
//  d) Yesterday's unfinished official attempt can be resumed after a restart (glDailyResumable).
//  e) The streak counts a late finish of yesterday without breaking or counting twice.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  const edits = [
    [
      'const day=(old,now)=>!validDay(old)?now:now<=old?old:now>date(old,1)?date(old,1):now;',
      'const day=(old,now)=>!validDay(old)?now:!validDay(now)||now<=old?old:now;',
    ],
    ["(mode==='daily2'&&(!dailyOpen(e)||d!==e.lastDay||k!==dailyTwoKey(d)))", "(mode==='daily2'&&(!dailyOpen(e)||!validDay(d)||d>e.lastDay||k!==dailyTwoKey(d)))"],
    ['if(daily23&&(d!==e.lastDay||record23||', 'if(daily23&&(!validDay(d)||d>e.lastDay||record23||'],
    ["if(['daily','daily2'].includes(mode)&&d===e.lastDay){", "if(['daily','daily2'].includes(mode)&&validDay(d)&&d<=e.lastDay){"],
    [
      'function streak(e,d){if(e.lastDaily===d)return e.streak;',
      "function streak(e,d){if(e.lastDaily===d)return e.streak;if(e.lastDaily&&d<e.lastDaily){const has=x=>!!e.daily[x]||!!e.daily2?.[x];let run=0;for(let x=e.lastDaily;has(x);x=date(x,-1))run++;e.streak=Math.max(e.streak,run);return e.streak;}",
    ],
    [
      "gl27Mode=m;gl27ModeDay=req.day;a5DailySession=m==='daily'?{key:k,day:e.lastDay}:null;",
      "gl27Mode=m;gl27ModeDay=req.day??(m==='daily'||m==='daily2'?e.lastDay:null);a5DailySession=m==='daily'?{key:k,day:gl27ModeDay}:null;",
    ],
    ["if(['master','daily','archive','daily2','archive2'].includes(m))gl27Attach(k,m,req.day);", "if(['master','daily','archive','daily2','archive2'].includes(m))gl27Attach(k,m,gl27ModeDay);"],
    ["m==='daily'?k===gl27DailyKey(e.lastDay):", "m==='daily'?(req.day&&req.day<e.lastDay?glDailyResumable(req.day)===k:k===gl27DailyKey(e.lastDay)):"],
    [
      "function gl27Attach(k,m,d){const e=gl27E(),id=m+':'+(d?d+':':'')+k;gl27Special={k,id,ordinary:save35.attempts[k],had:Object.hasOwn(save35.attempts,k)};if(e.modeAttempts[id])",
      "function gl27Attach(k,m,d){const e=gl27E(),id=m+':'+(d?d+':':'')+k;if(m==='daily'&&d===e.lastDay&&!e.modeAttempts[id]&&e.modeAttempts['daily:'+k]&&!e.modeAttempts['daily:'+k].finished){e.modeAttempts[id]=e.modeAttempts['daily:'+k];delete e.modeAttempts['daily:'+k];}gl27Special={k,id,ordinary:save35.attempts[k],had:Object.hasOwn(save35.attempts,k)};if(e.modeAttempts[id])",
    ],
    [
      "function gl27Enter(k,mode='normal',day=null){",
      "function glDailyResumable(d){const e=gl27E();if(!d||d!==G13.date(e.lastDay,-1)||e.daily[d])return null;const k=gl27DailyKey(d),a=e.modeAttempts['daily:'+d+':'+k];return a&&!a.finished&&(a.presses>0||a.hints>0||(a.revealed||[]).length>0)?k:null;} window.glDailyResumable=glDailyResumable; function gl27Enter(k,mode='normal',day=null){",
    ],
  ];
  let n = 0;
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    // step 25 puts its functions between glDailyResumable and gl27Enter: the function being there is what counts
    if (to.startsWith('function glDailyResumable(') && s.includes('function glDailyResumable(')) continue;
    if (s.split(from).length !== 2) throw new Error('step 22 hook not found once: ' + from.slice(0, 60));
    s = s.replace(from, to);
    n++;
  }
  if (n) {
    writeFileSync(f, s);
    console.log('daily date: ' + n + ' edits');
  }
}

// 23. Geometry progress lives in the main save (kravspesifikasjon T2.1–T2.5).
//  The geometry boards kept their own store (localStorage Glasslight.Geo36), outside the checked
//  save, the file copy and the export. Now the main save carries it as save35.geo36:
//  a) validSave35 keeps a well-formed geo36 (medals 1–3, saves, index) and drops a broken one,
//     so a save without geometry still loads.
//  b) The geometry screen reads its book from the save (src/save/geoBook.ts) and every save of the
//     book is committed with the rest of the progress.
//  c) A solved board's medal is staged into the save before the payout is booked, so the medal
//     and the lumen are written together.
{
  const f63 = join(root, 'public/legacy/js', '063.js');
  let a = read(f63);
  const fromA = 'return out;}\nlet gl5StorageLocked=false,';
  const toA =
    "{const g=glGeoClean36(v.geo36);if(g)out.geo36=g;}return out;}\nfunction glGeoClean36(g){if(!g||typeof g!=='object'||Array.isArray(g))return null;const int=x=>Number.isSafeInteger(x)&&x>=0;if(!int(g.idx)||!g.saves||typeof g.saves!=='object'||!g.medals||typeof g.medals!=='object')return null;for(const [i,r] of Object.entries(g.medals))if(!/^\\d+$/.test(i)||![1,2,3].includes(r))return null;return JSON.parse(JSON.stringify(g));}\nlet gl5StorageLocked=false,";
  if (!a.includes('function glGeoClean36(g)')) {
    if (a.split(fromA).length !== 2) throw new Error('step 23 validSave35 end not found once');
    writeFileSync(f63, a.replace(fromA, () => toA));
    console.log('save: geometry kept in the checked save');
  }
  const f = join(root, 'public/legacy/js', '117.js');
  let s = read(f);
  const edits = [
    ['try{const x=JSON.parse(localStorage.getItem(key));if(x&&bank[x.idx]&&x.saves&&x.medals)book=x}catch{fail=true}', 'try{const x=window.glGeoBook?.read(key)??JSON.parse(localStorage.getItem(key));if(x&&bank[x.idx]&&x.saves&&x.medals)book=x}catch{fail=true}'],
    ['function read36(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}', 'function read36(){try{return window.glGeoBook?.read(key)??JSON.parse(localStorage.getItem(key))??{}}catch{return {}}}'],
    ['try{localStorage.setItem(key,JSON.stringify(book))}catch{fail=true}', 'try{localStorage.setItem(key,JSON.stringify(book))}catch{fail=true}window.glGeoBook?.commit(key,book)'],
    ['s.hist=[];s.reward=window.gl35award?.(book.idx,medal,b.pay)', 's.hist=[];window.glGeoBook?.stage(key,book);s.reward=window.gl35award?.(book.idx,medal,b.pay)'],
  ];
  let n = 0;
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    if (s.split(from).length !== 2) throw new Error('step 23 hook not found once: ' + from.slice(0, 60));
    s = s.replace(from, () => to);
    n++;
  }
  if (n) {
    writeFileSync(f, s);
    console.log('geometry: book in the main save, ' + n + ' edits');
  }
}

// 24. Permanent board identities (kravspesifikasjon T2.10–T2.12).
//  The 65 two-light boards that took the keys of surplus easy boards (step 12) are new puzzles.
//  They get revision 2: their payouts book under board:<key>@2:<medal>, so solving the new puzzle
//  pays like any new board, and the old puzzle's payout stays in the ledger without paying again.
//  A save from before (boardRevision < 3) is moved over once, in validSave35, so it also runs for
//  an imported backup: the old medals go to g13.retired3 (history, no stars), chapters that were
//  open stay open (g13.unlocked), started attempts on those boards are cleared, lumen is untouched.
//  The board-revision check of the earlier change (A2) is made to accept a later revision.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  const rev = ['R4k2_form_9_a9abd80312a31fff','R4k2_form_9_f483c1973a6b5e5b','R4k2_form_9_d70484e8e895e35d','R4k2_form_9_f6d7badd7246741f','R4k2_form_9_ab5e0eed98fe8163','R4k2_form_9_94df28216c9cf28e','R4k2_form_9_48517087b1d158f5','R4k2_form_9_f563a35baa54cc64','R4k2_form_9_9856f92ad8c9b2b0','R4k2_form_9_2ed50e0245fe26e8','R4k2_form_10_808e28694f3ebbd7','R4k2_form_10_324ca6e321e30332','R4k2_classic_9_c5d8e29c1895d1b2','R4k2_classic_9_2894b35d08583881','R4k2_classic_9_b06c56a9237abaca','R4k2_classic_9_654e57fadf4d7136','R4k2_classic_9_90f9196bc5ea3665','R4k2_classic_9_fdc2041cfca15807','R4k2_classic_9_31e76d26c9e05f27','R4k2_classic_9_7531e1e539b13cf5','R4k2_cube_4_7e4f37c4f0405b70','R4k2_cube_4_721f6152a84db08c','R4k2_cube_4_b366e6879dcbea93','R4k2_cube_4_3b510317a51ee55e','R4k2_cube_4_9e8f315b02f9e673','R4k2_cube_4_86ccc34d20fe4bbc','R4k2_cube_4_7754cc40350335ea','R4k2_cube_4_3435f9a011037c9b','R4k2_cube_4_27312f592f7d0411','R4k2_cube_4_19211d3f573261ad','R4k2_sphere_6_b882d9ce83bdcb5a','R4k2_sphere_6_83b27cb82f05a9c2','R4k2_sphere_6_b358c27ed250ff09','R4k2_sphere_6_a7fb45a44164c97e','R4k2_sphere_6_26a1368835950417','R4k2_sphere_6_8ef727976ecd01f2','R4k2_sphere_6_b56725a5cec57bff','R4k2_sphere_6_81c38294607aa091','R4k2_sphere_6_39b2720a8aaf0f5f','R4k2_sphere_7_c76c77172495b124','R4k2_sphere_7_705c31684f318608','R4k2_sphere_7_7aec39c47c6cf998','R4k2_sphere_7_a38d752d09fe7051','R4k2_sphere_7_2238c0d880e7330f','R4k2_sphere_7_1a36e962d3460e64','R4k2_sphere_7_02b6a52672690b51','R4k2_sphere_7_160df3917777f639','R4k2_sphere_7_0a2a8dd92b9fe50b','R4k2_sphere_8_78eaaeb2dca63931','R4k2_cyl_6_5283642dd1a7c4aa','R4k2_cyl_6_0c789f6a28c62b2f','R4k2_cyl_6_4e9918c3471666cb','R4k2_cyl_6_4a95897d68520e74','R4k2_cyl_6_49077ad848225214','R4k2_cyl_6_c213a84ea3568065','R4k2_cyl_6_478036932a75a24e','R4k2_cyl_6_169d5b97b949df51','R4k2_cyl_6_df786791564eff79','R4k2_cyl_6_04c65b16e18ef078','R4k2_cyl_7_ed37a03e2f8f6169','R4k2_cyl_7_1d8f6aedadca1f6e','R4k2_cyl_7_ba839897686b84e9_s1','R4k2_cyl_8_c37e597a1e3c81c6','R4k2_cyl_8_4cec715580461de3_s14','R4k2_cyl_8_9bc40b43d6989987'];
  const helpers =
    "function glBoardRev3(){return glBoardRev3.s||(glBoardRev3.s=new Set(" + JSON.stringify(rev) + "))}" +
    "function glBoardId(k){return glBoardRev3().has(k)?k+'@2':k}" +
    "function glA3Upgrade(raw){const e=raw?.g13;if(!e||typeof e!=='object'||e.boardRevision>=3)return;const rev=glBoardRev3();" +
    "try{for(const c of G13.D.chapters)if(c.chapter>1&&G13.open({...G13.fresh(e.lastDay),...e,unlocked:e.unlocked||{},entitlements:e.entitlements||{},ranks:e.ranks||{},played:e.played||{}},c))(e.unlocked??={})[c.family+':'+c.chapter]=true;}catch{}" +
    "e.retired3??={};for(const k of rev){if(e.ranks?.[k]){e.retired3[k]=e.ranks[k];delete e.ranks[k];}if(e.played)delete e.played[k];if(e.master)delete e.master[k];if(raw.attempts)delete raw.attempts[k];if(raw.medals45)delete raw.medals45[k];if(raw.bestTimes)delete raw.bestTimes[k];}" +
    "for(const id of Object.keys(e.modeAttempts||{}))if(rev.has(id.split(':').at(-1)))delete e.modeAttempts[id];if(rev.has(e.lastBoard))e.lastBoard=null;e.boardRevision=3;}" +
    "const glA3ValidBase=validSave35;validSave35=function(v){if(v?.g13&&!(v.g13.boardRevision>=3)){const raw=JSON.parse(JSON.stringify(v));glA3Upgrade(raw);return glA3ValidBase(raw);}return glA3ValidBase(v);}; ";
  const edits = [
    ['needs=raw.g13?.boardRevision!==2', 'needs=!(raw.g13?.boardRevision>=2)'],
    ['function glA2Upgrade(e){if(e.boardRevision===2)return e;', 'function glA2Upgrade(e){if(e.boardRevision>=2)return e;'],
    // step 28 raises it again, to 4
    ['chapterRevision:3,boardRevision:2,boardOrderRevision:4', 'chapterRevision:3,boardRevision:3,boardOrderRevision:4', 'function glBoardRev4('],
    ["t.id==='board:'+k+':'+r", "t.id==='board:'+glBoardId(k)+':'+r"],
    ["'board:'+k+':'+r;if(book(", "'board:'+glBoardId(k)+':'+r;if(book("],
    // step 28 puts its own helpers between these, so the helpers being there is what counts
    ['const glA2ValidBase=validSave35;', helpers + 'const glA2ValidBase=validSave35;', 'function glA3Upgrade(raw){'],
    // the backup check (GLP36Backup.shape) reads the board key from a payout id: strip the revision
    ['(!!m&&historicalBoard(m[1],boardFor))', "(!!m&&historicalBoard(m[1].replace(/@\\d+$/,''),boardFor))"],
    // a daily solved after midnight is paid for the day it was started (fase 1, T1.4): the payout is
    // booked on the day after, so the backup check accepts a payout day after the daily's date
    // the backup check compares the record before and after loading: it must see the move too
    ['shape(raw,boardFor);glCP19Migrate(raw);const out=normalize(copy(raw));', 'shape(raw,boardFor);glCP19Migrate(raw);glA3Upgrade(raw);const out=normalize(copy(raw));', 'function glBoardRev4('],
    ['(a&&a[1]===t.detail&&a[2]===t.day&&own(e[a[1]],a[2]))', '(a&&a[1]===t.detail&&a[2]<=t.day&&own(e[a[1]],a[2]))'],
    ['const m=/^board:(.+):[123]$/.exec(t.id);if(m&&at.get(m[1])?.c.family===f)return m[1];', "const m=/^board:(.+?)(?:@\\d+)?:[123]$/.exec(t.id);if(m&&at.get(m[1])?.c.family===f)return m[1];"],
  ];
  let n = 0;
  for (const [from, to, later] of edits) {
    if (s.includes(to) || (later && s.includes(later))) continue;
    if (s.split(from).length !== 2) throw new Error('step 24 hook not found once: ' + from.slice(0, 60));
    s = s.replace(from, () => to);
    n++;
  }
  if (n) {
    writeFileSync(f, s);
    console.log('board identities: ' + n + ' edits');
  }
}

// 25. A clock that was set too far ahead (kravspesifikasjon T2.13).
//  The day only moves forward (step 22), so a player who opened the game with the clock set ahead
//  stays on that day until it really comes. glClockBack moves the game back to the phone's date,
//  on the player's request (src/daily/dayChange.ts): rewards and medals stay, the dailies already
//  played on later dates stay in the record (so they never pay again), and the streak counts only
//  days up to today. It is refused when an archive day on or after today was bought, because the
//  save rules need archive days before the game's date. The rule "the last daily is not after the
//  game's date" is dropped for this; every other save rule stays.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  const edits = [
    ['need(e.lastDaily===null||e.lastDaily<=e.lastDay);', '/* T2.13: the last daily may lie after the game day (step 25) */'],
    [
      'for(let x=e.lastDaily;has(x);x=date(x,-1))run++;e.streak=Math.max(e.streak,run);return e.streak;}',
      'for(let x=e.lastDaily<e.lastDay?e.lastDaily:e.lastDay;has(x);x=date(x,-1))run++;e.streak=e.lastDaily>e.lastDay?Math.max(1,run):Math.max(e.streak,run);return e.streak;}',
    ],
    [
      'window.glDailyResumable=glDailyResumable;',
      "window.glDailyResumable=glDailyResumable; function glClockBackState(today){const e=gl27E();if(typeof today!=='string'||!/^\\d{4}-\\d{2}-\\d{2}$/.test(today)||!(today<e.lastDay))return null;const blocked=Object.keys(e.archive||{}).some(d=>d>=today)||Object.keys(e.archive2||{}).some(d=>d>=today);return {phone:today,game:e.lastDay,blocked};} function glClockBack(today){const st=glClockBackState(today);if(!st||st.blocked)return false;const e=gl27E(),before=G13.copy(e);e.lastDay=today;e.freeDay=today;e.freeUsed=false;const has=x=>!!e.daily[x]||!!e.daily2?.[x];const past=[...new Set([...Object.keys(e.daily),...Object.keys(e.daily2||{})])].filter(d=>d<=today).sort();let run=0;for(let x=past.at(-1);x&&has(x);x=G13.date(x,-1))run++;if(e.lastDaily)e.streak=Math.max(1,run);try{validSave35(JSON.parse(JSON.stringify(save35)));}catch{save35.g13=before;return false;}write35();return true;} window.glClockBackState=glClockBackState;window.glClockBack=glClockBack;",
    ],
  ];
  let n = 0;
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    if (s.split(from).length !== 2) throw new Error('step 25 hook not found once: ' + from.slice(0, 60));
    s = s.replace(from, () => to);
    n++;
  }
  if (n) {
    writeFileSync(f, s);
    console.log('clock back: ' + n + ' edits');
  }
}

// 26. One economy and one medal rule (kravspesifikasjon fase 3, T3.1–T3.4, T3.7).
//  a) Geometry pays from the economy engine: the same shares and rounding as every other family
//     (GLEconomy.engine.rewardsFromGold), not a table typed into 117.js.
//  b) The medal press limits live in one place, src/economy/engine.ts (pressLimits, medalFor):
//     the flat and lantern boards (063.js) and the geometry boards (117.js) both call it.
//  c) The Mesterprøve continue price comes from config.json (masterContinue), in the game and in
//     the price sheet. Its value is unchanged.
//  d) Reveal checks the balance against the reveal price, not an old number.
{
  const js = (n) => join(root, 'public/legacy/js', n);
  const files = {
    '063.js': [
      ['function pressLimits(n){return {n,gold:n+Math.floor(n/10),silver:n+Math.max(2,Math.ceil(n*.25))}}', 'function pressLimits(n){return GLEconomy.engine.pressLimits(n)}'],
      ['if(e.balance<10)return false;', 'if(e.balance<GLEconomy.reveal)return false;'],
      [
        "GL34.t('master.continuePrice',{n:40}),40,'master:'+k,()=>G13.spend(e,40,'master_continue',k)",
        "GL34.t('master.continuePrice',{n:GLEconomy.masterContinue}),GLEconomy.masterContinue,'master:'+k,()=>G13.spend(e,GLEconomy.masterContinue,'master_continue',k)",
      ],
    ],
    '117.js': [
      ['grade=(n,p)=>p<=n+Math.floor(n/10)?3:p<=n+Math.max(2,Math.ceil(n*.25))?2:1;', 'grade=(n,p)=>GLEconomy.engine.medalFor(n,p);'],
      ['Math.round(pay*[0,.65,.85,1][rank])', 'GLEconomy.engine.rewardsFromGold(pay)[rank]'],
      ['Math.round(b.pay*[0,.65,.85,1][x.rank])', 'GLEconomy.engine.rewardsFromGold(b.pay)[x.rank]'],
      ['Math.round(bank[x.i].pay*[0,.65,.85,1][x.rank])', 'GLEconomy.engine.rewardsFromGold(bank[x.i].pay)[x.rank]'],
    ],
    '074-glP32BPresentation.js': [['[t.master,40]', '[t.master,GLEconomy.masterContinue]']],
  };
  // e) the receipt (T3.8): the result sheet passes the medal held before, so an improvement reads
  //    as an upgrade; the geometry result passes what it paid and its limits from the engine
  files['117.js'].push(
    ['const first37=!book.medals[book.idx];', 'const first37=!book.medals[book.idx];s.prev37=book.medals[book.idx]||0;'],
    [
      'gold:n+Math.floor(n/10),silver:n+Math.max(2,Math.ceil(n*.25))},{',
      "gold:GLEconomy.engine.pressLimits(n).gold,silver:GLEconomy.engine.pressLimits(n).silver,base:reopened?0:Math.max(0,s.reward||0),previous:s.prev37||0,mode:'normal'},{",
    ],
  );
  // (the normal result sheet's previous medal is passed in step 9)
  let n = 0;
  for (const [name, edits] of Object.entries(files)) {
    let s = read(js(name));
    let m = 0;
    for (const [from, to] of edits) {
      if (s.includes(to)) continue;
      const parts = s.split(from);
      if (parts.length < 2) throw new Error('step 26 hook not found in ' + name + ': ' + from.slice(0, 60));
      // the price sheet exists in more than one copy of 074; every copy changes
      if (parts.length > 2 && name !== '074-glP32BPresentation.js') throw new Error('step 26 hook not unique in ' + name + ': ' + from.slice(0, 60));
      s = parts.join(to);
      m++;
    }
    if (m) {
      writeFileSync(js(name), s);
      n += m;
    }
  }
  if (n) console.log('economy and medals: ' + n + ' edits');
}

// 27. Rosett has one rule text (fase 4). The engine (function blocked in 117.js) lets the sectors
//     wrap: the last sector touches the first, all the way round. The rules sheet said
//     "over toppen", the board footer "rundt sirkelen"; both now say "rundt sirkelen".
{
  const f = join(root, 'public/legacy/js', '117.js');
  let s = read(f);
  const from = "t('Ett lys per ring, sektor og farge. Lys kan ikke berøre hverandre, heller ikke diagonalt over toppen.','One light per ring, sector and color. No touching, even diagonally across the top.')";
  const to = "t('Ett lys per ring, sektor og farge. Lys kan ikke berøre hverandre, heller ikke diagonalt rundt sirkelen.','One light per ring, sector and color. Lights cannot touch, including diagonally around the circle.')";
  if (!s.includes(to)) {
    once(s, from, 'step 27 Rosett rule');
    writeFileSync(f, s.replace(from, () => to));
    console.log('Rosett: one rule text');
  }
}

// 28. Two boards replaced in fase 4 (B3: every board can be solved with at most one hypothesis
//     level). Their new layouts come in through step 12 (two-light-kuber.json and
//     two-light-klassisk.json, marked "fase4"). Like the boards of step 24 they are new puzzles
//     under an old key, so they get the next revision: payouts book under board:<key>@3:<medal>.
//     A save from before (boardRevision < 4) is moved over once, as in step 24: the old medals go
//     to g13.retired4 (history, no stars), open chapters stay open, attempts on those boards are
//     cleared (an attempt on the old layout would not pass the save check), lumen is untouched.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  const rev4 = ['R4k2_cube_4_621f2318eb957fd2', 'R4daily2_classic_10_a1c6d4d0243395c8'];
  // an earlier run of step 22 added glDailyResumable a second time (after step 25 had moved its
  // marker); the second copy, just before gl27Enter, is taken out again
  {
    const head = 'function glDailyResumable(d){', tailMark = 'window.glDailyResumable=glDailyResumable; function gl27Enter(';
    const first = s.indexOf(head), second = s.indexOf(head, first + 1);
    if (second >= 0) {
      const end = s.indexOf(tailMark, second);
      if (end < 0 || s.indexOf(head, second + 1) >= 0) throw new Error('step 28: second glDailyResumable not where expected');
      s = s.slice(0, second) + s.slice(end + 'window.glDailyResumable=glDailyResumable; '.length);
      writeFileSync(f, s);
      console.log('daily: duplicate glDailyResumable removed');
    }
  }
  // one move per revision: rev 4 (two B3 boards), rev 5 (the sphere that was a copy of another)
  const move = (r, keys) =>
    "function glBoardRev" + r + "(){return glBoardRev" + r + ".s||(glBoardRev" + r + ".s=new Set(" + JSON.stringify(keys) + "))}" +
    "function glA" + r + "Upgrade(raw){const e=raw?.g13;if(!e||typeof e!=='object'||e.boardRevision>=" + r + ")return;glA" + (r - 1) + "Upgrade(raw);const rev=glBoardRev" + r + "();" +
    "try{for(const c of G13.D.chapters)if(c.chapter>1&&G13.open({...G13.fresh(e.lastDay),...e,unlocked:e.unlocked||{},entitlements:e.entitlements||{},ranks:e.ranks||{},played:e.played||{}},c))(e.unlocked??={})[c.family+':'+c.chapter]=true;}catch{}" +
    "e.retired" + r + "??={};for(const k of rev){if(e.ranks?.[k]){e.retired" + r + "[k]=e.ranks[k];delete e.ranks[k];}if(e.played)delete e.played[k];if(e.master)delete e.master[k];if(raw.attempts)delete raw.attempts[k];if(raw.medals45)delete raw.medals45[k];if(raw.bestTimes)delete raw.bestTimes[k];}" +
    "for(const id of Object.keys(e.modeAttempts||{}))if(rev.has(id.split(':').at(-1)))delete e.modeAttempts[id];if(rev.has(e.lastBoard))e.lastBoard=null;e.boardRevision=" + r + ";}" +
    // no new const here: a lexical name in this block turns the earlier repeated function
    // declarations of 063.js into a syntax error, so the wrapper keeps its base in a closure
    "validSave35=(base=>function(v){if(v?.g13&&!(v.g13.boardRevision>=" + r + ")){const raw=JSON.parse(JSON.stringify(v));glA" + r + "Upgrade(raw);return base(raw);}return base(v);})(validSave35); ";
  const rev5 = ['bank41_sphere_012'];
  // fase 5B (tools/difficulty/rev7-keys.json)
  const rev7 = ["A2_bank41_shaped_008", "A2_bank42_sphere_014", "A2_bank43_sphere_021", "A2_final51_cylinder_10_1_5102_034", "A2_final51_cylinder_12_1_5111_005", "A2_final51_easy_shaped_8_1_5217_008", "A2_final51_linked_7_4_5112_037", "A2_final51_shaped_10_1_5108_028", "bank41_cylinder_005", "bank41_cylinder_009", "bank41_sphere_015", "bank42_cube_044", "bank43_linked_031", "bank43_shaped_008", "final51_fresh_independent_9_4_5191_061", "final51_linked_6_6_5105_015", "final51_linked_6_6_5105_031", "final51_shaped_10_1_5108_009"];
  const rev6 = ['R4gen_0_823228824a627a602378', 'R4gen_0_a33bdebaceada3862446', 'R4gen_0_e484acb319cc04e60273', 'R4k2_cyl_7_4652689e809d35ff_s3', 'R4k2_cyl_7_f8f79ce7ce42d5d4', 'R4k2_sphere_7_0f9d3c276efd58b5', 'bank42_shaped_002', 'bank42_shaped_019', 'bank42_shaped_024', 'bank43_shaped_015', 'bank43_shaped_021', 'bank43_shaped_025', 'cal38_classic_003', 'cal38_shaped_024', 'cal39_shaped_024', 'small_p02'];
  const helpers = move(4, rev4);
  // revision 7 also moved boards between chapters: which chapters were open is worked out with the
  // chapters as they were (tools/difficulty/rev7-oldchapters.json), so nothing open closes
  const old7 = JSON.parse(read(join(root, 'tools/difficulty/rev7-oldchapters.json')));
  const move7 = move(7, rev7).replace(
    "try{for(const c of G13.D.chapters)",
    "const keep7=G13.D.chapters.map(c=>c.keys),old7=" + JSON.stringify(old7) + ";try{G13.D.chapters.forEach(c=>{const k=old7[c.family+':'+c.chapter];if(k)c.keys=k});for(const c of G13.D.chapters)",
  ).replace("(e.unlocked??={})[c.family+':'+c.chapter]=true;}catch{}", "(e.unlocked??={})[c.family+':'+c.chapter]=true;}catch{}finally{G13.D.chapters.forEach((c,i)=>c.keys=keep7[i])}");
  if (!move7.includes('finally{G13.D.chapters')) throw new Error('step 28: revision 7 chapter swap not applied');
  const edits = [
    ["function glBoardId(k){return glBoardRev3().has(k)?k+'@2':k}", "function glBoardId(k){return glBoardRev4().has(k)?k+'@3':glBoardRev3().has(k)?k+'@2':k}", 'function glBoardRev5('],
    ['chapterRevision:3,boardRevision:3,boardOrderRevision:4', 'chapterRevision:3,boardRevision:4,boardOrderRevision:4', 'function glBoardRev5('],
    ['const glA2ValidBase=validSave35;', helpers + 'const glA2ValidBase=validSave35;', 'function glA4Upgrade(raw){'],
    ['shape(raw,boardFor);glCP19Migrate(raw);glA3Upgrade(raw);const out=normalize(copy(raw));', 'shape(raw,boardFor);glCP19Migrate(raw);glA3Upgrade(raw);glA4Upgrade(raw);const out=normalize(copy(raw));', 'glA4Upgrade(raw);glA5Upgrade(raw);'],
    // revision 5
    ["function glBoardId(k){return glBoardRev4().has(k)?k+'@3':", "function glBoardId(k){return glBoardRev5().has(k)||glBoardRev4().has(k)?k+'@3':", 'function glBoardRev6('],
    ['chapterRevision:3,boardRevision:4,boardOrderRevision:4', 'chapterRevision:3,boardRevision:5,boardOrderRevision:4', 'function glBoardRev6('],
    ['const glA2ValidBase=validSave35;', move(5, rev5) + 'const glA2ValidBase=validSave35;', 'function glA5Upgrade(raw){'],
    ['glA3Upgrade(raw);glA4Upgrade(raw);const out=', 'glA3Upgrade(raw);glA4Upgrade(raw);glA5Upgrade(raw);const out=', 'function glBoardRev6('],
    // revision 6: the 16 boards that repeated a solution pattern too often in their chapter. Some of
    // them were @2 already (step 24), so these get @4.
    ["function glBoardId(k){return glBoardRev5()", "function glBoardId(k){return glBoardRev6().has(k)?k+'@4':glBoardRev5()", 'function glBoardRev7('],
    ['chapterRevision:3,boardRevision:5,boardOrderRevision:4', 'chapterRevision:3,boardRevision:6,boardOrderRevision:4', 'function glBoardRev7('],
    ['const glA2ValidBase=validSave35;', move(6, rev6) + 'const glA2ValidBase=validSave35;', 'function glA6Upgrade(raw){'],
    ['glA4Upgrade(raw);glA5Upgrade(raw);const out=', 'glA4Upgrade(raw);glA5Upgrade(raw);glA6Upgrade(raw);const out=', 'function glBoardRev7('],
    // revision 7 (fase 5B): one-light boards replaced for difficulty model v1; @5 (some had @4)
    ["function glBoardId(k){return glBoardRev6()", "function glBoardId(k){return glBoardRev7().has(k)?k+'@5':glBoardRev6()"],
    ['chapterRevision:3,boardRevision:6,boardOrderRevision:4', 'chapterRevision:3,boardRevision:7,boardOrderRevision:4'],
    ['const glA2ValidBase=validSave35;', move7 + 'const glA2ValidBase=validSave35;', 'function glA7Upgrade(raw){'],
    ['glA5Upgrade(raw);glA6Upgrade(raw);const out=', 'glA5Upgrade(raw);glA6Upgrade(raw);glA7Upgrade(raw);const out='],
  ];
  let n = 0;
  for (const [from, to, later] of edits) {
    if (s.includes(to) || (later && s.includes(later))) continue;
    once(s, from, 'step 28');
    s = s.replace(from, () => to);
    n++;
  }
  if (n) {
    writeFileSync(f, s);
    console.log('fase 4 replacements: ' + n + ' edits');
  }
}

// 29. Geometry boards by permanent id (fase 5B, approved 28.12.2026). Until now a geometry board was
//     its place in the bank: chapter and number came from the index, and medals and payouts were
//     keyed by it, so no board could move. Every entry gets an id (its index in the original bank,
//     so payouts keep exactly their old names); the bank is put in campaign order from
//     scripts/legacy/geo-bank-5b.json, new puzzles get ids from 1000 and the puzzles they replace
//     stay after the 560 campaign places. The two-light campaign of each family has four chapters.
//     Payouts book under geometry36:<id>:<medal>; src/save/geoBook.ts moves a saved book over once.
{
  const f = join(root, 'public/legacy/js', '117.js');
  let s = read(f);
  const head = "const bank=JSON.parse('";
  const a = s.indexOf(head);
  if (a < 0 || s.indexOf(head, a + 1) >= 0) throw new Error('117.js: bank not found once');
  const b = s.indexOf("')", a);
  const bank = JSON.parse(s.slice(a + head.length, b).replace(/\\u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\'/g, "'"));
  const plan = JSON.parse(read(join(root, 'scripts/legacy/geo-bank-5b.json')));
  let changed = false;
  if (!bank.every((x) => x.id !== undefined)) {
    // first run: ids from the original order, and the estimated seconds baked in from the table
    // that was indexed by place
    const sa = s.indexOf('bank.forEach((b,i)=>b.sec=[');
    const se = s.indexOf('][i])', sa);
    if (sa < 0 || se < 0) throw new Error('117.js: seconds table not found');
    const secs = JSON.parse(s.slice(sa + 'bank.forEach((b,i)=>b.sec='.length, se + 1));
    bank.forEach((x, i) => { x.id = String(i); x.sec = secs[i]; });
    const byId = new Map(bank.map((x) => [x.id, x]));
    for (const [id, n] of Object.entries(plan.new)) byId.set(id, { ...byId.get(n.from), id, reg: n.reg, logic: n.logic });
    const next = plan.order.map((id) => {
      const x = byId.get(String(id));
      if (!x) throw new Error('geo-bank-5b.json: no board ' + id);
      return x;
    });
    if (new Set(plan.order).size !== plan.order.length) throw new Error('geo-bank-5b.json: an id twice');
    // chapter and number from the place: Ett lys 8 chapters of 10, To lys 4; the rest is outside
    next.forEach((x, i) => {
      if (i < 560) {
        const p = i % 140, two = p >= 80, q = two ? p - 80 : p;
        x.ch = two && q >= 40 ? 0 : Math.floor(q / 10) + 1;
        x.pos = x.ch ? (q % 10) + 1 : 0;
      } else {
        x.ch = 0;
        x.pos = 0;
      }
    });
    const text = JSON.stringify(next).replace(/'/g, "\\'");
    s = s.slice(0, a + head.length) + text + s.slice(b);
    changed = true;
  }
  const edits = [
    ['bank.forEach((b,i)=>b.sec=[', 'bank.forEach((b,i)=>b.sec??=['],
    ['l=m?60:80,medals=read36()', 'l=m?40:80,medals=read36()'],
    ['const a=offset(f,mode),end=a+(mode?60:80)', 'const a=offset(f,mode),end=a+(mode?40:80)'],
    ['chapters:Array.from({length:m?6:8}', 'chapters:Array.from({length:m?4:8}'],
    ['max=m?6:8', 'max=m?4:8'],
    ["const e=gl27E(),prefix='geometry36:'+i+':'", "const e=gl27E(),gid=window.glGeoIdOf?window.glGeoIdOf(i):String(i),prefix='geometry36:'+gid+':'"],
    ["G13.book(e,prefix+rank,amount,'geometry36',String(i))", "G13.book(e,prefix+rank,amount,'geometry36',gid)"],
    ["bank.forEach(b=>{b.pay=Math.max(GLEconomy.minBoard,Math.round(GLEconomy.rate*b.sec/60))})", "bank.forEach(b=>{b.pay=Math.max(GLEconomy.minBoard,Math.round(GLEconomy.rate*b.sec/60))});window.glGeoIdOf=i=>bank[i]?.id??String(i);window.glGeoIds=()=>bank.map(b=>b.id);"],
  ];
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    once(s, from, 'step 29');
    s = s.replace(from, () => to);
    changed = true;
  }
  if (changed) {
    writeFileSync(f, s);
    console.log('geometry: permanent ids, campaign order, four two-light chapters');
  }
}

// 30. Ads (B8, format B): G13.canAd takes its limits from the economy config through window.GLAds
//     (src/ads/ads.ts) and asks it whether an ad is loaded. gl27Ad shows the real ad instead of
//     the test dialog. Without GLAds (a browser without the fake) the game behaves as before.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  let changed = false;
  const dialog = "yes=await gl19Dialog({title:GL34.t('hintMenu.testAdTitle'),text:GL34.t('hintMenu.testAdText',{reward:GL34.t('hintMenu.testAd'+({double:'Double',hint:'Hint',master:'Master',inter:'Inter'}[kind]))}),primary:GL34.t('hintMenu.testAdConfirm')});";
  const edits = [
    [
      "function canAd(e,session,kind,mode='normal',id=null){if(GLP36_PLAYER||!e.testAds||session.pending",
      "function canAd(e,session,kind,mode='normal',id=null){const ads=window.GLAds,R=ads?.rules||{first:900,gap:360,boards:2,double:5,hint:5};if(!(ads?ads.available(kind):!GLP36_PLAYER&&e.testAds)||session.pending",
    ],
    ["if(kind==='double')return a.double<5&&", "if(kind==='double')return a.double<R.double&&"],
    ["if(kind==='hint')return a.hint<5;", "if(kind==='hint')return a.hint<R.hint;"],
    [
      "session.active>=900&&session.active-session.lastInter>=360&&session.boards-session.lastBoard>=2",
      "session.active>=R.first&&session.active-session.lastInter>=R.gap&&session.boards-session.lastBoard>=R.boards",
    ],
    [dialog, 'yes=window.GLAds?await window.GLAds.show(kind):await ' + dialog.slice('yes=await '.length)],
    ['async function gl27Ad(kind,id=null){', "function glAdT(nb,en){return GL34.language==='en'?en:nb;} async function gl27Ad(kind,id=null){"],
    [
      "if(!GLP36_PLAYER&&x.adId){const b=gl27Button(GL34.t('result.testDouble'),async()=>{if(await gl27Ad('double',x.adId)){b.textContent=GL34.t('result.testDoubleReceived');",
      "if((window.GLAds||!GLP36_PLAYER)&&x.adId&&G13.canAd(e,gl27Session,'double',gl27Mode,x.adId)){const b=gl27Button(glAdT('Se en reklame og doble lumen','Watch an ad to double your lumen'),async()=>{if(await gl27Ad('double',x.adId)){b.textContent=glAdT('Lumen doblet','Lumen doubled');",
    ],
    [
      `if(!PRODUCTION&&G13.canAd(gl27E(),gl27Session,'hint',gl27Mode))x.panel.append(gl27Button(GL34.t("hintMenu.testAd")`,
      `if((window.GLAds||!PRODUCTION)&&G13.canAd(gl27E(),gl27Session,'hint',gl27Mode))x.panel.append(gl27Button(window.GLAds?glAdT('Se en reklame for et gratis hint','Watch an ad for a free hint'):GL34.t("hintMenu.testAd")`,
    ],
    [
      "x.panel.append(gl27Button(GL34.t('hintMenu.testMasterButton'),",
      "x.panel.append(gl27Button(window.GLAds?glAdT('Se en reklame for tre nye liv','Watch an ad for three new lives'):GL34.t('hintMenu.testMasterButton'),",
    ],
  ];
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    once(s, from, 'step 30');
    s = s.replace(from, () => to);
    changed = true;
  }
  if (changed) {
    writeFileSync(f, s);
    console.log('ads: limits from the config, real ads through GLAds');
  }
}

// 31. Glass wave (press response, test build only): hooks in the CP15 plates, which are the plates
//     actually drawn on a classic board (the older cells[].mesh are hidden behind them). Every hook
//     does nothing unless window.GLWave exists (src/game/glassWave.ts, loaded only in the test build).
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  let changed = false;
  const edits = [
    [
      "const F={cp15:true,classic:true,lit:[],g,root,cs:original,curved,k,rows,cols,tiles:[],won:-1e9,solved:new Map(),full:false};",
      "const F={cp15:true,classic:true,lit:[],g,root,cs:original,curved,k,rows,cols,tiles:[],won:-1e9,solved:new Map(),full:false};if(window.GLWave)GLWave.board(F);",
    ],
    ["m.customProgramCacheKey=()=>'glasslight18-'+k;", "const glW=window.GLWave;m.customProgramCacheKey=()=>'glasslight18-'+k+(glW?'w':'');"],
    ["sh.uniforms.gl18State=state;", "sh.uniforms.gl18State=state;if(glW)Object.assign(sh.uniforms,glW.U);"],
    [
      "  #include <opaque_fragment>`);\n };\n return state.value;\n}",
      "  #include <opaque_fragment>`);\n  if(glW){sh.vertexShader=glW.vert(sh.vertexShader);sh.fragmentShader=glW.frag(sh.fragmentShader);}\n };\n return state.value;\n}",
    ],
    ["if(on&&!t.lit){t.lit=true;t.lAt=F.started?now:-1e9;}", "if(on&&!t.lit){t.lit=true;t.lAt=F.started?now:-1e9;if(F.started&&window.GLWave)GLWave.hit(F,t,now);}"],
    [
      "function update(F,now,dt,getS,doneIn,cel){const S=STYLES[F.k],k=F.k,TX=texs(),GE=geos(),quiet=!!reduced||s4Motion.matches;",
      "function update(F,now,dt,getS,doneIn,cel){const S=STYLES[F.k],k=F.k,TX=texs(),GE=geos(),quiet=!!reduced||s4Motion.matches;if(window.GLWave)GLWave.frame(F,now,quiet||!!cel);",
    ],
    ["else if(k==='knapp'||k==='sjo')t.me.rotation.x=.038*t.pd;", "else if(k==='knapp'||k==='sjo')t.me.rotation.x=.038*t.pd;if(window.GLWave)GLWave.pose(F,t,k);"],
  ];
  for (const [from, to] of edits) {
    if (s.includes(to) && (to.includes(from) || !s.includes(from))) continue; // done (a copy of "to" elsewhere does not count while "from" is still there)
    once(s, from, 'step 31');
    s = s.replace(from, () => to);
    changed = true;
  }
  if (changed) {
    writeFileSync(f, s);
    console.log('glass wave: hooks in the CP15 plates (inactive without window.GLWave)');
  }
}

// 32. Vibration in the app: the game's haptic() went to navigator.vibrate, which the Android app
//     does not carry out. With the native plugin present (window.GLHaptics.native) it now plays the
//     phone's own effects. The setting and guards are unchanged.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  const from = "$('#haptic').checked)try{navigator.vibrate?.(ms)}catch{}}";
  // In the app the light, invalid, side and board vibrations are Glasslight's tactile profiles
  // (src/game/tactile.ts, raised in step 33); here only the patterns pass to them, the light's
  // own 22 ms goes quiet (the light raises its profile itself) and short ticks stay ticks.
  const to = "$('#haptic').checked)try{const glH=window.GLHaptics;if(glH&&glH.native){if(Array.isArray(ms))window.GLTactile?.event(ms.length>=5?'board':'invalid');else if(ms<=12)glH.play({kind:'tick'})}else navigator.vibrate?.(ms)}catch{}}";
  if (!s.includes(to)) {
    once(s, from, 'step 32');
    s = s.replace(from, () => to);
    writeFileSync(f, s);
    console.log('vibration: the phone\'s own effects in the app');
  }
}

// 33. Tactile profiles (src/game/tactile.ts): a light set or taken away raises its profile in the
//     same moment as its sound, and a completed side or board raises its own. All of one action
//     are gathered there, and only the strongest plays.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  let changed = false;
  const tac = (k) => `window.GLTactile?.event('${k}',$('#haptic').checked&&!s4Restoring);`;
  const edits = [
    [
      "if(!before.includes(c.id)&&after.includes(c.id))sound('on');else if(before.includes(c.id)&&!after.includes(c.id))sound('off');",
      `if(!before.includes(c.id)&&after.includes(c.id)){sound('on');${tac('on')}}else if(before.includes(c.id)&&!after.includes(c.id)){sound('off');${tac('off')}}`,
    ],
    [
      "function checkCompletion(origin){const n=selectedIds().length;if(!completedAll()){finishLatched=false;if(lantern&&!globalCube()&&n===N)sideReward(origin);return;}if(!finishLatched){if(lantern&&!globalCube()&&n===N)sideReward(origin,true);finishLatched=true;",
      `function checkCompletion(origin){const n=selectedIds().length;if(!completedAll()){finishLatched=false;if(lantern&&!globalCube()&&n===N){sideReward(origin);${tac('side')}}return;}if(!finishLatched){if(lantern&&!globalCube()&&n===N)sideReward(origin,true);${tac('board')}finishLatched=true;`,
    ],
  ];
  for (const [from, to] of edits) {
    if (s.includes(to) && (to.includes(from) || !s.includes(from))) continue; // done (a copy of "to" elsewhere does not count while "from" is still there)
    once(s, from, 'step 33');
    s = s.replace(from, () => to);
    changed = true;
  }
  if (changed) {
    writeFileSync(f, s);
    console.log('tactile profiles: light, side and board raise their own');
  }
}

// 34. Power (approved 29.12.2026): nothing is drawn that the player would not see change.
//     a) CP15 plates marked the board as changed after every frame, so it was drawn again and again
//        while the player sat and thought. Now only while one of its own animations runs (busy()).
//     b) A completed side kept the game busy for good; now only through its 400 ms transition.
//     c) The old sky (sky36) went on moving its layers and drawing its stars every frame behind
//        the new atmosphere (glAtm11), which hides it; it now rests while the new one is shown.
//     d) The new atmosphere draws 15 times a second during play (30 in the menus), or as set in the
//        hidden measurement view; its drawings are counted there.
//     e) Rosette, honeycomb, Möbius and torus boards (their own renderer) draw only when something
//        changes, and no longer turn by themselves during play (still on the result screen).
{
  const patch = (name, edits, label) => {
    const f = join(root, 'public/legacy/js', name);
    let s = read(f);
    let changed = false;
    for (const [from, to] of edits) {
      if (s.includes(to) && (to.includes(from) || !s.includes(from))) continue; // done (a copy of "to" elsewhere does not count while "from" is still there)
      once(s, from, 'step 34 ' + label);
      s = s.replace(from, () => to);
      changed = true;
    }
    if (changed) writeFileSync(f, s);
    return changed;
  };
  const busy = `// step 34: true while any animation of a board's plates still runs; when none does, the frame
// it gives is final and need not be drawn again
function busy(F,now){if(F.won>0&&now-F.won<1500)return true;if(window.GLWave?.active?.(F,now))return true;for(const r of F.solved.values())if(now-r.at<700)return true;
 for(const t of F.tiles){if(t.lit?now-t.lAt<700:now-t.offAt<400)return true;if(now-(t.xAt??-1e9)<250||now-(t.xOff??-1e9)<250)return true;if(t.inv>.05||t.hold)return true;
  if(Math.abs(t.pd)>.01&&t.pd<.99)return true;if(Math.abs(t.blk-(t.st?.dim||0)*(F.won>0?0:1))>.01)return true;if(t.completeAt!=null&&now-t.completeAt<700)return true;
  if(t.rips?.some(r=>now-r.at<900))return true;if((t.c.winWave?.value?.[0]||0)>.001)return true;}return false;}
`;
  const a = patch('063.js', [
    ['for(const x of groups){let F=faces.get(x.r);', 'let frameBusy=false;for(const x of groups){let F=faces.get(x.r);'],
    ['update(F,now,dt,getS,sides?sides[x.i]:!!finishLatched&&!!celebration,cel);', 'update(F,now,dt,getS,sides?sides[x.i]:!!finishLatched&&!!celebration,cel);if(cel||busy(F,now))frameBusy=true;'],
    ["  dirty=true;return saved;}\n catch(e){console.error('CP15 brikker'", "  if(frameBusy)dirty=true;return saved;}\n catch(e){console.error('CP15 brikker'"],
    ['window.glCP15={api:{build,update,dispose,styleNow}', busy + 'window.glCP15={api:{build,update,dispose,styleNow,busy}'],
    ['return v&&(now-v.at<(v.target?400:200)||v.target&&!reduced);}));};', 'return v&&now-v.at<(v.target?400:200);}));};'],
    ['function tick(now){raf=0;if(!animated||!ready||document.hidden||theme===4)return;', "function tick(now){raf=0;if(!animated||!ready||document.hidden||theme===4)return;if(container.classList.contains('glAtm11')){setTimeout(()=>{if(!raf&&animated)raf=requestAnimationFrame(tick);},500);return;}"],
  ], '063');
  const b = patch('109-glAtm11.js', [
    // the interval can be set in the hidden measurement view (src/diag/power.ts): static, 15 or 30
    ['if(!changed&&(!anim||now-lastDraw<33))return;', "if(!changed&&(!anim||now-lastDraw<(window.GLPower?window.GLPower.atmMs(typeof screen35!=='undefined'&&screen35==='game'):typeof screen35!=='undefined'&&screen35==='game'?66:33)))return;"],
    // behind a full-screen game dialog with its own sky (geometry boards), this one is not seen
    ["const on=!dead&&st.theme!==4&&!box.hidden;", "const on=!dead&&st.theme!==4&&!box.hidden;if(on&&document.querySelector('dialog[open] > canvas.sky38')){last=now;return;}"],
    ['R.draw(w,h,t/1000,st.theme);drawn=st.theme;', 'R.draw(w,h,t/1000,st.theme);window.glAtmDraws=(window.glAtmDraws||0)+1;drawn=st.theme;'],
  ], 'atmosphere');
  // step 36 later rewrites this whole frame function; once it has, these two edits are behind it
  const c = read(join(root, 'public/legacy/js', '123-glGeo46.js')).includes('// step 36:') ? false : patch('123-glGeo46.js', [
    ['if(now>V.idle)V.q.premultiply', "if(now>V.idle&&V.el.closest('dialog')?.classList.contains('gl47-open'))V.q.premultiply"],
    [
      'frameCam();\n if(V.comp)V.comp.render();else V.R.render(V.scene,V.cam);\n requestAnimationFrame(tick);}',
      "frameCam();\n const r=V.el.getBoundingClientRect(),sig=[V.q.x,V.q.y,V.q.z,V.q.w,V.pitch,V.yaw,V.zk,V.pan.x,V.pan.y,innerWidth,innerHeight,r.left,r.top,r.width,r.height,s.on.join(),s.x.join(),bad.id,badLeft>0,V.press,!!s.done,V.R.toneMappingExposure,V.style].join('|');\n if(sig!==V.sig||V.cel||A.busy?.(V.F,now)){V.sig=sig;if(V.comp)V.comp.render();else V.R.render(V.scene,V.cam);}\n requestAnimationFrame(tick);}",
    ],
  ], 'geometry');
  if (a || b || c) console.log('power: no redrawing of an unchanged board, one atmosphere at a time, slower sky in play');
}

// 35. No inner core (approved 29.12.2026): the glowing orb, its halo, its light and its lighthouse
//     inside cylinders, spheres and lanterns are dropped, with the effect they had. The object stays
//     for the code that reads it, but is taken out of the scene, so nothing of it is drawn or lit.
{
  const f = join(root, 'public/legacy/js', '063.js');
  let s = read(f);
  const from = 'const lighthouse=makeLighthouse(group,n,radius,sides,solid,columns);return {group,coreOrb,coreHalo,coreLight,fill:0,target:0,radius,lighthouse,volume101:null};}';
  const to = 'const lighthouse=makeLighthouse(group,n,radius,sides,solid,columns);group.removeFromParent();return {group,coreOrb,coreHalo,coreLight,fill:0,target:0,radius,lighthouse,volume101:null};}';
  if (!s.includes(to)) {
    once(s, from, 'step 35');
    s = s.replace(from, () => to);
    writeFileSync(f, s);
    console.log('inner core: out of the scene');
  }
}

// 36. Power, the last round (approved 29.12.2026). Geometry boards (rosette, honeycomb, Möbius,
//     torus) skip the whole frame when nothing changed: no plate update, no camera, no drawing; the
//     cells the lights block are worked out once per set of lights, and the board's place on screen
//     is read at most twice a second. Their own sky (sky38, also in the Atelier previews) draws at
//     the play rate of the atmosphere (15 a second, or as set in the hidden measurement view), and
//     its completion sequence at 30 as before.
{
  const patch = (name, edits, label) => {
    const f = join(root, 'public/legacy/js', name);
    let s = read(f);
    let changed = false;
    for (const [from, to] of edits) {
      if (s.includes(to) && (to.includes(from) || !s.includes(from))) continue; // done (a copy of "to" elsewhere does not count while "from" is still there)
      once(s, from, 'step 36 ' + label);
      s = s.replace(from, () => to);
      changed = true;
    }
    if (changed) writeFileSync(f, s);
    return changed;
  };
  const a = patch('123-glGeo46.js', [["function tick(now){if(!V||!V.run)return;if(!V.canvas.isConnected){V.run=false;return;}\n const dt=V.last?Math.min(64,now-V.last):16;V.last=now;\n const s=V.s,b=V.b,ctx=V.ctx,A=api();if(!s||!b||!A){requestAnimationFrame(tick);return;}\n if(V.style!==styleKey())rebuild(b,ctx);\n if(V.L.spin){if(now>V.idle&&V.el.closest('dialog')?.classList.contains('gl47-open'))V.q.premultiply(new ti().setFromAxisAngle(new P(0,1,0),dt*.00006));V.root.quaternion.copy(V.q);}\n else{V.root.rotation.order='YXZ';V.root.rotation.set(V.pitch,V.yaw,0);}\n const on=new Set(s.on),xs=new Set(s.x),bad=V.bad,badLeft=1600-(now-bad.at);\n const getS=c=>{const i=c.id,o=on.has(i);const blk=!o&&ctx.blocked(b,s.on,i);return {on:o,complete:false,cross:xs.has(i)||blk,inv:i===bad.id&&badLeft>0?Math.min(1,badLeft/300):0,dim:!o&&(xs.has(i)||ctx.blocked(b,s.on,i))?1:0,hold:V.press===i};};\n if(s.done&&!V.doneSeen){V.doneSeen=true;celebrate();}if(!s.done)V.doneSeen=false;\n try{A.update(V.F,now,dt,getS,!!s.done,false);}catch(e){console.warn('geo46',e);}\n V.glow.intensity=s.done?3:0;\n const pr=Math.min(devicePixelRatio,1.5),W=Math.round(innerWidth*pr),Hh=Math.round(innerHeight*pr);if(V.canvas.width!==W||V.canvas.height!==Hh){V.R.setSize(W,Hh,false);}\n {let g=1;try{g=GLR4Brightness.gain(glR4BrightnessValue()/100,false)}catch(e){}V.R.toneMappingExposure=1.15*g;}\n frameCam();\n const r=V.el.getBoundingClientRect(),sig=[V.q.x,V.q.y,V.q.z,V.q.w,V.pitch,V.yaw,V.zk,V.pan.x,V.pan.y,innerWidth,innerHeight,r.left,r.top,r.width,r.height,s.on.join(),s.x.join(),bad.id,badLeft>0,V.press,!!s.done,V.R.toneMappingExposure,V.style].join('|');\n if(sig!==V.sig||V.cel||A.busy?.(V.F,now)){V.sig=sig;if(V.comp)V.comp.render();else V.R.render(V.scene,V.cam);}\n requestAnimationFrame(tick);}", "function tick(now){if(!V||!V.run)return;if(!V.canvas.isConnected){V.run=false;return;}\n const dt=V.last?Math.min(64,now-V.last):16;V.last=now;\n const s=V.s,b=V.b,ctx=V.ctx,A=api();if(!s||!b||!A){requestAnimationFrame(tick);return;}\n if(V.style!==styleKey())rebuild(b,ctx);\n const spin=!!V.L.spin&&now>V.idle&&!!V.el.closest('dialog')?.classList.contains('gl47-open');\n if(V.L.spin){if(spin)V.q.premultiply(new ti().setFromAxisAngle(new P(0,1,0),dt*.00006));V.root.quaternion.copy(V.q);}\n else{V.root.rotation.order='YXZ';V.root.rotation.set(V.pitch,V.yaw,0);}\n const bad=V.bad,badLeft=1600-(now-bad.at);\n if(s.done&&!V.doneSeen){V.doneSeen=true;celebrate();}if(!s.done)V.doneSeen=false;\n let g=1;try{g=GLR4Brightness.gain(glR4BrightnessValue()/100,false)}catch(e){}\n // step 36: the board's place is read at most twice a second, not in every frame\n if(!V.rect||now-V.rectAt>500){V.rect=V.el.getBoundingClientRect();V.rectAt=now;}const r=V.rect;\n const sig=[V.q.x,V.q.y,V.q.z,V.q.w,V.pitch,V.yaw,V.zk,V.pan.x,V.pan.y,innerWidth,innerHeight,r.left,r.top,r.width,r.height,s.on.join(),s.x.join(),bad.id,V.press,!!s.done,g,V.style].join('|');\n // nothing changed and nothing animates: no update, no camera, no drawing\n if(sig===V.sig&&!spin&&!V.cel&&badLeft<=0&&!A.busy?.(V.F,now)){requestAnimationFrame(tick);return;}\n V.sig=sig;\n // which cells the lights block, worked out once per set of lights\n const key=s.on.join();if(V.blkKey!==key||V.blkB!==b){V.blkKey=key;V.blkB=b;V.blk=new Map();}\n const blocked=i=>{let v=V.blk.get(i);if(v===undefined){v=!!ctx.blocked(b,s.on,i);V.blk.set(i,v);}return v;};\n const on=new Set(s.on),xs=new Set(s.x);\n const getS=c=>{const i=c.id,o=on.has(i),blk=!o&&blocked(i);return {on:o,complete:false,cross:xs.has(i)||blk,inv:i===bad.id&&badLeft>0?Math.min(1,badLeft/300):0,dim:!o&&(xs.has(i)||blk)?1:0,hold:V.press===i};};\n try{A.update(V.F,now,dt,getS,!!s.done,false);}catch(e){console.warn('geo46',e);}\n V.glow.intensity=s.done?3:0;\n const pr=Math.min(devicePixelRatio,1.5),W=Math.round(innerWidth*pr),Hh=Math.round(innerHeight*pr);if(V.canvas.width!==W||V.canvas.height!==Hh){V.R.setSize(W,Hh,false);}\n V.R.toneMappingExposure=1.15*g;\n frameCam();\n if(V.comp)V.comp.render();else V.R.render(V.scene,V.cam);\n requestAnimationFrame(tick);}"]], 'geometry');
  const b = patch('117.js', [[" if(document.hidden||now-stamp<33)return\n", " if(document.hidden||now-stamp<(run?33:window.GLPower?window.GLPower.atmMs(true):66))return\n"]], 'sky38');
  if (a || b) console.log('power: geometry boards rest when nothing changes, their sky at the play rate');
}

// 37. The name LumiLit (approved 2.1.2027). Every name the player can see: the welcome title (its
//     wordmark is built by public/splash/wordmark.js), the board image text, the About card, the
//     file names of the backup and the shared daily image, a backup error and the original Atelier
//     styles. Storage keys, plugin names and developer downloads keep the old name.
{
  const rename = (name, edits, all) => {
    const f = join(root, 'public/legacy/js', name);
    let s = read(f);
    let changed = false;
    for (const [from, to] of edits) {
      if (!s.includes(from)) { if (!s.includes(to)) throw new Error('step 37 ' + name + ': neither text found: ' + from); continue; }
      if (!all) once(s, from, 'step 37 ' + name);
      s = s.split(from).join(to);
      changed = true;
    }
    if (changed) writeFileSync(f, s);
    return changed;
  };
  const a = rename('102-glWelcomeV3Module.js', [
    ["el('h1','wvLogo','Glasslight')", "el('h1','wvLogo','LumiLit')"],
    ["im.alt=tr('Glasslight-brett','Glasslight puzzle')", "im.alt=tr('LumiLit-brett','LumiLit puzzle')"],
  ]);
  const b = rename('076-glP33Module.js', [["glP33Section(c,'Glasslight',t('description'))", "glP33Section(c,'LumiLit',t('description'))"]]);
  const c = rename('069-gl-E-module.js', [['`Glasslight-${r.day}.png`', '`LumiLit-${r.day}.png`']]);
  const d = rename('063.js', [
    ["a.download='Glasslight_progress.json'", "a.download='LumiLit_progress.json'"],
    ["throw Error('Not a compatible Glasslight backup')", "throw Error('Not a compatible LumiLit backup')"],
  ]);
  // the Atelier names appear in the catalogue and in its translation table, so every copy changes
  const e = rename('063.js', ['palette', 'motion', 'sector', 'face'].map((w) => ['Glasslight ' + w, 'LumiLit ' + w])
    .concat(['palett', 'bevegelse', 'region', 'side'].map((w) => ['Glasslight-' + w, 'LumiLit-' + w])), true);
  if (a || b || c || d || e) console.log('name: LumiLit wherever the player sees it');
}

// 38. The home board at rest (approved 2.1.2027). The board on the home screen used to sway (flat
//     families) or turn (the rest) for as long as the screen was open, drawing every frame. Now it
//     turns slowly and a little once when it appears, settles, and the renderer stops. It draws
//     again only when asked: a new size of the window or of the board's area, the screen coming back, and once more a few seconds in,
//     for textures that load late. With reduced motion it appears at rest.
{
  const f = join(root, 'public/legacy/js', '069-gl-E-module.js');
  let s = read(f);
  const settle = '// step 38: one slow, small turn that settles; zero at rest\nfunction glHomeSettle(t){return t>0&&t<3.2?-.34*Math.exp(-1.5*t)*Math.cos(2.1*t)*Math.min(1,t*2.5):0;}\n' +
    "function glHomeBusy(h,now){return (h.elapsed||0)+(now-(h.resumeAt??now))<3400;}\naddEventListener('resize',()=>{if(hero)resumeHero();});try{new ResizeObserver(()=>{if(hero)resumeHero();}).observe(host);}catch(e){}\nfunction resumeHero(){";
  const edits = [
    ['h.angle=.55+(h.family<2?.15*Math.sin(t*.22):t*2*Math.PI/72);}', 'h.angle=.55+glHomeSettle(t);}'],
    [':.55+(h.family<2?.15*Math.sin(t*.22):t*2*Math.PI/72)),el=', ':.55+glHomeSettle(t)),el='],
    ['function resumeHero(){', settle],
    ['h.fallback.hidden=false;return;}heroRaf=requestAnimationFrame(tick);};heroRaf=requestAnimationFrame(tick);}',
      "h.fallback.hidden=false;return;}if(glHomeBusy(h,now))heroRaf=requestAnimationFrame(tick);else if(!h.lateDraw){h.lateDraw=setTimeout(()=>{if(hero===h)resumeHero();},2600);}};heroRaf=requestAnimationFrame(tick);}"],
  ];
  let changed = false;
  for (const [from, to] of edits) {
    if (s.includes(to)) continue;
    once(s, from, 'step 38');
    s = s.replace(from, () => to);
    changed = true;
  }
  if (changed) {
    writeFileSync(f, s);
    console.log('home board: one settling turn, then no drawing until something changes');
  }
}

// T4.8: fingerprints of everything this script produces. scripts/legacy/check.mjs (run in CI)
// compares them, so a hand edit to a generated file, or a step that changed nothing it should
// have, shows up as a failed check instead of a silent difference.
{
  const { hashLegacy } = await import('./hashes.mjs');
  writeFileSync(join(root, 'scripts/legacy/generated-hashes.json'), JSON.stringify(hashLegacy(root), null, 1) + '\n');
  console.log('generated files: fingerprints written');
}
