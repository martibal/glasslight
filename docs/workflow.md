# Workflow

## Branches

- `main`: the current game. Protected by CI.
- `archive/lanterns-0.5.0`: the earlier code base, kept for reference.
- Work happens on short branches with a pull request into `main`.

## Changes made in the repository

Edit the files, run `npm run verify`, open a pull request. CI attaches `Glasslight.html` to the run, so a phone test needs no local build.

## Changes that arrive as a single HTML file

Review rounds have exchanged complete single-file builds (CP48, CP49, …). To take one in:

```sh
npm run import -- path/to/Glasslight_CPxx.html
node scripts/legacy/fixtures.mjs   # if rewards or budgets changed
npm run verify
git diff --stat
```

The import regenerates `index.html`, `public/legacy/`, `public/media/` and `src/economy/config.json` from the file. The diff then shows exactly which scripts changed. Prefer sending changes against the repository instead, so they stay small and reviewable.

## A file to send for review

`npm run single` writes `dist/Glasslight.html`, one offline file with everything inlined. It is the same game as the repository build and opens straight from a phone's file manager.
