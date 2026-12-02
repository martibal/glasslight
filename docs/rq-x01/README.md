# RQ-X01 — final integration (playtest build)

One playable HTML (`Glasslight-RQ-X01.html`) with **all 28 tasks** of the seven families, running in the real 0.6.0 lantern
(same scene, glass panes, finish, dynamic backdrop, particles, sound engine). It is a **playtest build**: sandboxed like the
Master Edition, with its own storage key and no campaign, economy or production save.

| Family | Tasks | Model source | Engine |
|---|---|---|---|
| X00 Native lanterns | X00-01..04 (l001, l002, l013, l101) | technical bank | unchanged 0.6.0 game engine and renderer |
| X01 Light & bars | X01-01..04 | technical bank | `src/rq/logic/x01.ts`, rays stop at bars and the edge, no wrapping |
| X02 Glass weave | X02-01..04 | technical bank | `x02.ts`, rotatable port masks, connected acyclic network, local port matching |
| X03 Through the glass | X03-01..04 (2/2/3/4 faces) | **product** manifest | `x03.ts`, explicit inner channels between faces, no seam rule |
| X04 Glazier | X04-01..04 | technical bank | `x04.ts`, players draw and remove region borders |
| X05 Facet lock | X05-01..04 | technical bank | `x05.ts`, ring shift, physical drag and buttons |
| X06 Crosscut | X06-01..04 | technical bank | `x06.ts`, real 3D voxels, three-axis clues, layer editor |

## How to run
- Open `Glasslight-RQ-X01.html` directly (works from a file, offline, on mobile). Choose any of the 28 tasks from the list.
- From source: `npm ci && npm run build:rq` → `dist-rq/index.html`; `npm run dev:rq` for development.
- Tests: `npx vitest run` (unit, 600+), `npm run build:rq && npx playwright test -c playwright.rq.config.ts` (RQ browser tests),
  `npm run test:browser` (existing 0.6.0 browser tests).

## Source layout
- `src/rq/logic/` pure rule engine (no rendering): CSP propagation, per-family adapters, deductive hints from the *current* board.
- `src/rq/ui/` stage, entry (chooser, intros, win card, export), painters, rings and crystal views, CSS.
- `src/rq/store.ts` isolated storage (`glasslight-rq-x01-v1`), sanitised on read.
- `src/rq/data/bank.json` player models only (no solutions, no traces); `tests/rq/qa-bank.json` QA data (solutions, traces).
- `docs/rq-x01/sources/` byte-identical copies of the two source banks; `provenance.json` hashes and source id per task.
- `experiments/rq-x01/creative/` creative `signals.js` and `sfx.js`, imported in place (identical to the creative package; not copied).

## Rules that were kept
- Nothing stored is ever used as a live hint or an automatic action. Hints are derived by propagation from the player's current board and marks; they only highlight and explain, and the game never moves a piece on its own.
- Hint levels: 1 rule only, 2 rule and target, 3 plain-English detail.
- No time penalty, no economy, no rewards in this build. Feedback is comparable across families (sound cue, haptics, backdrop pulse, win card).
- Hold = mark/lock (380 ms, also when a slow frame delays the timer), tap = place/rotate/cut/turn, drag = turn the lantern or a ring.
- Reduced motion: no sparkle bursts, immediate ring movement, quick win card. State is always also shown with a glyph or text, not colour alone.
