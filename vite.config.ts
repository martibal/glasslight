import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const app = JSON.parse(readFileSync(new URL('./app.config.json', import.meta.url), 'utf8')) as { versionName: string };

// Which code a build is: CI sets GL_SHA to the commit of the branch (not the merge commit of a
// pull request) and GL_VERSION_CODE to the run number. Shown under Innstillinger, Om Glasslight.
function sha(): string {
  if (process.env.GL_SHA) return process.env.GL_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'lokal';
  }
}

export default defineConfig({
  // Relative URLs, so the build also runs from a file path or inside an Android WebView.
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_BUILD__: JSON.stringify({ version: app.versionName, sha: sha(), run: process.env.GL_VERSION_CODE || '', date: new Date().toISOString().slice(0, 10) }),
  },
  build: {
    target: 'es2022',
    // The legacy scripts in public/ are copied as they are. Only src/ is bundled.
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
