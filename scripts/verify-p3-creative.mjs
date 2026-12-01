import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve('creative/p3'),manifest=resolve(root,'manifest.json');
if(!existsSync(manifest)){console.error('Creative package missing: import the owner-approved ZIP into creative/p3 before representative verification.');process.exit(1);}
const m=JSON.parse(readFileSync(manifest,'utf8'));
if(m.version!=='1.0.0-gpt'||m.repoSnapshot!=='9fe8e81e0e604c2bf6951df5e162a8aa244f0124'||m.externalVisualOrAudioAssets!==0||m.files.length!==159)throw Error('Unexpected creative manifest');
const paths=new Set();
for(const f of m.files){const p=resolve(root,f.file);if(!p.startsWith(root+'/')&&!p.startsWith(root+'\\'))throw Error('Invalid manifest path');if(paths.has(f.file))throw Error('Duplicate path');paths.add(f.file);const b=readFileSync(p);if(b.length!==f.bytes||createHash('sha256').update(b).digest('hex')!==f.sha256)throw Error('Integrity failure: '+f.file);}
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(dir,e.name)):[relative(root,resolve(dir,e.name)).replaceAll('\\','/')]);}
const actual=walk(root).filter(x=>x!=='manifest.json');
if(actual.length!==paths.size||actual.some(x=>!paths.has(x)))throw Error('Unexpected files in creative package');
console.log('PASS: 159 creative files match the approved manifest byte-for-byte.');
