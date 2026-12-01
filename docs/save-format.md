# Save format

| localStorage key | Content | Written by the app |
|---|---|---|
| `glasslys-lanterns-v1` | The original save: the bare progress object. | Never. Only removed by "Restart prototype". |
| `glasslys-save-v2` | Live save: `{v, savedAt, check, data}`. `data` is the progress as a JSON string, `check` its FNV-1a checksum. | Every save. |
| `glasslys-save-v2.bak` | The last valid live save from before the most recent write. | Before each live write. |
| `glasslys-metrics-v1` | Local play metrics, see `metrics.md`. | Metrics code. |

## Reading, in order
1. Live save, if the envelope, version and checksum are valid.
2. Backup, if valid. The live save is repaired from it.
3. The v1 save. It is copied into a v2 envelope; v1 itself is not modified.
4. Defaults.

## What the backup is, and is not
The backup holds the **previous valid state**, one write back. It is not a history: progress made between that state and the damage can be lost when the app falls back to it, and it is not refreshed from a damaged live save. The v1 copy (made at migration time) is the oldest, coarsest fallback.

## Saves from a newer version
If the live save **or the backup** has `v` greater than this app knows:
- The save is never read as ours and never replaced by older progress or by defaults, even if a v1 save exists.
- The app shows a blocking "Update needed" notice (`#saveLock`) instead of the game, so progress does not appear to have vanished.
- Every write is refused (`writeSave` returns false), including the backup slot, and "Restart prototype" is refused too (`clearSaves`/`resetProgress` return false). Nothing is changed or deleted.
Tests: `tests/storage.test.ts` ("guarantees" block) and the newer-version journey in `tests/browser/journeys.spec.ts`.

## Guarantees and how they are tested (`tests/storage.test.ts`, `tests/browser/journeys.spec.ts`)
- Idempotent: migrating twice gives the same result and the same stored bytes.
- Interruption: every write is one `setItem`. A failed write at any step leaves the old state readable, and the next start completes the migration.
- Restore: truncated, edited or garbage live saves fall back to the backup, then to v1.
- Unknown fields are preserved, so later phases can add data (preferences, personalisation, voluntary restoration choices) next to the progress. The world model is derived from `done` and is never stored.
- Campaign version `cv` (see `src/storage/migrations.ts`) is separate from the storage version.

## Limits
Checksums detect damage, not tampering. localStorage can still be cleared by the browser or OS; the wrapped app should use the same envelope on a file-backed store.
