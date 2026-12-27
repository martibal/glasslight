import { expect, test } from "@playwright/test";

// T4.4: the game and the board checker (tools/validate/boards.py, which reads HINT_MODELS32)
// must agree on which cells one light rules out. For one board of every family, light a cell,
// then ask the game (invalidReason, the rule behind every tap) about every other cell on every
// face, and compare with the model: blocked by touching (conflicts) or, with one light per
// group, by sharing a row, column, region or ring. Edge, seam and corner cells are always tried.

test("the game and the checker rule out the same cells", async ({ page }) => {
  test.setTimeout(600_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("./");
  await page.waitForFunction(
    () =>
      (window as any).GLBuild &&
      typeof (window as any).chapters35 === "function",
    null,
    { timeout: 90_000 }
  );
  const result = await page.evaluate(() => {
    const g = (code: string, ...a: unknown[]) => new Function("a", code)(a);
    const D = g("return GL27_DATA") as {
      boards: { id: string; family: number; lights: number; k?: number }[];
    };
    const out: {
      family: string;
      key: string;
      tried: number;
      mismatches: string[];
    }[] = [];
    const kinds = [
      ...new Set(D.boards.map((x) => x.family + ":" + (x.k || 1))),
    ].sort();
    for (const kind of kinds) {
      const b = D.boards.find((x) => x.family + ":" + (x.k || 1) === kind)!;
      const fam = kind;
      const m = g("return model32(a[0])", b.id) as {
        size: number;
        cols: number;
        faces: number;
        groups: { mask: bigint }[];
        conflicts: Record<string, bigint>;
      };
      const k = b.k || 1;
      const n = m.size * m.faces;
      // cells to light: every edge cell of the first face, its centre, and a cell on each other face
      const rows = m.size / m.cols;
      const tryIds = new Set<number>();
      for (let i = 0; i < m.size; i++) {
        const r = Math.floor(i / m.cols),
          c = i % m.cols;
        if (r === 0 || c === 0 || r === rows - 1 || c === m.cols - 1)
          tryIds.add(i);
      }
      tryIds.add(Math.floor(rows / 2) * m.cols + Math.floor(m.cols / 2));
      for (let f = 1; f < m.faces; f++)
        tryIds.add(f * m.size), tryIds.add(f * m.size + m.size - 1);
      const mismatches: string[] = [];
      let tried = 0;
      for (const a of tryIds) {
        if (!g("return switchBoard(a[0])", b.id)) {
          mismatches.push("board did not open");
          break;
        }
        // a board can open with a saved attempt; start every try from an empty board
        for (let f = m.faces - 1; f >= 0; f--) {
          if (m.faces > 1) g("focusFace(a[0])", f);
          g("restore({ids:[],marks:[]})");
        }
        const fa = Math.floor(a / m.size);
        if (m.faces > 1) g("focusFace(a[0])", fa);
        const lit = g(
          "const c=cells[a[0]];if(!c||c.missing)return false;if(!choose(c,true))return false;return commit(c)",
          a % m.size
        ) as boolean;
        if (!lit) continue; // a hole in a shaped board
        tried++;
        const bit = (i: number) => 1n << BigInt(i);
        for (let f = 0; f < m.faces; f++) {
          if (m.faces > 1) g("focusFace(a[0])", f);
          const reasons = g(
            "return cells.map(c=>c.missing?null:invalidReason(c))"
          ) as (string | null)[];
          for (let i = 0; i < m.size; i++) {
            const id = f * m.size + i;
            if (id === a || reasons[i] === "No glass at this position.")
              continue;
            const touch = !!(
              m.conflicts[a] !== undefined && m.conflicts[a] & bit(id)
            );
            const share = m.groups.some(
              (gr) => gr.mask & bit(a) && gr.mask & bit(id)
            );
            const model = touch || (k === 1 && share);
            const game = reasons[i] !== null;
            if (model !== game)
              mismatches.push(
                `light ${a}, cell ${id}: game ${
                  game ? reasons[i] : "allows"
                }, checker ${model ? "blocks" : "allows"}`
              );
          }
        }
      }
      out.push({
        family: fam,
        key: b.id,
        tried,
        mismatches: mismatches.slice(0, 8),
      });
    }
    return { out, kinds };
  });
  const { out: report, kinds } = result;
  for (const r of report) {
    expect(r.tried, r.key).toBeGreaterThan(0);
    expect(r.mismatches, "family " + r.family + " " + r.key).toEqual([]);
  }
  // every family and light count in the bank today (13 kinds); a new kind must show up here too
  expect(report.map((r) => r.family)).toEqual(kinds);
  expect(errors).toEqual([]);
});
