# Candidate puzzles from the concept phase (offered, not integrated)

The creative lead's own example puzzles from the concept response, with the scripts that generate
and verify them (Python 3, no dependencies). Task design for RQ-X01 belongs to the product lead, and
solver verification belongs to the technical lead. These are offered as candidate material only.

| Script | Family | Verified property |
| --- | --- | --- |
| `akari.py` | X01 Ringlys (3 faces of 3×3, rows wrap) | exactly one solution; the flat strip without wrap has 0 |
| `through.py` | X03 Gjennomsyn (two opposite 5×5 faces) | each face alone has 3 solutions; together exactly 1 (meets the X03 requirement) |
| `shikaku.py`, `shik_steps.py` | X04 Glassmesteren (rectangles that may wrap) | exactly one solution; flat strip has 0; `shik_steps.py` prints a deduction path without guessing |
| `cracked.py`, `cracked_steps.py` | not an RQ-X01 family (counting) | kept for reference |
| `wick.py` | not an RQ-X01 family (path) | kept for reference |

Finding relevant to X04: rectangular pieces never gave a unique Queens board (0 of 5,307 random
5×5 splits), so a "cut then light" combination needs free-form pieces.
