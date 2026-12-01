# Selective transfer from F0 and F1/P3 onto baseline 0.5.0

Branch: `baseline-selective` (from baseline `1ca7f3f`, F0 `d710d37` merged in). PR #7 (`f1/p3-foundation`) is untouched and stays as the technical reference.

## Starting point
F0 (`d710d37`) changes no rendering module: its diff against the baseline touches storage, metrics, Master isolation (build-time stripping), CI, docs and tests. The branch tree is therefore baseline + F0 and no hardening is redone. The visual regression gate (below) confirms that the home path, harbour and collection screens are pixel-identical to the baseline build.

## Transferred (no visual change intended)
| Component | Where | Notes |
|---|---|---|
| F0: versioned save, newer-version lock, backups, metrics, Master isolation, CI | already in `d710d37` | unchanged |
| Deductive hint engine without answer lookup | `src/gameplay/hint-engine.js`, wired in `src/main.js` (`R1`) | The hint button, cost, camera turn and highlight are unchanged. The old code compared the player's marks with the stored solution (`wt.sol`); the new engine only asks whether the marks can all be true (exact search) and otherwise gives the next deduction. Remaining `wt.sol` uses: Master "Show solution" and the dev-only `?test` hook. |
| Mathematical quality assurance and seam analysis | `src/levels/board-analysis.js`, `tests/board-analysis.test.js` | All 300 boards: exactly one solution and solvable by deduction alone. 150 boards (from l101) need the neighbouring-face rule; l101 (Q05) and l106 (Q06) have concrete cross-seam exclusions on their **native** givens. |
| Hint tests over the whole campaign | `tests/hint-engine.test.js` | Following hints solves all 300 boards; no step contradicts the unique solution; wrong light or frost is repaired; a correct partial position is never called a mistake. |
| Visual regression gate | `scripts/visual-regression.mjs`, `scripts/visual-diff.py` | See below. |

## Behaviour change to be aware of (hint)
With a wrong mark on the board, the old hint pointed at the exact wrong cell (it knew the answer). The new hint highlights a minimal set of marks that cannot all be true, which may include a correct mark. That is the intended "no answer lookup" behaviour, but it is a small gameplay difference. It is isolated to one function (`R1`) and can be reverted in one line if the product owner prefers the old behaviour. With no wrong marks the hint behaves as before.

## Not transferred (deferred, with reason)
- **P3 rendering, procedural glass, paper world, dock layout, full-screen stage:** forbidden by the direction; stays in PR #7.
- **P3 session/journey (`p3-session.js`) and manifest:** built for the six-board P3 entry page; the baseline already has a campaign path, save format and undo. Integrating it would restructure the existing flow without visible benefit. Deferred.
- **P3 measurement events (G1):** F0 already records first action, abandon and interruptions in the baseline funnel. A G1-specific event set would need UI decisions; deferred.
- **P3 WebAudio sample bank and creative assets:** replace baseline sound/visuals; not transferred.
- **Keyboard/alternative control and DOM precision grid:** valuable for accessibility, but any visible cursor or panel is a visual addition to the baseline lantern; needs an approved design first.

## How Q01–Q06, contextual guidance, seam visualisation and accessibility could be added later (proposal, not implemented)
1. **Q01–Q06 are already native boards** (l001, l002, l003, l013, l101, l106); no new boards are needed. The existing tutorial cards (`ui/tutorials.js`) already teach rows, columns and regions; a contextual first-action line could reuse the existing rules bar (`#liveRules`) without new panels.
2. **Seam relation (l101):** draw one thin line/glow between the lit cell and the excluded pane using the existing glass-pane highlight and the hint pulse, and turn the lantern to show both faces. Uses `board-analysis.js` witnesses; no new materials.
3. **Accessibility:** an optional keyboard cursor reusing the hint highlight style, off by default, plus a screen-reader live region for status. Needs a design review before any change to the canvas.
Each item has a visual-risk level of low to medium and must pass the regression gate and product-owner approval before merging.

## Conflicts with product specification v3.0 (for the product owner)
- v3.0 assumes a separate P3 entry with its own stable ids and journey; the baseline keeps the single campaign path. Q01–Q06 map to native boards instead.
- v3.0 "no stored answer in the hint path" is met for the player hint; Master "Show solution" still reads the stored solution by design.
- v3.0 G1 measurement (12 new players, specific events) is not implemented in the baseline UI.
- v3.0 "one primary 3D play surface with dock layout" is replaced by the unchanged baseline lantern view.

## Open dependencies
Physical device validation (K-22), auditive quality control, real-player data, creative approval of any new visual element. G1 is not passed.
