import {test,expect} from 'vitest';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
test.skipIf(!existsSync('creative/p3/manifest.json'))('all imported creative bytes match the manifest',()=>{
 expect(execFileSync(process.execPath,['scripts/verify-p3-creative.mjs'],{encoding:'utf8'})).toContain('PASS: 159');
});
