# Start screen

The start screen is the game's hexagonal lantern (`A2_hex`) lighting up over the aurora, rendered in Blender and animated with CSS while the game loads.

## Pipeline

1. **Export the lantern** from the running game (preview server on port 4173):
   `python3 tools/splash/export-lantern.py` writes the lantern geometry, colours and solution lights to `hex.json`.
2. **Paint the sky:** `python3 tools/splash/sky.py` writes `sky.png`, `mtn_far.png` and `mtn_near.png`. Run `python3 tools/splash/sky.py sky_noaur.png` for the same sky without the aurora.
3. **Render** with Cycles (`pip install bpy`). Each render takes 10 to 15 minutes at full size on two CPU cores.
   - `PROJ=proj.json python3 tools/splash/render.py 1080 2340 96 B.png`: lights on, plus the screen outline of every light.
   - `LIT=0 python3 tools/splash/render.py 1080 2340 96 A.png`: lights off.
   - `SKYIMG=sky_noaur.png python3 tools/splash/render.py 1080 2340 96 C.png`: lights on, no aurora.
4. **Make the layers:** `python3 tools/splash/make-layers.py <folder with A, B, C and proj.json>`. It writes `public/media/splash/*.webp` and `tools/splash/markup.html`.
5. **Put it in the page:** `node scripts/legacy/optimize.mjs` places the markup in `index.html`.

The paths at the top of the scripts point at the working folder they were written in. Adjust them before running.

## How it plays

- **Layers:** the base layer has every light off and no aurora. Two copies of the aurora layer drift and breathe on top, added with `plus-lighter`.
- **Lights:** each of the 30 lights has a small cropped image for the tile and one for its reflection, faded in one after another between 0.9 s and 3.5 s.
- **Final frame:** the fully lit frame settles over everything, and embers rise from the open top.
- **Motion:** everything animates `opacity` and `transform` only, so it keeps running on the compositor while the game scripts block the main thread.
- **Native splash:** `public/splash/splash.js` hides the native Android splash as soon as the base image has painted.
- **Hand-off to the game:** `102-glWelcomeV3Module.js` calls `window.glSplash.finish()` when the game is ready. Lights that are not on yet come on at four times the speed, and then the scene fades to the menu.

## App icon

The icon is the same lantern, from a little higher so the lit inside shows, over the aurora.

1. `python3 tools/splash/icon-render.py 1024 1024 128 lantern.png` renders the lantern on a transparent background.
2. `python3 tools/splash/icon-compose.py` adds the glow and the sky. It writes `icon-foreground.png`, `icon-background.png`, `icon.png` and `preview.png`, a preview in launcher sizes.
3. Copy the three icon files to `assets/`.
4. Run `npx @capacitor/assets generate --android --iconBackgroundColor '#0a0e1a' --splashBackgroundColor '#070b16'`.
