# Glasslight — Product & Player Experience Foundation
Status: phase 1, 2026-12-01. Product lead working decisions; commercial model and major investments require owner approval. This document does not authorize changes to art direction or core rules.

## Mandate
Internationally competitive mobile game with substantial revenue potential; broad casual-to-expert audience; preserve deductive lantern gameplay and build meaningful systems around it. English player-facing copy. Product lead independently owns onboarding, player psychology, economy, competitive intelligence and player flow.

## Evidence and positioning
Glasslight is a cozy deductive puzzle adventure: solve glass lanterns and bring a dark world back to life. Test the positioning rather than treating it as validated demand. Source audit: src/progression/{campaign,city,collection,daily,weekly,metrics}.ts, src/ui/tutorials.js, docs/master-mode.md. Current code includes six thematic districts, 36 documented campaign boards, three buildings with four tiers, shards/blueprints, cosmetic collection, daily streaks, weekly goals and rotating events. No runtime playtest performed in this audit.
Competitive evidence:
- [LinkedIn Queens](https://www.linkedin.com/help/linkedin/answer/a6269510): low entry friction and daily rhythm.
- [Crowns Star Battle reviews](https://apps.apple.com/us/app/crowns-star-battle/id6747024378?platform=ipad&see-all=reviews) and [Crowns logic reviews](https://apps.apple.com/us/app/crowns-logic-puzzle-game/id6739421149?platform=ipad&see-all=reviews): reported advertising, controls, difficulty and limits; anecdotal, not representative.
- [Nonograms Katana](https://play.google.com/store/apps/details?hl=en&id=com.ucdevs.jcross): closest conceptual benchmark for deduction plus resource-based meta; reviews suggest both appeal and grind risk.
- [Lovedoku](https://play.google.com/store/apps/details?id=com.severex.love.sudoku.logic.puzzle), [Duko](https://play.google.com/store/apps/details?id=com.devdog.duko): logic with story progression; combination is not unique.
- [Royal Match](https://www.royalmatch.com/), [Two Dots](https://play.google.com/store/apps/details?id=com.weplaydots.twodotsandroid): restoration, varied content and events; not direct economic comparables.
- [GameAnalytics 2025 benchmarks](https://www.gameanalytics.com/reports/2025-mobile-gaming-benchmarks), [Adjust 2026](https://www.adjust.com/resources/ebooks/gaming-app-insights/), [AppsFlyer Q3 2026](https://www.appsflyer.com/blog/measurement-analytics/gaming-app-market-benchmarks-q3/): retention context; not Glasslight forecasts.
- [Ryan, Rigby & Przybylski (2006)](https://doi.org/10.1007/s11031-006-9051-8), [Przybylski et al. (2010)](https://doi.org/10.1037/a0019440): competence, autonomy, relatedness as motivation framework. Specific Glasslight timing and reward designs are hypotheses.

## Prioritized backlog
| ID | Priority | Requirement | Acceptance criteria |
| --- | --- | --- | --- |
| PX01 | P0 | First-time experience starts with play; teach one rule at a time | No compulsory account/store; median first win <=60s, first meaningful restoration <=5min in observed test; independent play after instruction |
| PX02 | P0 | Preserve puzzle integrity and accessible controls | Every shipped board has unique solution and supported deduction proof; undo/marking and non-color-only distinctions verified on mobile; hints explain reasoning |
| PX03 | P0 | First restoration guaranteed through normal onboarding | Players using hints can afford a visible, persistent first restoration within onboarding; no grind or purchase; test save/reload and repeat reward |
| PX04 | P0 | Meaningful feedback | Reversible in-board progress feedback; no irreversible currency payout until completion; clearly distinguish region satisfied vs logically proven; victory shows world impact, reward and next action |
| PX05 | P0 | Correct metrics | Exact-day D1/D7/D30 distinct from rolling retention; unique install cohorts and session definition; measure first action/win/restoration, tutorial steps, board outcomes and exits; privacy-minimal, no unnecessary personal data |
| PX06 | P1 | Balance economy | Model assisted and expert paths; ordinary completion funds ordinary progression; mastery bonuses optional; no mandatory daily activity; no single dominant building choice; test replay farming and finite content |
| PX07 | P1 | Progressive disclosure | Reveal collection, blueprints, daily and weekly systems only after relevant gameplay; always allow continue campaign; clear next milestone, no stacked modal interruptions |
| PX08 | P1 | Content pipeline | Difficulty based on deduction techniques and observed solve time; separate beginner and expert routes without mandatory guessing; validate generator output before shipping |
| PX09 | P1 | Retention rhythm | Optional daily challenge with difficulty bands; weekly goals feasible without replay grind; missed events do not block core progression; cosmetics remain earned |
| PX10 | P2 | Monetization experiments | No payment integration until retention test; owner approval of final model; test demand for cosmetics, premium campaigns, themes and optional rewarded ads; no forced ads mid-board or pay-to-win |

## Economy baseline and hypotheses
Current restoration costs 2170 shards + 9 blueprints. Base reward 20 completion +10 no-conflict +10 no-hint, replay 5; size factor min(1.6, k*n*n/75). A single 4x4 perfect board yields 8 shards. Inn tier 2 improves hints, tier 3 doubles daily shard reward, tier 4 gives 50% bonus, creating possible dominant strategy. Blueprint access via flawless sufficiently large boards, districts, daily and weekly rewards may disadvantage assisted players. Simulate both paths before changing constants. Suggested prototype: guaranteed onboarding restoration grant or lower first cost, deterministic blueprint path for campaign completion, mastery recognition separate from essential currency. No paid currency or random paid rewards proposed. Do not silently alter existing saves.
 
## Journey and validation
0–10s first action; <=60s first win; 1–3min first full lantern; <=5min first restoration; 5–10min first choice; 10–30min first larger milestone. Next-day challenge optional. Test 12–20 new players across casual and experienced segments as qualitative discovery, not statistical proof. Record comprehension, time, errors, unprompted desire to continue, friction and perceived world impact. Iterate on P0 before content expansion. Soft launch aspirational gates (not benchmarks): onboarding 90%, D1 40%, D7 18%, D30 8%. Report confidence intervals, acquisition channel, platform, cohort size and mature observation windows. No paid acquisition scaling before measured retention and LTV/CAC.

## Handoff
Creative: world restoration visibly linked to solved lanterns; communicate state with lighting, audio and accessible non-color cues; own aesthetic choices.
Engineering: implement P0 in isolated changes with regression tests, including reward idempotency and save migrations. Do not build monetization SDKs or large content expansion yet.
Owner: approve final monetization, major core changes and significant investment. Current recommendation free-to-play with optional cosmetics/premium content, subject to testing.
Limitations: source audit and public competitor listings/reviews only; no hands-on competitor or Glasslight playtest, no representative market sizing, actual revenue estimates or validated retention. This is foundation, not final commercial specification.
