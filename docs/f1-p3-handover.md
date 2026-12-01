# F1/P3 handover — 2026-12-01
Base: main d710d37275bc4bc00e054c7e00e7ff58b4a86e8e (F0, PR #6).
Remote branch f1/p3-foundation did not exist at takeover; created at verified main. Claude's unpushed environment cannot be inspected. Main CI run 46695818472 succeeded. Open PR #3 is product foundation, not an F1 PR.

## Governing scope
Owner-approved consolidated product v3.0: Q01–Q06 only; E1, no currency; no F2–F5; existing 300 boards and v2 save envelope preserved; no external art/audio or new dependencies. G1 requires representative original art, physical device verification (K-22), and player validation. Do not merge without owner approval.

## This increment
P3 manifest with stable independent save IDs, source IDs and prerequisites; Q04–Q06 are given-light variants of l013/l101/l106. Q05/Q06 seam witnesses are tested against actual open and closed topology. Three-level hint interface takes no stored answer; exact feasibility is used only to detect incompatible assumptions. Session controller uses existing board-state validator and derives the world from done; reversible player actions and persisted cells, focus/face selection, free hints, E1 flags. Master can use an isolated injected progress object; inspection suppresses persistence and metrics. Existing main and production entry point unchanged.

## Verification and remaining work
Tests added in tests/p3.test.js; CI is the authoritative full verification. Direct git clone/network unavailable in GPT runtime; do not claim npm verify passed unless CI result confirms it. Test results and commit/PR tracked by GitHub. Next: connect controller to WorldScene and P3 runtime, onboarding visuals, actual camera/adjacent face view, durable timing/attempt metrics, settings and independent Master inspection UI, nonblocking sensoric feedback, storage write-failure handling, replay, browser journeys; integrate representative art once supplied. Validate givens and metadata, broaden hint proof/correction and persistence tests. No G1 approval.
