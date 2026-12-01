# Local play metrics

Stored on the device only (`glasslys-metrics-v1`). Nothing is sent anywhere. The screen is opened with `?stats` or five taps on the title, and only exists in dev and master builds. "Copy metrics as JSON" exports the data by hand.

| Metric | Definition |
|---|---|
| sessions, days | App opens; distinct calendar days with a session. |
| milestones | First date a funnel step happened (`FUNNEL` in `metrics.ts`). |
| starts | Times a board was opened. |
| completes, seconds | Solves, and active seconds spent on the solved attempt. Active time excludes time the app was in the background; one attempt is capped at 3600 s. |
| hints, conflicts | Hints used and conflicts shown in solved attempts. |
| engage.firstActionSum / Count | Active seconds from opening a board to the first tap or mark (cap 600 s each), and how many boards had one. Mean = Sum / Count. |
| engage.abandons | The board was left (back, or another board opened) before it was solved. |
| engage.interruptions | The app went to the background while a board was open and unsolved. |

Learning-curve basis: `docs/data/board-difficulty.csv` holds the structure and solver difficulty of all 300 boards (level, deduction steps, givens, constraints, cross-face regions). Combine it with completion rate, active time, hints and abandons per board.
