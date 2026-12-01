// Builds each art prototype as one self-contained HTML file (no network), like the game.
import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';
import {resolve} from 'node:path';
const name = process.env.PROTO || 'lysavtrykk';
export default defineConfig({
  root: resolve(__dirname, name),
  base: './',
  plugins: [viteSingleFile()],
  build: {target: 'es2022', assetsInlineLimit: 100000000, outDir: resolve(__dirname, '../dist-proto', name), emptyOutDir: true},
});
