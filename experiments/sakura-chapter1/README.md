# Sakura Garden — phase A/B approval gate
Status: isolated foundation; no runtime imports, no migration writes, no merge. Feature flag SAKURA_CHAPTER1 defaults false. Enabling an explicit argument runs a pure proposal only. Phase C requires owner approval plus the correct runtime baseline.

## A. Source lock
- GitHub main: d710d37275bc4bc00e054c7e00e7ff58b4a86e8e (package version 0.5.0; incompatible campaign/city economy). Branch is based on this commit for source control only, not as the 1.8.0 runtime.
- Local authoritative artifact: Glasslight180.html, title Glasslight 1.8.0 – Living Sanctuary; SHA256 f893fcb4e5f5f8e61ddfac10c31aed84532c687f63ff6f30247cddeb13fc7411. Not yet committed or reproducibly built from GitHub. Must establish an authoritative 1.8.0 code baseline before C.
- Locked animation: Glasslight_Sakura_KP4_Locked.html, SHA256 5f9734891581bdaf7d98482609b4648558d49530413778f85f5a66c97524c29c. No animation revisions. Subtle upscales and MJ metadata still pending.
- Test campaign only GL140-01 through GL140-12, no daily/workshop/event/chapters beyond this in test entry points. Existing saves beyond 12 preserved, not truncated. Order from locked prototype: sakura, water, bridge, toro, teahouse. Costs 10/40/70/100/130; seven slots.
- Scope restriction is data only at A/B; no test build or app routing changed.

## B. Actual 1.8.0 keys
| Key | Data / action |
|---|---|
| gl8-master-glasslys-save-v2 | Main envelope (v=2, savedAt, check, data): board completion, cells, unlocks, hints, settings, daily, collection/legacy city. Preserve whole envelope and unknown fields. |
| gl8-master-glasslys-save-v2.bak | Previous good envelope; keep recovery semantics. |
| gl8-master-glasslys-lanterns-v1 | Legacy source; do not delete or rewrite. |
| glasslight.mastery095.v1 | records[boardId] {rank, paid, bestTime, bestErrors, unassisted}, wallet[0] Shards, wallet[1..2] other currencies, owned, equipped, attempts, garden156. Add sakuraChapter1 here, not a second wallet. |
| gl8-master-glasslys-metrics-v1 | Existing local metrics. Preserve; add pseudonymous events only with test consent. |
| glasslight097.owned / glasslight097.equipped / glasslight.atelier096.override | Cosmetic ownership, equipment, previews; preserve. |
| glasslight.backlight124 / glasslight.render123 / glasslight.visual140 | Display preferences; preserve. |

The older GitHub main uses unprefixed glasslys-save-v2, glasslys-save-v2.bak and glasslys-lanterns-v1 with city.wallet.shards, city.paid and city.tiers. Those are NOT the 1.8.0 mastery economy. Do not import or combine balances automatically.

## Proposed migration (approval required)
1. Feature off: no Sakura writes or grants. For testing use separate app origin/profile; retain byte-for-byte pre-migration exports of all keys. Validate JSON, envelope checksum and version, wallet and legacy tier ranges; quarantine invalid/future schema, no silent reset. Preserve unknown data, records, paid and existing balances.
2. Preview from a clone of mastery095; new schema 1 has 5 booleans, 7 permanent slot IDs, pendingPresentation list and migration log. No old upgrades transferred as restored objects; legacy garden156 retained for audit. Compensation only once, add Shards to wallet[0]. Preserve other currencies.
3. Historical hub gardenBuy156 stored only tier and wallet, no receipts. Local 1.6.0 prices vs 1.7.0/1.7.1/1.8.0 differ on upgrades 3/4; exact spent amount cannot be inferred from tier alone. First two per object match. Use verified transaction/version evidence per upgrade where available, otherwise block ambiguous affected profile for explicit policy approval. Do not substitute latest prices silently. Crystal deductions have no approved Shards conversion; this proposal refunds Shards only. Example bridge tier 2 = 180; bridge tier 3 = 500 (1.6.0) or 830 (1.7+). If prices are ambiguous no partial credit is applied. Log migration ID, per-tier amount and provenance, before/after balance; log timestamp and source snapshot checksum at actual commit. Review historical gold policy: proposed no automatic retroactive awards until owner decides whether existing first Gold merits a slot, since timestamp/order not recorded. New test profiles start empty.
4. Actual commit (not wired): one serialized localStorage write for mastery wallet + record + garden + compensation marker. Preflight backup and read-back verification; write failure leaves old state. Do not keep old hub purchases enabled on migrated profile (could spend again). Rollback requires snapshot/isolated profile, not toggling flag after spending. Use single-writer guard and durable journal for progress envelope vs mastery, unique completion transaction ID, idempotent resume, no duplicate currency or presentation. Keep existing masteryFinish as canonical award; reserve slot in same mastery write using previous rank < 3 and new rank 3. No trophy for other boards/ranks. After seven slots preserve rewards and existing collection, no overwrite. No repeat Gold award.
5. Restoration purchase: verify current next object and sufficient balance, subtract once and commit bit + pending presentation atomically, then animate. Skip/restart consumes presentation only; does not charge. Continue works even with insufficient balance. No phase C implementation yet.
6. Failure cases for future storage adapter: write quota/failure, corrupt live and backup, newer schema, interruption between keys, double click, two tabs, replays and skipped animation; 32 art combinations and physical Android. Pure proposal tests do not exercise storage failure or actual app integration.

## Actual Shards curve
masteryTargets uses measured[boardId]?.level then board.level. No measured entry for GL140-01..12; actual difficulty 2 for 1–10, 3 for 11–12. masteryReward base 10/20/35/60, multiplied by factor 1 or 1.5 and floored per currency. masteryFinish pays max(0, target-paid) once; eligibility excludes event/workshop. No additional city economy in calculation. Rank determined by elapsed time and errors; hints are recorded but do not independently restrict rank in this function. Do not change rank rules.
Thresholds 10/50/120/220/350 cumulative. With 0 initial balance, no other spends or replay, buy as soon as affordable:
| Result each board | Total | Sakura | Water | Bridge | Toro | Teahouse |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Completed | 130 | 1 | 5 | 12 | >12 | >12 |
| Bronze | 260 | 1 | 3 | 6 | 11 | >12 |
| Silver | 454 | 1 | 2 | 4 | 7 | 10 |
| Gold | 780 | 1 | 1 | 2 | 4 | 6 |
First object guaranteed affordable after board 1 barring other spend. No empirical expected rank mix yet; Silver is planning scenario, not prediction. Price unchanged. Completed-only player cannot restore all five within test chapter without rank improvement; Bronze-only needs 90 more. At Gold two early purchases can become affordable at board 1; UI still one label/animation at a time. Track whether this pacing is acceptable.

## External test instrumentation
20–50 participants, 12 boards only, consent, pseudonymous ID, per-session sequence/time, unique board ID, prior/new medal, attempt ID, wallet delta, restoration and trophy event IDs. First session = from first app foreground to explicit session end or 30 min inactivity (proposed convention); count participants committing first restoration within that session / all participants starting first session, include zero completions. Gold replay metric = unique participants starting replay on an already completed non-Gold board with declared Gold objective / all participants with at least one completed non-Gold board and opportunity to replay; record actual replay and subsequent first Gold separately, don't infer intent from replay alone. Report additional all-participant rate, raw counts/denominators, device and rank distributions. Consent before capture, local export first; no new paid service. Preserve previous plan criteria. No claim of statistical market validation.

## Verification
rules.json extracted from actual local 1.8.0 data; foundation.mjs contains pure gated proposal functions and 37 assertions run in JS tool runtime, passed. Reproduce from checkout with Node >=22.12:
```sh
node --input-type=module -e "import {selfTest} from './experiments/sakura-chapter1/foundation.mjs'; console.log(selfTest()+' assertions passed')"
```
No CI, browser, storage adapter or full main regression executed for this scaffold. Do not label as a test build. C is blocked by 1.8.0 source-control baseline and migration policy approval. No merge.
