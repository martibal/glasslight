# F1/P3 representative integration — technical acceptance ledger
2026-12-01. Owner-approved v3.0, Q01–Q06, E1, no F2–F5, no merge. Creative originals v1.0.0-gpt imported at 19ff196 (160 files; 159 manifest entries). Owner-reported local results: 446 unit, 14 browser, both P3 builds, zero vulnerabilities, with one browser worker; seven workers initially produced five failures. Independently verified both GitHub CI runs at 19ff196 were successful (46723014112 and 46722998678). The package transfer blocker is closed. No changes to the approved 160 original files.
 
## Corrections and verification design
- .gitattributes marks creative/p3/** -text to preserve exact original byte sequences on Windows/Linux. Manifest verification is mandatory from a clean checkout; every path, byte length and SHA-256, exact file count, no normalization. CI fails on skipped/flaky/unexpected browser tests. 
- Playwright uses one worker on CI and local by default because software WebGL is CPU-bound; this is a deterministic resource setting, not relaxed assertions or retries. No proof that every earlier parallel failure was caused by CPU pressure. 
- Standalone P3 HTML retains offline delivery; primary Ogg and separate AAC distribution, each with 23 audio assets and no demo, source or alternate codec payload. AAC is the compatibility alternative for a browser that cannot decode Ogg; no automatic cross-file download. No user costs. Master equivalents separately built. Dev retains both codecs.
- Historical technical proposal: code gzip <=1 MB (not total including assets); total offline HTML practical <15 MB; Quay audio <=15 MB; <=150 calls and <=150k triangles; low GPU textures <=64 MiB; DPR <=2 (P3 cap 1.5). Owner reported original 6.51 MB HTML/4.37 MB gzip. Budget script measures each distribution, counts actual embedded asset bytes, removes base64 payloads before code-only gzip estimate; checks 15 MB / 1 MB / 15 MB. GPU/physical timings remain open. 
- WorldScene uses authored physical glass, region lead, aligned seams, committed site overlays, localized mask accents and reversible projection. Q01–03 mounting follows committed flags, Celebrate turns the lantern, motion setting snaps. One renderer. Art paper planes remain stylized 2.5D layers, not fully modeled buildings. Alternate accessible pane grid remains visible. Master has direct Q selection, guide/hints, synthetic material states, rewards, before/after world, real input, reset and auditions. No ordinary storage or measurement writes.
- Audio is actual sample bank, first-gesture WebAudio, serialized activation, priority voice limit 3, original 48 s loops and independent gain settings; no claim of gapless AAC by ear. Browser evidence covers source starts/loop bounds, settings and visibility; human listening and iOS/Android remain open.
- Local environment deviation: owner's Node 22.11.0 is below engines >=22.12.0. CI uses Node 22; use supported version for reproducibility. Not a reason to silently lower requirement.
 
## PX3-01–15
| ID | Technical evidence / residual gate |
| --- | --- |
| PX3-01 | Direct Q01 start, no instruction gate; browser journey. |
| PX3-02 | Q01–03 givens and optional guide, exact solver tests and journey. Human learning open. |
| PX3-03 | GLB and committed mounting, camera Celebrate; independent art review open. |
| PX3-04 | Existing atomic save, committed overlay, reload journey; human recognition open. |
| PX3-05 | Q04 face controls and physical raycast; physical accuracy open. |
| PX3-06 | Engine proves required cross-seam witness 34→50; B/C aligned visual evidence, optional H1–H3. Player comprehension open. |
| PX3-07 | Q06 unguided, necessary seam witness tested; independent human demonstration open. |
| PX3-08 | Three engine hints, no stored answer lookup; unit proof and browser. |
| PX3-09 | Reversible frost, undo/reload, conflict indicators, material states. |
| PX3-10 | Focus, rotation, neighbour context, DOM target dimensions and actual raycast; K-22 open. |
| PX3-11 | Immediate Continue, nonblocking feedback, 5-level Master audition; physical latency and human sensory review open. |
| PX3-12 | E1, no currency, no extra features. |
| PX3-13 | Local bounded event measurement and consent export, build label updated; actual player evidence open. |
| PX3-14 | Automated mobile viewport tests and render stats are software GL only; K-22 not performed. |
| PX3-15 | Representative imported original art/audio, offline player and Master artifacts; independent creative/market review, listening and G1 not performed. |
 
Evidence: GitHub Actions for exact HEAD is authoritative. The new integrated checks include strict manifest, all four builds, byte budget, no skips, actual offline HTML, all six Master screenshots, real raycast and WebAudio source starts. Results only count when the relevant CI job passes; consult PR #7. Main remains unchanged. Physical validation, human listening, G1 and independent art/market evaluation are not approved here.

## Independent integrated evidence review
Both CI runs on 3ba272b passed (46725031688 and 46725022589): 447 unit tests, 17 browser tests, zero skipped/flaky/unexpected, zero audit vulnerabilities; 159/159 strict manifest; all four builds. Ogg player 3,975,428 bytes / gzip 2,480,037 / code-only gzip estimate 189,374; AAC 4,109,720 / gzip 2,626,348 / code-only gzip estimate 189,357. Downloaded actual CI browser screenshots (six Focus states + restored street) and reviewed the integrated Three.js output. Visible texture patterns, lead outlines, real GLB, local state and localized permanent window overlays; Focus intentionally enlarges the active pane and hides much of the world, while Celebrate reveals the street. Remaining aesthetic limitations: flat paper façades, frontal composition, utilitarian control dock, and the tactile glass/lighting quality require independent creative judgment. Automated evidence is not a quality grade or physical device observation. Review found a concrete hint-overlay bug: optional-chain result could set Three.js visible to undefined (not false). Corrected to explicit Boolean and added Master renderer assertions Q02 [0,1], Q05 [34,50], Q06 []. Local core.autocrlf=true emulation with exact package and -text attribute preserved 159/159 hashes after restore. Final CI for correction must be verified separately. No external assets or new costs; no merge.

## Status after correction round (software checks only)

PX3-01, 03, 04, 06, 07, 10, 11, 13, 14: updated by the correction round (primary 3D surface, seam relation, finale, board_ready). Automated browser and unit tests pass; every human, physical-device and creative-approval item above stays open. G1 is not passed.
