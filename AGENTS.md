# Notes for agents

- Read `docs/architecture.md` first. New code goes in `src/` (strict TypeScript, tested). The legacy layer in `public/legacy/` is the shipped game; edit it only for fixes, and never reintroduce `data:` URLs.
- The economy lives in `src/economy/config.json`. Never hard-code prices or rewards elsewhere.
- Do not edit generated files: `public/legacy/js/economy.js`, `public/legacy/data/*`, `legacy-manifest.json`, `tests/fixtures/economy.json`.
- Run `npm run verify` before proposing a change.
- The UI is Norwegian first, with English as the second language. Keep the visual rules in `docs/` and the review notes: calm, premium, no generic AI styling.
