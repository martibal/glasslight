# Glasslight — Lanterns

Offline spatial logic game. This commit is the first source extraction from the Living Harbour prototype, not a visual redesign.

## Run (Node 20+)
```sh
npm run dev
npm test
npm run build
```
Open http://localhost:5173 for development. Open dist/index.html directly for the standalone offline version. No package installation or external runtime requests are required.

## Structure
- index.html: markup only
- src/engine/: pure puzzle topology, generator, exact solver and deductive solver; descriptive public API in index.js
- src/levels/: campaign data
- src/worlds/harbour.js: harbour scene factory with explicit game dependencies
- src/ui/game.css: presentation
- src/vendor/three-legacy.js: original bundled Three.js and postprocessing; preserve license
- src/main.js: remaining legacy gameplay, UI, storage, audio and rendering coordination
- tests/: campaign regression checks
- scripts/: local development and offline HTML build

## Migration scope
The original code and save key are preserved. The runtime is still partly minified and tightly coupled; this is a first extraction, not a complete rewrite. Next: replace the vendor bundle with a pinned Three.js package, use Vite/TypeScript, extract gameplay state, rendering, storage, audio and tutorial modules, and add real WebGL/mobile browser tests. Do not create placeholder worlds as if they were playable content. Visual quality and new worlds are separate deliverables.
