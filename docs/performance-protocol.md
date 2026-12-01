# Performance protocol

Goal: comparable frame measurements on the devices we actually have, with no purchases, rentals or paid services.

## Tool
`npm run dev`, open `http://<host>:5173/?perf` (dev builds only; the meter is not in production bundles). An overlay shows fps, average, p95 and worst frame time; `window.__perf.summary()` returns frames, fps, avgMs, p95Ms, p99Ms, worstMs and longFrames (> 33.4 ms), and `__perf.reset()` clears. Background time is ignored.

## Scenarios (60 s each, after 10 s warm-up)
1. Home screen (harbour). 2. Board 1. 3. A 3-face board. 4. A 6-face board (chapter 6, boards 251–300). 5. Solve a board (win effects). 6. Turn the lantern continuously.

## Record per device
Model, OS and browser version, screen size and pixel ratio, battery level and power-saver state, scenario, the `summary()` JSON. Run each scenario twice and keep the worse one.

## Pass thresholds (working targets, to be confirmed in F1)
p95 ≤ 33.4 ms and no more than 2% long frames on the weakest available device; 60 fps typical on the reference device.

## What has and has not been measured
- Automated runs use software WebGL (SwiftShader) without a GPU, so their frame times say nothing about phones. They only check that the scenes run without errors.
- No physical-device measurement has been done in F0. Per decision D-4 only existing equipment is used; the device list and results go in the table below when someone with a device runs the protocol. Missing coverage (low-end Android, older iPhone, tablet) is recorded here and does not by itself block concept work.

| Device | OS/browser | Scenario results | Date | Who |
|---|---|---|---|---|
| (none yet) | | | | |
