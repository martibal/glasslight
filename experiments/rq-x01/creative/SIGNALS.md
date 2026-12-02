# RQ-X01 – shared visual and sensory signals

Owner: creative lead (Claude Opus). Applies to all seven families X00–X06. Self-made, no external assets.

## Principles
1. **The lantern is the play object.** Every family is played on 0.6.0's real lantern, with its glass, metal, dynamic backdrop and game feel. Signals are overlays on the existing 512 × 512 face canvas (`Pc` layout: margin 18, cell = 476 / n). Nothing here replaces the glass, the lantern or the backdrop.
2. **One meaning, one shape, in every family.** Focus, target, conflict, satisfied and continuation look the same everywhere. A player who learns them in X00 can read X06.
3. **Never colour alone.** Every state has a line, mark or symbol as well. `VOCABULARY` in `signals.js` lists colour plus form for each state, and the tests fail if two states in one family share a form.
4. **Warm gold = the player's light and progress. Cold blue-white = information and exclusion. Red only together with a crack mark.**
5. **Frame-rate independent motion.** Every animated signal takes a phase `t` from the caller (time-based). With reduced motion the caller passes `t = 0`, and every signal is still complete.
6. **Comparable feedback.** All families use the same cue names and levels (`sfx.js`): 0 conflict, 1 action, 2 partial, 3 group, 4 face, 5 solved. Intensity rises through voices, harmony and register, never above the loudest existing 0.6.0 cue (0.06). Haptics follow the same levels. The game's own sound toggles apply, because cues are built on 0.6.0's `ye()`.

## Files
| File | Content |
| --- | --- |
| `signals.js` | Drawing functions for all shared and family-specific signals, tokens, layout, vocabulary |
| `sfx.js` | Sound and haptic cues per level, composed from 0.6.0's `ye()` and scale |
| `preview.html` | Signal sheet for review (serve the folder and open; has a reduced-motion toggle) |
| `signals.test.js` | 30 tests: layout, every function draws, reduced motion, vocabulary uniqueness, cue loudness and hierarchy |
| `candidates/` | The creative lead's own verified example puzzles from the concept phase, offered as candidates only |

Tests run with `npx vitest run experiments/rq-x01/creative --config /dev/null`. They are not in the default include (`tests/*.test.{js,ts}`). The technical coordinator decides whether to add the path.

## Per family: what the player sees
| Family | Player action | Signals (from `signals.js`) | Partial (level 2) | Group (level 3) | Onboarding, task 1 |
| --- | --- | --- | --- | --- | --- |
| X00 Queens (control) | Tap: light, mark | `drawLight`, `drawExcluded`, `drawConflict`, existing region glow | — | region lit: `drawSatisfied` | Existing 0.6.0 presentation, unchanged |
| X01 Ringlys | Tap: light | `drawBeam` along row and column until a bar, `drawBar` with numeral, `drawDark` on request, `drawContinuation` where a beam turns a corner | a numbered bar met: gold numeral plus underline | every pane in a row ring lit | A single light; its beam is drawn running round the corner, and `drawContinuation` marks where it re-enters |
| X02 Relay / Glass Weave | Tap: rotate a pane 90° | `drawChannel` (dark or powered), `drawNode` source and sinks, `drawRotateHint`, `drawContinuation` | a sink lit (ring gets a filled centre) | the whole network connected | One pane out of line next to the flame socket; `drawRotateHint` on it |
| X03 Gjennomsyn | Tap: light; hold: look through | `drawThroughGhost` (back light, mirrored, dashed), `drawEclipse` when two lights line up, `drawSightline` in hints | — | a face solved without eclipse | Hold to look through: the ghost of a back light appears where a front light would eclipse it |
| X04 Glassmesteren | Drag along joints: cut lead | `drawCut` draft, set or invalid, `drawSizeClue`, `drawSatisfied` around a closed piece | a piece closed at the right size | all pieces closed | One clue and two cuts already drawn; the player closes the first piece |
| X05 Facet Lock | Drag a ring band sideways: rotate | `drawRingBand` with notches and home diamond, symmetry badge ↻p when period < n, `drawAlignTick` at seams, `drawRotateHint` | one seam aligned (solid tick) | a whole ring aligned | One ring one step off; its single open seam is shown as a dashed tick |
| X06 Crosscut | Tap a voxel in the active layer: filled or empty; layer pips switch depth | `drawVoxel`, `drawLayerPips`, clues via `drawProjectionStrip` on the lantern frame or a wall (the 18 px face margin is too small on a phone) | one projection met (gold plus straight underline) | one layer complete | Two layers; the first projection that settles a whole row is highlighted |

## Proposed rule lines (English UI, one line each; final wording belongs to the product lead)
- X00: "One light in each row, column and colour. Lights never touch."
- X01: "Light every pane. Light runs until iron stops it, round the corners too. Lights must not see each other."
- X02: "Turn the panes so the flame reaches every receiver."
- X03: "Hold to look through the glass. Two lights may never line up."
- X04: "Cut the glass. Each piece holds one number, and the number is its size."
- X05: "Turn the rings until every seam matches."
- X06: "Rebuild the glass inside the lantern from its shadows."

## Integration requirements (for the technical coordinator)
- Draw signals after the glass in the face canvas, before the texture upload. One call per signal; no global state is kept.
- Lights already render as lit glass in 0.6.0. `drawLight` adds the core for families that need a light on unlit glass (X01, X03).
- Continuation markers are needed wherever a rule crosses a face edge (beam, channel, piece, ring seam).
- Hints use the same three levels in every family: H1 `drawFocus`, H2 the family's relation signal (beam, sightline, channel, cut, tick, projection), H3 `drawTarget`. Hints must come from the family's solver deduction, never from a stored solution.
- Reduced motion: pass `t = 0` and skip camera turns; the signals carry the full information.
- Sound: create cues once with `createCues({ye, vibrate})` from the game's sound module and call the same names in every family.

## Creative acceptance (for the creative co-lead's quality control)
- [ ] All seven families are played on the real lantern, with the same glass, backdrop and polish.
- [ ] Every state is readable in greyscale (form, line, symbol).
- [ ] No signal covers information the player needs in that moment.
- [ ] Levels 0–5 feel distinct by ear on a phone speaker and on headphones, with no cue louder than 0.6.0's loudest.
- [ ] Reduced motion keeps every signal complete.
- [ ] Behaviour is the same at 30, 60 and 120 fps.
- [ ] Control board X00 matches 0.6.0 side by side.
