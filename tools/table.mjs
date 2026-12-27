// Prints the table of docs/PROOF.md.   node tools/table.mjs
import { LEVELS, climb, level, steered } from "../web/js/switching.js";

LEVELS.forEach((_, k) => {
  const g = level(k);
  console.log(`| ${k + 1} | ${g.lines.length} | ${[g.start, climb(g).power, g.best, steered(g)].map((x) => x.toFixed(1)).join(" | ")} |`);
});
