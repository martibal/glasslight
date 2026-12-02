# Deviations, decisions and known issues (RQ-X01)

## Deviations from the mandate text
1. **Data changes: none.** No model in either source bank was altered. The X03 inner geometry (channel chords between real pane centres, inside the prism) was verified without data changes by `tests/rq-x03-geometry.test.ts`; the bank copies are byte-identical to the delivered sources (hashes in `provenance.json`).
2. **Hint levels for X00.** X00 runs on the native 0.6.0 hint, which has one level; it is counted as level 1 in the export. The native hint economy is bypassed in this build (unlimited hints) so a tester is never blocked.
3. **Evaluation export.** The in-game export fills started/completed, active and elapsed seconds, hint levels, rule conflicts, undos, resets and abandoned attempts. Ratings, rule explanation, stratum, order and unintended gestures are left blank for the interviewer, because they cannot be measured automatically.
4. **Rewards, economy and city are not part of this build.** The 0.6.0 win card is replaced by a plain card (stars: lit / no conflicts / no hints) with “Next”, “Task list”, “Play it again”, “Admire it”.

## Decisions
- Bank choice per family follows the mandate (technical bank for X00/X01/X02/X04/X05/X06, product models for X03). This is a coordination decision, not player validation.
- RQ code is reachable only through Vite mode `rqx01`. `tests/production-build.test.ts` proves the production and master bundles contain no RQ code, storage key or test helpers.
- A long press is recognised on release when 380 ms have passed, so a slow frame (software GL, slow phone) cannot turn a mark into a tap. (Found by the browser tests.)
- X03 chords/endpoints are drawn in the lantern interior, lettered A–F, with the lit state of each end shown; faces are semi-transparent so the inside is visible.

## Defects found and fixed during integration
- X00 A/B first showed a systematic difference from the 0.6.0 reference (mean abs diff 2.8–3.8 against a noise floor of 1.0–3.3) because the chooser forced a backdrop chapter before the board opened; fixed, now 0.3–1.8.
- Long press became a tap under slow frames (X01 mark, X06 layer editor); fixed in the stage and the layer editor.
- Controls overlapped the rules bar when hint text made it grow (X05, X06); controls now follow the bar's top edge.

## Known issues / limits
- **X05 look:** with 4–5 slots per ring the visible panels are large and the rings read a little like drawers from the front. Symbols are readable, but this is the weakest visual and should be judged by players.
- **X06:** the 3D crystal is small on a phone; editing is done in the layer editor next to it. Tapping a visible voxel in the 3D view also works for the selected layer.
- **Performance** was only measured under software GL (SwiftShader), where one task takes tens of seconds to play automatically; this says nothing about a real phone.
- Sound cues (creative `sfx.js`) have not been heard by a human; haptics only exist where the browser supports `vibrate`.
- The mathematical facts (unique solution, solvable by propagation) were proven for the models in the player-facing form in `tests/rq-logic.test.ts` (all 24 non-X00 tasks) and `tests/rq-x00.test.ts` (4 native boards). They do not measure human difficulty.
