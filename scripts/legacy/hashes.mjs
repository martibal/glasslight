// SHA-256 of every generated legacy file (public/legacy, except economy.js which npm run economy
// writes at build time). Used by optimize.mjs to record them and by check.mjs to compare.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

export function hashLegacy(root) {
  const base = join(root, "public/legacy");
  const out = {};
  const walk = (d) => {
    for (const f of readdirSync(d).sort()) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else {
        const rel = relative(base, p).split("\\").join("/");
        if (rel === "js/economy.js") continue;
        out[rel] = createHash("sha256").update(readFileSync(p)).digest("hex");
      }
    }
  };
  walk(base);
  return out;
}
