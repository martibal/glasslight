# Glasslight — Lanterns 0.3.0
Node 22.12+; npm install; npm run dev. Run npm run verify after installing Chromium with npx playwright install chromium. Vite builds dist/index.html as an offline HTML.
## Architecture
Engine and levels contain puzzle generation and data; gameplay/board-state.ts provides pure runtime rules; progression/campaign.ts owns unlocks and rewards; storage owns persistence; rendering owns scene setup and disposal; effects owns particle lifecycle and session timers; audio owns sound; worlds owns the harbour; UI owns styling and tutorials. The legacy controller still coordinates rendering, input, menus and frame animation.
## Scope
Campaign content and original save key remain unchanged. Conflict-free and hint-free stars are independent, and replay no longer replenishes hints. Pending win callbacks are cancelled on navigation. GPU cleanup protects shared textures. New TypeScript modules are strict; existing JS is not fully typed or renamed. The GLB loader is available but no authored models are integrated yet. The lockfile must be generated with npm install and committed; CI verification is required. No new worlds or visual redesign in this release.
