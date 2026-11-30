import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
function* walk(dir) {
  for (const entry of readdirSync(dir,{withFileTypes:true})) {
    const path=join(dir,entry.name);
    if(entry.isDirectory())yield* walk(path);
    else if(/\.(js|mjs|cjs)$/.test(path))yield path;
  }
}
const files=[...walk('src'),...walk('scripts'),...walk('tests')];
for(const file of files){
  const result=spawnSync(process.execPath,['--check',file],{stdio:'inherit'});
  if(result.status!==0)process.exit(result.status??1);
}
console.log(`Syntax checked: ${files.length} JavaScript files`);
