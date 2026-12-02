# Open gates after RQ-X01

These are **not** passed and are not claimed to be passed by the automated tests.

| Gate | Status | What is needed |
|---|---|---|
| K-22 physical device | **open** | Play the HTML on a real phone (touch precision on 4×4 and 5×5 panes, the X04 joint targets, the X05 ring drag, the X06 layer editor, sound and haptics). All browser tests ran in headless Chromium with SwiftShader (software GL) at 390×844 with emulated touch. |
| Human listening | **open** | The creative sound cues (`sfx.js`) were never heard by a person in this session. |
| Real-player data | **open** | Difficulty, learning curve, enjoyment and distinctiveness are unmeasured. Uniqueness and deductive solvability are mathematical facts about the models, not measured human difficulty. |
| G1 / Port A / Port B | **not passed** | Unchanged by this work. |
| GL-CD01 scope approval | **open** | D-3, D-8 and D-10 are still open (separate plan branch `gl-cd01-plan`). |
| Merge to main | **not done** | Requires explicit approval. `release/0.6.0` untouched. |

Physical test protocol: see `PHYSICAL-DEVICE-TEST.md`.
