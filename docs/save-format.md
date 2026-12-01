# Save format

| localStorage key | Content | Written by the app |
|---|---|---|
| `glasslys-lanterns-v1` | The original save: the bare progress object. | Never. Only removed by "Restart prototype". |
| `glasslys-save-v2` | Live save: `{v, savedAt, check, data}`. `data` is the progress as a JSON string, `check` its FNV-1a checksum. | Every save. |
| `glasslys-save-v2.bak` | The previous valid live save. | Before each live write. |
| `glasslys-metrics-v1` | Local play metrics, see `metrics.md`. | Metrics code. |

## Reading, in order
1. Live save, if the envelope, version and checksum are valid.
2. Backup, if valid. The live save is repaired from it.
3. The v1 save. It is copied into a v2 envelope; v1 itself is not modified.
4. Defaults.
A live save with `v` greater than the app knows is never read or overwritten (`newer-version`), so an older build cannot destroy a newer save.

## Guarantees and how they are tested (`tests/storage.test.ts`, `tests/browser/journeys.spec.ts`)
- Idempotent: migrating twice gives the same result and the same stored bytes.
- Interruption: every write is one `setItem`. A failed write at any step leaves the old state readable, and the next start completes the migration.
- Restore: truncated, edited or garbage live saves fall back to the backup, then to v1.
- Unknown fields are preserved, so later phases can add data (preferences, personalisation, voluntary restoration choices) next to the progress. The world model is derived from `done` and is never stored.
- Campaign version `cv` (see `src/storage/migrations.ts`) is separate from the storage version.

## Limits
Checksums detect damage, not tampering. localStorage can still be cleared by the browser or OS; the wrapped app should use the same envelope on a file-backed store.
