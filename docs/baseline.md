# Comparison baseline

The version before the F0 work is preserved so every later change can be compared against it.

- Git: branch `baseline/0.5.0` at commit `1ca7f3f` (version 0.5.0 plus the first test and README fixes). A tag could not be pushed from the working environment (the proxy refused tag pushes), so a branch is used instead. Create the tag from that commit on a normal machine if wanted: `git tag baseline/0.5.0 1ca7f3f && git push origin baseline/0.5.0`.
- Behaviour: 300 boards, campaign data version `cv` 4, save key `glasslys-lanterns-v1`. That key is never rewritten by F0 and F0 saves migrate from it, so the baseline build keeps working on a device that has played the new version.
- To run the baseline: `git worktree add ../glasslight-baseline baseline/0.5.0 && cd ../glasslight-baseline && npm ci && npm run dev`.
- Known gaps in the baseline that F0 fixed: no save backup or checksum, test hooks and Master code in production bundles, 69 boards with an over-stated `level`, no first-action/abandon/interruption metrics.
