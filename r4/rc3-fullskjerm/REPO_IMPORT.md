# R4 / RC3 Fullskjerm repository snapshot

Latest visual candidate, NOT a release approval. Legacy Vite/TypeScript sources remain in the existing repository root. No public product name, Android application ID or signing settings have been changed. The Android workflow is stored inside `work/cap/.github/workflows/` as source only; it is not activated at repository root.

- `work/release/`: standalone production and test candidates.
- `work/cap/`: Capacitor project, split web assets, native overlays, build scripts and checksums.
- `work/`: Fullskjerm verification source, shaders, tests, measurements, logs and diagnostic renderings.
- `baseline_fx/`: exact prior RC3-FX HTML inputs and its verification source, required to reproduce the Signatur baseline. Not every historical checkpoint is included.

The personal phone QA screenshot is excluded from this public Git snapshot; its original archive remains separately available. Generated archives are not duplicated. No keystore, credential, private backup or build output is intentionally included. This is a structured snapshot, not a refactoring of the historical Vite project.

## Rebuild and verify
From `work/` with Python and Node (see original README for requirements):

```
python build_signatur.py ../baseline_fx ../reproduced
python make_fullscreen_shaders.py
python patch_fullscreen.py ../reproduced release
python run_fullscreen_checks.py
```

The Android project has not been compiled here. Its original workflow expects the Capacitor project at repository root, so do not dispatch the historical root workflow as a build of this candidate. Final integration and explicit approval are required before Android cloud builds or merging to main.

`SNAPSHOT_SHA256SUMS.txt` is the manifest for this Git snapshot. `ORIGINAL_DELIVERY_SHA256SUMS.txt` is the original delivery manifest, for reference; archive containers named there are represented by extracted files instead. Original test logs are historical evidence, not a new physical device test.
