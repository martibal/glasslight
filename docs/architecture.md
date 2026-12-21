# Architecture

## Two layers

Glasslight grew as one HTML file. That file is now split into files without changing what the browser runs.

**The legacy layer** (`public/legacy/`) is the game as it was in CP51. Each inline `<script>` became one file in `public/legacy/js/`, each `<style>` one file in `public/legacy/css/`, and `index.html` loads them in the original order. Classic scripts share one global scope, so code that relied on globals from an earlier script still finds them. Vite copies this layer as is; it is not bundled or transformed.

What changed on the way out of the single file:

- Every embedded image and font (104 files, about 31 MB) is a real file in `public/media/`, named by a hash of its content. Code that pointed at a `data:` URL now points at `media/<hash>.<ext>`.
- Four data constants larger than 1 MB moved to `public/legacy/data/` and load just before the script that used to hold them: `HINT_MODELS32` (24 MB), `MUSIC107` (12.5 MB), `GL_HINT_CERTIFICATES` (6.5 MB) and `CALIBRATION38` (2.9 MB).
- `scripts/legacy/optimize.mjs` runs after the split (it is part of `npm run import`) and makes start-up cheaper:
  - The 11 music tracks and 33 sound effects are files in `public/media/music/` and `public/media/sfx/` instead of base64 text inside the scripts. `playMusic107` plays a track by URL and `gl20Decode` fetches a sample before decoding it. The 12 finale sounds were uncompressed WAV and are now Opus 160 kbit/s.
  - Large data constants that are plain JSON are written as `JSON.parse('...')`, which V8 reads much faster than the same object as JavaScript. The values are identical.
  - Background images of 1 megapixel and up are re-encoded as WebP quality 90 (chosen after a side-by-side comparison on the phone; about 40 % smaller). `scripts/legacy/recompressed.json` lists finished files so nothing is compressed twice. This step needs the `sharp` dev dependency.
  - `HINT_MODELS32` is split: the small per-board fields stay in `HINT_MODELS32.js` (0.2 MB) and the heavy `groups`/`conflicts` masks are in `hint-models-heavy.json` (23 MB), fetched when the browser is idle after load. Getters on each entry read the JSON synchronously if a board needs it earlier, so callers do not change. The single-file build inlines it as `window.GL_HINT_HEAVY`.
  - Each step checks the code it changes and stops with an error if the legacy code has a different shape, so a new import cannot be half-optimised without anyone noticing.
- `window.GLEconomy` is no longer written in the legacy code. It comes from `src/economy/config.json` through the generated `public/legacy/js/economy.js`.
- The JSON block `glP34Resources` stays inline in `index.html`, because the code reads it through `textContent`.

**The typed layer** (`src/`) is where new code goes. `src/main.ts` is a module script and runs after every classic script, so it can rely on the legacy game being booted. Vite bundles it; TypeScript is strict.

## The legacy scripts

File names are the position in the original file plus the element id, if there was one.

| File | Content |
| --- | --- |
| `050`, `051`, `079` | preferences, locale core and locale settings |
| `061`, `091` | CP13 quota and runtime |
| `062`, `072`, `074` | P32 configuration, finalize and presentation |
| `063.js` | the core (22 MB): boards, solver, renderer, economy G13, saves, menus |
| `065` to `069` | steps B to E |
| `076` to `090` | P33 to P37 modules: priority, access, lifecycle, home navigation |
| `092`, `096`, `098` | CP25 menu, atelier drafts, sound popup |
| `100`, `129` | unified navigation (the top-left back and home buttons) |
| `102`, `104`, `106` | welcome, reveal QA, CP4 presentation |
| `109` to `112` | atmosphere, preview, light fill, measurements |
| `117.js` | geometry rewards and the geometry bank |
| `123-glGeo46.js` | geometry renderer and input (rotate, pinch zoom, pan) |
| `127-gl47-result.js` | result screen |

`legacy-manifest.json` lists every file with its size and hash.

## Extraction roadmap

The goal is that the legacy layer shrinks module by module until `public/legacy/` is gone. Each step moves one piece into `src/`, gives it types and tests, and leaves a thin bridge on `window` for the legacy code that still calls it. One step per pull request, and the smoke tests must stay green.

1. **Economy** (done in this step): config and engine in `src/economy/`, tested against the shipped reward table. Next: replace the legacy formulas in `063.js` (`reward`, `price21k`, `bundle21`, `archivePrice`, `archivePackQuote`) with calls into the engine.
2. **Data out of code**: move board banks, the reward table, time budgets and i18n strings to JSON files loaded at start. This is the largest cut in `063.js` and needs no behaviour change.
3. **Saves**: save format, validation (`validSave35`, `normalize`, `validMenu`), backup and migration as one typed module with fixture tests from real saves.
4. **Rules and solver**: board state and the uniqueness solver as pure functions, tested on the bank.
5. **Renderers**: the classic tile renderer and the geometry renderer as modules with explicit setup and disposal.
6. **UI**: result screen, navigation, menus and settings, one screen at a time.
7. **Android**: Capacitor wrapper and Play Billing behind the existing purchase interface.

Rules while the two layers live side by side:

- Do not edit the generated files: `public/legacy/js/economy.js` and the hoisted data files are regenerated on import.
- A fix in the legacy layer is made in `public/legacy/` directly and committed like any other change. `npm run import` is only for taking in a complete new single-file build.
- Never put large `data:` URLs back into code. `npm run check:legacy` fails on them and on any file above 45 MB.
