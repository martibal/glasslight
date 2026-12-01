// Builds the creative reference into one file. Read-only use of production src/ (engine, P3 manifest,
// onboarding, hint engine); nothing here is imported by the game build.
import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';
import {resolve} from 'node:path';
export default defineConfig({
  root: __dirname, base: './',
  resolve: {alias: {'@gl': resolve(__dirname, '../../../src'), '@p3': resolve(__dirname, '../assets')}},
  plugins: [viteSingleFile()],
  build: {target: 'es2022', assetsInlineLimit: 100000000, outDir: resolve(__dirname, '../../../dist-creative-r2'), emptyOutDir: true},
});
