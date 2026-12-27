import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  LEVELS, allOn, best, climb, daily, deliver, flows, generator, level, steered,
} from "../web/js/switching.js";

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const grids = [...LEVELS.keys()].map(level);
const lossOf = (g, f) => f.reduce((s, x, i) => s + (x * x) / g.lines[i].s, 0);

test("the triangle by hand: 60 MW with all lines, 100 MW without the direct one", () => {
  const g = grids[0];
  flows(g, 7).forEach((f, i) => near(f, [1 / 3, 1 / 3, 2 / 3][i], 1e-12));
  near(g.start, 60, 1e-9);
  near(g.best, 100, 1e-9);
  assert.equal(g.answer, 3);
});

test("flows obey both circuit laws in 2000 random switchings", () => {
  const random = generator(1);
  let connected = 0;
  for (let k = 0; k < 2000; k += 1) {
    const g = grids[1 + (k % 4)];
    const mask = Math.floor(random() * (allOn(g) + 1)) | Math.floor(random() * (allOn(g) + 1));
    const f = flows(g, mask);
    // Walk through the grid from the plant and read off the angles.
    const angle = new Map([[g.nodes.findIndex((p) => p.power > 0), 0]]);
    for (let grew = true; grew;) {
      grew = false;
      g.lines.forEach((l, i) => {
        if (!((mask >> i) & 1) || angle.has(l.a) === angle.has(l.b)) return;
        if (angle.has(l.a)) angle.set(l.b, angle.get(l.a) - (f?.[i] ?? 0) / l.s); else angle.set(l.a, angle.get(l.b) + (f?.[i] ?? 0) / l.s);
        grew = true;
      });
    }
    assert.equal(f !== null, g.nodes.every((p, i) => p.power === 0 || angle.has(i)));
    if (!f) continue;
    connected += 1;
    g.nodes.forEach((p, n) => near(g.lines.reduce((s, l, i) => s + (l.a === n ? f[i] : 0) - (l.b === n ? f[i] : 0), 0), p.power, 1e-9));
    g.lines.forEach((l, i) => {
      if (!((mask >> i) & 1)) assert.equal(f[i], 0);
      else if (angle.has(l.a)) near(f[i], l.s * (angle.get(l.a) - angle.get(l.b)), 1e-9);
      else near(f[i], 0, 1e-12);
    });
  }
  assert.ok(connected > 800);
});

test("at the delivered power exactly one limit is reached and none is broken", () => {
  grids.forEach((g) => {
    [allOn(g), g.answer].forEach((mask) => {
      const { power, full, flow } = deliver(g, mask);
      flow.forEach((f, i) => assert.ok(Math.abs(f) <= g.lines[i].cap + 1e-7));
      near(Math.abs(flow[full]), g.lines[full].cap, 1e-7);
      assert.ok(power > 0);
    });
  });
});

test("the best combination lies between greedy climbing and free steering", () => {
  grids.forEach((g, k) => {
    assert.equal(best(g).power, g.best);
    assert.ok(g.best <= steered(g) + 1e-5);
    assert.ok(g.best >= climb(g).power - 1e-9);
    if (k > 0) assert.ok(climb(g).power < g.best - 1, `grid ${k + 1} has a dead end`);
  });
});

test("one more line always lowers the losses, although it can lower the delivery", () => {
  const random = generator(2);
  let worse = 0;
  for (let k = 0; k < 6000; k += 1) {
    const g = grids[1 + (k % 4)];
    const mask = Math.floor(random() * (allOn(g) + 1)) | Math.floor(random() * (allOn(g) + 1));
    const more = mask | (1 << Math.floor(random() * g.lines.length));
    const f = flows(g, mask);
    if (!f || more === mask) continue;
    assert.ok(lossOf(g, flows(g, more)) <= lossOf(g, f) + 1e-9);
    if (deliver(g, more).power < deliver(g, mask).power - 1e-6) worse += 1;
  }
  assert.ok(worse > 50);
});

// The daily grid must not depend on the JavaScript engine. If this fails on one machine only,
// something in the generator (such as a random sort) is not portable.
test("grids are identical on every machine", () => {
  const all = [1, 2, 3, 4].map(level).concat(["2027-01-01", "2027-06-30"].map(daily)).map((g) => [g.nodes, g.lines]);
  assert.equal(createHash("sha256").update(JSON.stringify(all)).digest("hex").slice(0, 16), "120435d4406b6b93");
});

test("three weeks of daily grids are fair puzzles", () => {
  assert.deepEqual(daily("2027-01-01"), daily("2027-01-01"));
  for (let d = 1; d <= 21; d += 1) {
    const g = daily(`2027-01-${String(d).padStart(2, "0")}`);
    assert.ok(g.best >= 1.3 * g.start && climb(g).power <= g.best - 1 && g.lines.length <= 13);
  }
});

test("the table in the proof is current", () => {
  const text = readFileSync("docs/PROOF.md", "utf8");
  grids.forEach((g, k) => {
    const row = `| ${k + 1} | ${g.lines.length} | ${[g.start, climb(g).power, g.best, steered(g)].map((x) => x.toFixed(1)).join(" | ")} |`;
    assert.ok(text.includes(row), row);
  });
});
