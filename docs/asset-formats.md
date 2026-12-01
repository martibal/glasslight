# Asset formats and technical interfaces for the creative lead

Status: these are the formats the code can take today. Placeholders are allowed in development; they are not used for art approval (D-5).

## Delivery constraints
- The build is one offline `dist/index.html` (`vite-plugin-singlefile`, assets inlined up to 100 MB limit, practically keep total below ~15 MB for load time). No network requests at run time.
- No new paid tools or assets are required to deliver (B7).

## 3D models
- Format: glTF 2.0 binary (`.glb`), loaded by `src/assets/model-loader.ts`. No authored models are integrated yet.
- Units metres, +Y up, one material per mesh where possible, textures ≤ 1024 px for props and ≤ 2048 px for hero pieces, power-of-two, embedded or sRGB PNG/JPEG. Proposed budget (unverified until the performance protocol has run): ≤ 20k triangles per scene object group, ≤ 150k for a whole scene on the weakest device (to be confirmed by the performance protocol).
- Names: lowercase with underscores; anchor empties named `anchor_<purpose>`.

## Textures and UI
- Current board and harbour textures are generated procedurally on canvas (no files). Replacement textures: PNG (alpha) or JPEG, sRGB, power-of-two.
- UI icons: SVG, 24×24 viewBox, single path colour taken from CSS. Touch targets ≥ 44×44 CSS px.

## Audio
- Currently generated in code (`src/audio/`). Replacement files: Ogg Vorbis or AAC (`.m4a`) plus a fallback, 44.1 kHz, mono for effects and stereo for music, loopable music with sample-accurate loop points, peak ≤ −1 dBFS, loudness about −16 LUFS for music and −12 LUFS for effects.

## Data interfaces
- Board data: `src/levels/path.js` (`id,name,ch,k,n,wrap,open,level,reg,sol,cons,given`), read-only for art. `docs/data/board-difficulty.csv` gives the per-board overview.
- Progress: `done[boardId]` in the save is the only input to the derived world state; art should key restoration stages to board ids or chapter numbers, not to stored flags.
- Haptics: `navigator.vibrate` patterns only; they do nothing on iOS Safari.
