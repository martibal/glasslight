# Economy (E1)

Source of truth: `src/economy/config.json`. The formulas are in `src/economy/engine.ts`. `scripts/gen-economy.mjs` bundles both into `public/legacy/js/economy.js` as `window.GLEconomy`, with the formulas under `GLEconomy.engine`. The legacy game computes rewards, access prices, archive prices, archive packs and the streak bonus through `GLEconomy.engine`, so there is one implementation, and it is the one the tests check. Only the per-board reward table (`awards27`) still lives in the legacy data. `scripts/legacy/optimize.mjs` (step 8) keeps the legacy code wired to the engine after an import.

## Rules

**Boards pay for time.** Gold pays 35 lumen per minute of the board's time budget, never less than 2. Silver pays 85 % of gold, bronze 65 %. Rounding is half to even, the rule the shipped table was made with. Daily boards and master boards pay double. Archive replays pay like normal boards.

**Streaks** add 3 lumen per day, up to 30.

**Early milestones** pay 20, 30 and 40 lumen after 1, 5 and 15 solved boards.

**Access is priced from rewards.** One locked board costs 1.3 times its gold reward (at least 10), rounded to 5. A chapter, or what is left of it, costs 1.3 times the sum (at least 25). Access always costs more than the board pays back, so lumen is never earned by buying access.

**The archive** lets a player replay a missed daily board for 90 % of its gold reward (at least 10). A good solve earns a little back, a weak one does not. Packs cover several missed days at a discount: a week (7 days, 6/7 of the price) and a month (up to 30 days, at least 14 missing, 25/30 of the price).

**Renewable sinks**: freezing a streak costs 100, revealing a light 20, two-light mode 600 once.

**The shop** has 56 items totalling 37,500 lumen. Every item in a category costs the same, because within a category the items are equally good: materials and completion effects 1,000, backgrounds and palettes 750, music and victory music 500, side sounds 250. Categories differ a little by how much of the game they change. Every price fits the smallest lumen pack (1,000 lumen): one material, two pieces of music or four side sounds, so a buyer is not left with odd lumen they did not want.

**Money**: packs of 1,000, 3,000 and 7,500 lumen, and a starter pack of 2,000.

## The numbers

Across all 2,313 boards with a time budget (45.8 hours of play), a full gold run earns 96,248 lumen. The whole shop takes 39 % of that, about 18 hours of gold play. Lumen left over is meant for boards: chapters, To lys and the archive. More content should come as more boards, not dearer cosmetics.

## What the tests guard

`tests/economy.test.ts` fails when a change breaks one of these:

- the engine pays exactly what the shipped reward table pays, board for board
- every board pays at least the minimum, and gold ≥ silver ≥ bronze
- the average pay stays at the configured rate per minute
- daily and master double, archive does not
- access always costs more than gold pays back, and a bundle is never dearer than singles
- an archive day costs less than gold pays (above 25 lumen), and bronze never profits from a pack
- a pack is cheaper than its days one by one, and needs its minimum of missed days
- the shop stays between 35 and 50 % of a full gold run
- in each category, every item costs the same, in steps of 250 up to 1,000

## Changing the economy

1. Change `src/economy/config.json` and raise `version`.
2. Run `npm test`. A failing invariant means the change shifts the balance; decide whether the test or the change is wrong.
3. If rewards change, the reward table in the legacy code must change with them (`awards27` in `063.js`), and `node scripts/legacy/fixtures.mjs` refreshes the test fixture. Old saves must stay valid: validation accepts amounts from earlier versions.
