# RQ-X01 — the 28 selected tasks
Each family has four stages: guided introduction, independent application, new deduction, consolidation. All 28 are selectable. Hints are computed from the current board and never apply a stored solution. Titles, goals and sizes below come from the models actually playable in this build.

## X00 — Native lanterns
**Rules:** One light per row, column and region on each face. Lights cannot touch, even diagonally or across a joined edge between faces.

**How to play:** These four boards run on the existing 0.6.0 engine. Tap to light, hold to mark dark.

**Interaction:** Tap a pane to place a light. Hold a pane to mark it dark. Hints point at the next logical step.

| ID | Title | Learning goal | Model size | Deduction steps | Source |
|---|---|---|---:|---:|---|
| X00-01 | Amber Light | Use the existing row, column, region and non-touch rules. | 1 × 4×4 | 0 | technical/bank.json · X00-01 |
| X00-02 | Tide Glow | Solve an existing board independently. | 1 × 4×4 | 0 | technical/bank.json · X00-02 |
| X00-03 | Wick Window | Apply the same rules to several faces. | 3 × 5×5 | 0 | technical/bank.json · X00-03 |
| X00-04 | Dusk Light | Use mandatory cross-seam exclusions. | 3 × 5×5 | 1 | technical/bank.json · X00-04 |

## X01 — Light & bars
**Rules:** Every open pane must be lit. Two lights may not see each other. A numbered bar needs exactly that many lit neighbours (up, down, left, right). Beams stop at bars and at the board edge.

**How to play:** A light shines along its row and column until a bar or the edge. There is no wrapping.

**Interaction:** Tap a pane to place a light; its beam shows along row and column. Hold to mark a pane dark when you are sure it holds no light. Read numbered bars: they count the lit panes touching them.

| ID | Title | Learning goal | Model size | Deduction steps | Source |
|---|---|---|---:|---:|---|
| X01-01 | First glow | Learn coverage and blocked sight. | 3×3 | 7 | technical/bank.json · X01-01 |
| X01-02 | Across the wall | Use a wall count independently. | 4×3 | 9 | technical/bank.json · X01-02 |
| X01-03 | Hidden light | Combine coverage and mutual exclusion. | 4×4 | 12 | technical/bank.json · X01-03 |
| X01-04 | Lantern keeper | Resolve overlapping lines and wall counts. | 5×4 | 15 | technical/bank.json · X01-04 |

## X02 — Glass weave
**Rules:** Every channel end must meet an end on the next pane. Nothing may open off the board. All panes form one connected network that grows from the flame, with no loop.

**How to play:** Each pane carries channel ends. Rotate panes so every end meets another end, with no loose end at the edge and no loop.

**Interaction:** Tap a pane to rotate it a quarter turn. Hold a pane to lock it once it is right; locked panes will not turn. Check the edge first: ends that open off the board must turn away.

| ID | Title | Learning goal | Model size | Deduction steps | Source |
|---|---|---|---:|---:|---|
| X02-01 | First link | Rotate a component until its ports match. | 2×2 | 6 | technical/bank.json · X02-01 |
| X02-02 | Turn the branch | Match branches and exterior boundaries. | 3×2 | 11 | technical/bank.json · X02-02 |
| X02-03 | Interlocking paths | Resolve linked orientations. | 3×3 | 18 | technical/bank.json · X02-03 |
| X02-04 | Glass weave | Build a larger connected network. | 4×3 | 21 | technical/bank.json · X02-04 |

## X03 — Through the glass
**Rules:** On every face: one light per row and per column, and no two lights touch, even diagonally. A channel joins two panes: they cannot both hold a light. Fixed lights are given.

**How to play:** Turn the lantern to see the faces. Lettered channels run through the inside and join two panes.

**Interaction:** Tap a pane to place a light, hold to mark it dark. Drag to turn the lantern and see every face; the dots below jump between faces. Follow a lettered channel from one face to the other: its two ends are linked.

| ID | Title | Learning goal | Model size | Deduction steps | Source |
|---|---|---|---:|---:|---|
| X03-01 | Through the Glass | Trace a clear interior channel | 2 × 4×4 | 1 | product/manifest.json · X03-01 |
| X03-02 | Twin Shadows | Combine two locally ambiguous faces | 2 × 4×4 | 2 | product/manifest.json · X03-02 |
| X03-03 | Inner Witness | Propagate a forced pattern through a third face | 3 × 4×4 | 3 | product/manifest.json · X03-03 |
| X03-04 | Four-face Sight | Chain sightline deductions through four faces | 4 × 4×4 | 4 | product/manifest.json · X03-04 |

## X04 — Glazier
**Rules:** Cut the board along the joints into connected pieces. Every piece contains exactly one number, and its size equals that number. Every pane belongs to a piece.

**How to play:** Draw borders between panes. Each piece holds one numbered pane, and the number is the size of the piece.

**Interaction:** Tap a joint between two panes to draw or remove a border. Hold a joint to mark it as joined (no border). Count a piece: when it reaches its number, close it off.

| ID | Title | Learning goal | Model size | Deduction steps | Source |
|---|---|---|---:|---:|---|
| X04-01 | First mosaic | Construct regions of indicated size. | 3×2 | 1 | technical/bank.json · X04-01 |
| X04-02 | Shared border | Deduce a shared boundary. | 3×3 | 3 | technical/bank.json · X04-02 |
| X04-03 | Interwoven glass | Resolve competing candidate shapes. | 4×3 | 6 | technical/bank.json · X04-03 |
| X04-04 | Master glazier | Cover a larger mosaic without overlap. | 4×4 | 9 | technical/bank.json · X04-04 |

## X05 — Facet lock
**Rules:** At every seam between two rings, the symbols that face each other must be the same. Blank sockets match anything. Bronze frame rings are fixed and never turn.

**How to play:** Each ring carries symbols. Where two rings touch, facing symbols must match. A blank socket matches anything.

**Interaction:** Drag a ring sideways to turn it, or use the arrow buttons. Lock a ring when it is right; a locked ring will not turn. Start from the fixed bronze ring and match outward.

| ID | Title | Learning goal | Model size | Deduction steps | Source |
|---|---|---|---:|---:|---|
| X05-01 | First turn | Turn a ring relative to fixed reference. | 2 rings × 4 slots | 1 | technical/bank.json · X05-01 |
| X05-02 | Two seams | Align two interfaces. | 3 rings × 5 slots | 2 | technical/bank.json · X05-02 |
| X05-03 | Pattern lock | Intersect two ambiguous interface constraints. | 3 rings × 6 slots | 2 | technical/bank.json · X05-03 |
| X05-04 | Master rings | Resolve coupled rings between two fixed reference rings. | 4 rings × 8 slots | 4 | technical/bank.json · X05-04 |

## X06 — Crosscut
**Rules:** Every voxel is filled or empty. For every line of voxels along any of the three axes, the number on the wall is the exact count of filled voxels on that line.

**How to play:** The walls show how many voxels are filled along each line. Use the layer editor to place or clear voxels.

**Interaction:** Pick a direction and a layer, then tap a cell to fill it. Hold to mark it empty. Drag the crystal to look at it from any side. Combine two walls: a line that must be full or empty settles its voxels.

| ID | Title | Learning goal | Model size | Deduction steps | Source |
|---|---|---|---:|---:|---|
| X06-01 | First crystal | Read line sums from three axes. | 2×2×2 | 8 | technical/bank.json · X06-01 |
| X06-02 | Side view | Combine two projections to force voxels. | 3×2×2 | 12 | technical/bank.json · X06-02 |
| X06-03 | Cross section | Use all three axes for a larger structure. | 3×3×2 | 18 | technical/bank.json · X06-03 |
| X06-04 | Crystal core | Reconstruct a three-dimensional core. | 3×3×3 | 27 | technical/bank.json · X06-04 |
