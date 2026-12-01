# F1/P3 handover — 2026-12-01
Base: main d710d37275bc4bc00e054c7e00e7ff58b4a86e8e (F0, PR #6).
Remote branch f1/p3-foundation did not exist at takeover; created at verified main. Claude's unpushed environment cannot be inspected. Main CI run 46695818472 succeeded. Open PR #3 is product foundation, not an F1 PR.

## Governing scope
Owner-approved consolidated product v3.0: Q01–Q06 only; E1, no currency; no F2–F5; existing 300 boards and v2 save envelope preserved; no external art/audio or new dependencies. G1 requires representative original art, physical device verification (K-22), and player validation. Do not merge without owner approval.

## This increment
P3 manifest with stable independent save IDs, source IDs and prerequisites; Q04–Q06 are given-light variants of l013/l101/l106. Q05/Q06 seam witnesses are tested against actual open and closed topology. Three-level hint interface takes no stored answer; exact feasibility is used only to detect incompatible assumptions. Session controller uses existing board-state validator and derives the world from done; reversible player actions and persisted cells, focus/face selection, free hints, E1 flags. Master can use an isolated injected progress object; inspection suppresses persistence and metrics. Existing main and production entry point unchanged.

## Verification and remaining work
Tests added in tests/p3.test.js; CI is the authoritative full verification. Direct git clone/network unavailable in GPT runtime; do not claim npm verify passed unless CI result confirms it. Test results and commit/PR tracked by GitHub. Next: connect controller to WorldScene and P3 runtime, onboarding visuals, actual camera/adjacent face view, durable timing/attempt metrics, settings and independent Master inspection UI, nonblocking sensoric feedback, storage write-failure handling, replay, browser journeys; integrate representative art once supplied. Validate givens and metadata, broaden hint proof/correction and persistence tests. No G1 approval.

## Second increment — internal playable P3 technical surface
Run npm run dev and open /p3.html; /p3.html?inspect in dev or use npm run dev:master and /p3.html for isolated inspection. Single Three.js context with programmatically generated placeholder street/lantern; accessible DOM face grids and direct face selection, focus, adjacent seam edges, reversible frost, hint levels, continuation and save/reload. The old entry point remains intact deliberately until integration. P3 local test export is bounded and opt-in. Save failure is surfaced and continuation retries. Master receives a cloned progress object and suppresses writes/measurement.
Known limits: this is an internal technical preview, not the representative P3 build. Placeholder renderer is not approved art, camera transition and audio/music/motion settings are not yet wired to final sensory output, reward preview incomplete, timing events not yet a full v3.0 measurement schema. Further integration, physical tests, durable attempt timing, replay/resume refinements, and final Master controls remain. Run npm run verify on a full checkout; browser tests include /p3.html. Do not claim G1.

## Third increment — attempt persistence and recovery
The same F0 envelope now stores a P3 journey extension: active position, attempt id, undo history, active time, hint and conflict counters, focus and face. A solved board remains at its natural stop on reload until Continue. Failed completion writes do not publish a new permanent world change; Retry save commits only a still-valid solution. Master clones its input. Local measurements distinguish session/attempt and first-ready/action timing. Existing generated sound/music is used strictly as an internal placeholder with separate settings. Tests exercise actual save envelope, replay, failed writes and isolated Master. Representative sensory art and final camera/input adapter are still pending.

## Fourth increment — shared WorldScene and authoring contract
The internal WorldScene now constructs actual clickable panes on a single rotating lantern in a single WebGL scene, including direct surface selection, swipe rotation, focus camera and reduced-motion snap; the accessible DOM board remains an alternative hit target. Visual signals and projection are derived and reversible. Existing original procedural sound remains a testing placeholder. Master can select all six boards and synthetic feedback/world states; the test build keeps inspection separate. New build commands: npm run build:p3 (dist-p3/p3.html), npm run build:p3:master (dist-p3-master/p3.html); the old production and master entry remain unchanged. npm run data:p3 computes actual metadata and local seam counterexamples using the unchanged solver. The semantic creative contract is src/rendering/p3-contract.ts; no incoming asset format is frozen. See tests/p3-metadata.test.js and production-build.test.ts for the new assertions.
The remaining acceptance work includes full representative art/audio, precise physical hit-test and frame-time validation, actual player validation, and further integration/review; P3 is not G1 approved.

## Fifth increment — guided interaction and verification coverage
Repository scope extract: docs/f1-p3-scope-v3.md. Optional Q02 and Q05 guidance highlights actual rule evidence; Q06 stays unguided. DOM focus is restored across re-render, explicit frost and long-press input available, action metrics distinguish placing/removing lights and frost. Added per-board hint-action checks and a real full Q01–Q06 browser journey. 
Verified earlier checkpoints: 684d62fd CI 46703448205 success (430 unit, 10 browser); 484683ea CI 46703944811 success; 62e65c0b CI 46704542143 success (434 unit, 12 browser, 0 vulnerabilities). 9fe8e81e CI 46705026183 passed audit/syntax/typecheck/unit/build when last inspected; browser run still active. Latest branch CI must be checked independently. PR #7 draft, main untouched.
Next: verify latest CI; inspect physical device and render with actual creative package using p3-contract.ts; close remaining product/measurement gaps based on the integrated build. No G1 or final approval implied.

## Creative integration increment — asset transfer blocked
Verified base ff107a8 and green CI 46705674847. Owner ZIP v1.0.0-gpt: 160 files, 159 SHA-256 entries all match; ZIP CRC passed. Original ZIP SHA-256 9529615254ebd549a0f6196eebb3eb27ad0417d67f479c14bb3139f7fc2c90af. Compared 9fe8e81 with HEAD: one commit; no contract/manifest changes. No direct GitHub DNS from the sandbox that contains binary files, and the connector cannot reference local files. The actual binaries are NOT in this commit. Import the unmodified ZIP under creative/p3 (all 160 files); run npm run verify:p3:integrated, then stage the directory and push to the existing branch. Keep the demo and sources as reference, not runtime assets.
Implemented adapter slots, authored paper planes/site overlays, GLB loading, per-cell textures, original WebAudio sample bank with variation, separate settings and pause, committed-state feedback, accessible fallback. Missing package is explicitly labelled as technical preview; partial package is an error. Art still needs actual integrated rendering, camera/mounting refinement, mask/projection validation, visual/mobile tests and listening. This commit is not a representative integrated build and no G1 pass is claimed.

See docs/f1-p3-creative-status.md for PX3 status and exact binary-import workflow; 48/48 codec files independently decoded. Asset-dependent tests are conditional until package is committed.

## Representative import and acceptance work
Owner imported all originals in 19ff196; both CI runs for that commit succeeded. The former transfer blocker is closed. See docs/f1-p3-creative-status.md for current requirements, one-codec offline distributions, strict CI, serial browser execution and the Node 22.11 environment deviation. npm run verify:p3:integrated is the full local gate. No merge or G1 approval.

## Correction round R01–R10 (after commit 6722659)

Implemented in one pass on `f1/p3-foundation`; nothing here is a G1 pass. Observations come from actual runs listed in the PR; everything about human perception remains a hypothesis until real players and a physical device are used.

| Item | Change | Evidence |
|---|---|---|
| R01 | Full-viewport stage: the 3D lantern is the play surface (tap/long-press, swipe, keyboard: arrows, Enter/Space, F, L, U, `[` `]`, 1–3, G, Esc). Compact dock (mode with ✓ and pressed state, Undo, faces, Focus, hints, Grid, Menu). The DOM grid is a drawer (precision/accessibility) with the same tools, faces and hints. Settings and Master inspection moved to a Menu drawer. | `scrollHeight == innerHeight` at 360×800, 390×844 in browser tests; screenshots in `docs/evidence/f1-correction-round/` |
| R02–R04 | World layers are planes at world depth behind the lantern with camera x-sway (real parallax), still one WebGL context; PMREM environment, bump map, clearcoat and per-cell emissive on lit glass; solved Q01–Q03 faces painted on the mounted panes from the player's own saved cells; Q03 and Q06 add a lantern turn, Q06 a pull-back. | screenshots; render stats attributes |
| R05 | Q01 names the first action, then the rule; Q05 shows one cause→corner→target relation (arc, camera turns to show both faces) that fades after the player acts on the affected pane; Q06 stays unguided. | `tests/p3-seam.test.js`, browser test |
| R10 | `board_ready` fires only after the scene has been drawn with all requested resources; browser test checks the event and that nothing scrolls. | `tests/browser/p3.spec.ts` |

Known limits: software-GL only (no physical device, K-22 open); no human listening; the Q06 closing text and the finale pull-back are unreviewed by the creative lead; the glass look is procedural and has not been judged against the creative evaluation by a human.
