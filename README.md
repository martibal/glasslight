# Glasslight

A calm 3D logic puzzle for phones. Place one light per row, column and region (two in two-light mode) on boards made of glass lanterns: classic grids, shaped boards and four geometry families (Rosette, Honeycomb, Möbius, Torus). Norwegian and English UI. Built with Three.js.

This branch of history starts at build **CP51**. The earlier Lanterns 0.5.0 code base (harbour town, 300 boards) is kept on the branch `archive/lanterns-0.5.0`.

## Getting started

Node 24 or newer (Capacitor 9 requires it).

```sh
npm install
npm run dev          # http://127.0.0.1:5173
npm run dev:lan      # same, reachable from a phone on the same network
```

The first time, run `npx playwright install chromium` for the browser tests.

| Command | What it does |
| --- | --- |
| `npm run build` | Production build in `dist/` (index.html, legacy scripts, media files) |
| `npm run single` | Build, then fold it into one offline file, `dist/Glasslight.html` |
| `npm test` | Unit tests (vitest), including the economy invariants |
| `npm run test:browser` | Playwright smoke tests against the build |
| `npm run verify` | Everything CI runs: layout check, typecheck, tests, build, browser tests |
| `npm run import -- <file.html>` | Re-import a single-file build into the repository layout |
| `npm run android` | Build and copy the game into the Android project (`android/`) |

CI runs `verify` on every push and pull request and uploads `Glasslight.html`, the Play bundle (AAB) and a test APK as build artifacts.

## Layout

```
index.html                 page markup; loads the legacy scripts and styles in their original order
public/legacy/js/          the game as ordered classic scripts (shared global scope)
public/legacy/css/         the styles, in cascade order
public/legacy/data/        large data constants (hint models, music list, calibration, certificates)
public/media/              images and fonts, named by content hash
src/                       new typed code; src/main.ts runs after the legacy game has booted
src/economy/               economy config (single source) and engine
tests/                     unit tests and browser smoke tests
scripts/                   economy generator and the legacy import, check and assemble tools
docs/                      architecture, economy and working notes
```

`public/legacy/js/economy.js` is generated from `src/economy/config.json` on every dev start and build. Change the economy in the JSON, never in the legacy code.

## More documents

- `docs/architecture.md`: how the legacy layer and the new code fit together, and the extraction roadmap
- `docs/economy.md`: the economy rules, the numbers and the invariants the tests guard
- `docs/workflow.md`: how builds move between review rounds and the repository
- `docs/play/`: Play Store release checklist, store texts, app content answers and graphics
- `app.config.json`: app name, app ID and version for the Android app
