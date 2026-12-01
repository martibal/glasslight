import {defineConfig, type Plugin} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

/** Developer-only markup and styles live between master:start / master:end markers. */
export const MASTER_BLOCKS = [/<!-- master:start -->[\s\S]*?<!-- master:end -->/g, /\/\* master:start \*\/[\s\S]*?\/\* master:end \*\//g];
export function stripMasterBlocks(text: string): string { return MASTER_BLOCKS.reduce((t, re) => t.replace(re, ''), text); }

/** Production builds (every mode except "master") must not ship the Master Edition or stats UI. */
function stripDeveloperUi(): Plugin {
  let active = false;
  return {
    name: 'glasslight-strip-developer-ui',
    enforce: 'pre',
    configResolved(config) { active = config.command === 'build' && config.mode !== 'master'; },
    transformIndexHtml: {order: 'pre', handler: html => (active ? stripMasterBlocks(html) : html)},
    transform(code, id) { return active && id.endsWith('.css') ? stripMasterBlocks(code) : null; },
  };
}

// Standalone P3 distributions contain one codec each; dev retains both for format probing.
function p3Codec(mode:string):Plugin {
 return {name:'glasslight-p3-codec',apply:'build',enforce:'pre',transform(code,id){
  if(!id.endsWith('/src/rendering/p3-creative.js')||!mode.startsWith('p3'))return null;
  return code.replace('*.{ogg,m4a}',mode.endsWith('-aac')?'*.m4a':'*.ogg');
 }};
}
export default defineConfig(({mode})=>({base: './', plugins: [stripDeveloperUi(), p3Codec(mode), viteSingleFile()], build: {target: 'es2022', assetsInlineLimit: 100000000,...(mode.startsWith('p3')?{rollupOptions:{input:'p3.html'}}:{})}}));
