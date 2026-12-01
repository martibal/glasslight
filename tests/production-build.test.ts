import {test,expect,beforeAll,describe} from 'vitest';
import {build} from 'vite';
import {readFileSync,readdirSync,rmSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

// Developer functions must not exist in the production bundle. Each marker is a string that only
// the developer code contains.
const FORBIDDEN: Record<string,string> = {
  'Master Edition lab': 'DEVELOPMENT SANDBOX',
  'Master markup ids': 'masterLab',
  'Master tools': 'masterSolve',
  'Master sandbox label': 'MASTER · Sandbox',
  'Master browser text': 'Master level browser',
  'Master buttons': 'Browse all boards',
  'Master world preview': 'World preview',
  'Master solution button': 'Show solution',
  'Master level list class': 'master-level',
  'test hook object': 'harbourStats',
  'perf meter': 'longFrames',
  'stats screen': 'Play metrics',
};

async function bundle(mode: string): Promise<string> {
  const outDir = mkdtempSync(join(tmpdir(), `gl-${mode}-`));
  // Vitest sets NODE_ENV=test, which Vite treats as a dev build; a real build runs as production.
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try { await build({mode, logLevel: 'silent', build: {outDir, emptyOutDir: true, write: true}}); }
  finally { process.env.NODE_ENV = previous; }
  const files = readdirSync(outDir).filter(f => f.endsWith('.html'));
  const text = files.map(f => readFileSync(join(outDir, f), 'utf8')).join('\n');
  rmSync(outDir, {recursive: true, force: true});
  return text;
}

describe('production bundle', () => {
  let prod = '';
  let master = '';
  beforeAll(async () => { prod = await bundle('production'); master = await bundle('master'); }, 180000);

  test('is a single self-contained html with the game in it', () => {
    expect(prod.length).toBeGreaterThan(100000);
    expect(prod).toContain('GLASSLYS');
  });
  for (const [label, marker] of Object.entries(FORBIDDEN)) {
    test(`production has no ${label}`, () => { expect(prod.includes(marker)).toBe(false); });
  }
  test('production index.html has no master element ids and no leftover markers', () => {
    expect(/id="master/.test(prod)).toBe(false);
    expect(prod.includes('master:start')).toBe(false);
    expect(prod.includes('master:end')).toBe(false);
  });
  test('the master build still has the sandbox (so the checks above can fail)', () => {
    expect(master).toContain('masterLab');
    for (const marker of Object.values(FORBIDDEN).filter(m => m !== 'longFrames' && m !== 'harbourStats')) expect(master, marker).toContain(marker);
    expect(master).toContain('DEVELOPMENT SANDBOX');
    expect(master).toContain('Play metrics');
  });
});

test('legacy production excludes the internal P3 preview entry',async()=>{
 const prod=await bundle('production');expect(prod).not.toContain('INTERNAL TECHNICAL PREVIEW');expect(prod).not.toContain('Master inspection');
},180000);
test('standalone P3 player build strips inspection UI while P3 Master retains it',async()=>{
 const p3=await bundle('p3'),master=await bundle('p3-master');
 expect(p3).toContain('GLASSLIGHT · THE QUAY');
 expect(p3).not.toContain('Master inspection');
 expect(master).toContain('Master inspection');
},180000);

test('P3 offline distributions contain one complete codec, no audition and no source payload',async()=>{
 const ogg=await bundle('p3'),aac=await bundle('p3-aac');
 for(const file of readdirSync('creative/p3/assets/audio')){
  const payload=readFileSync(join('creative/p3/assets/audio',file)).toString('base64');
  const demo=file.startsWith('demo_');
  expect(ogg.includes(payload),file+' in Ogg').toBe(!demo&&file.endsWith('.ogg'));
  expect(aac.includes(payload),file+' in AAC').toBe(!demo&&file.endsWith('.m4a'));
 }
 expect(ogg).not.toContain('preview/Glasslight_P3.html');
 expect(aac).not.toContain('preview/Glasslight_P3.html');
},180000);
