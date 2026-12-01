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
