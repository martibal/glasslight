import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { Script } from 'node:vm';
const read = p => readFile(new URL('../'+p, import.meta.url), 'utf8');
// The legacy bundle has a known, fixed dependency order. Do not use this
// assembler for arbitrary ES modules; migrate to a real bundler next.
const paths = ['src/vendor/three-legacy.js','src/levels/campaign.js','src/engine/logic.js','src/worlds/harbour.js','src/main.js'];
const fragments = await Promise.all(paths.map(read));
const flatten = s => s.replace(/^import \{[^\n]+\} from '[^']+';\n/gm,'').replace(/^export \{[^\n]+\};\n/gm,'').replace(/^export function createHarbour/m,'function createHarbour');
const js = '(()=>{\n'+fragments.map(flatten).join('\n')+'\n})();';
new Script(js, {filename:'glasslight-standalone.js'});
const css = await read('src/ui/game.css');
const html = (await read('index.html')).replace('<link rel="stylesheet" href="./src/ui/game.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="./src/main.js"></script>',()=>'<script>'+js+'</script>');
await mkdir(new URL('../dist/',import.meta.url),{recursive:true});
await writeFile(new URL('../dist/index.html',import.meta.url),html);
console.log('Built dist/index.html (standalone, offline)');
