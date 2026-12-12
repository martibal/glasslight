# R4 RC3 Fullskjerm — staged import

**Status: payload not yet uploaded.** This branch preserves the existing Vite project and is reserved for the latest visual candidate. The full payload is prepared as a verified Git bundle, not yet present in the remote tree. No release approval, main merge, rebranding, or Android cloud build is implied.

Bundle: `Glasslight_R4_RC3_Fullskjerm.git.bundle`

- Bundle SHA256: `c9530c3ed827bbeffff402f9817e37b6c30e8efd96cdcedd6ce84bda64291758`
- Import commit: `466af34d0353ce87037f8b1c2f1c37cdb54534e3`
- 651 tracked files under `r4/rc3-fullskjerm/`, including production and test HTML, complete Capacitor project and www, shaders, build scripts, QA evidence and RC3-FX baseline inputs.
- Personal phone screenshot excluded. No signing credentials included. Archive duplicates are represented as extracted files.

## Import from a clean clone

```sh
git fetch /path/to/Glasslight_R4_RC3_Fullskjerm.git.bundle refs/heads/snapshot-r4-rc3-fullskjerm
git cherry-pick FETCH_HEAD
git push origin release/r4-rc3-fullskjerm
```

Keep `main` unchanged until the candidate is approved. The nested Android workflow is archived source, not an active root workflow.
