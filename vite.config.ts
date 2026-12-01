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

export default defineConfig(({mode})=>({base: './', plugins: [stripDeveloperUi(), viteSingleFile()], build: {target: 'es2022', assetsInlineLimit: 100000000,...(['p3','p3-master'].includes(mode)?{rollupOptions:{input:'p3.html'}}:{})}}));
