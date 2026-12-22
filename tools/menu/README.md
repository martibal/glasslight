# Chapter window renders

`window3d.py` renders a family's chapter window in the splash world (Blender, `pip install bpy`, plus the sky and mountain layers in `/home/claude/lantern4/` used by `tools/splash`).

The layers the game ships for Klassisk (7 chapters, `public/media/window/klassisk/`), 810×1755, 32 samples:

```sh
for k in 0 1 2 3 4 5 6 7; do N=7 MODE=state LIT=$k python3 tools/menu/window3d.py 810 1755 32 s$k.png; done
N=7 MODE=alllit PG=0.5 python3 tools/menu/window3d.py 810 1755 32 lit.png
N=7 MODE=rim LIT=0 PG=0.4 python3 tools/menu/window3d.py 810 1755 32 rim.png
N=7 MODE=num LIT=0 python3 tools/menu/window3d.py 810 1755 32 num.png
PROJ=panes.json N=7 MODE=state LIT=0 python3 tools/menu/window3d.py 810 1755 1 x.png   # pane outlines
```

Encode as WebP (quality 86, numerals 90 with alpha). The pane outlines go to `src/menu/klassiskWindow.json` in pixels. Each layer takes about 2.5 minutes on two cores.

`window.py` and `pane-test.py` are the earlier flat material tests.

Other families: `sh tools/menu/window-family.sh <name> <chapters>` renders every layer into `public/media/window/<name>/` and writes the pane outlines to `src/menu/window-<name>.json` (about 3 minutes per layer). Add the window to `WINDOWS` in `src/menu/chapterWindow.ts`. Counts other than 7 and 14 get even rows of 2–4 panes with the arch as one or two panes on top.
