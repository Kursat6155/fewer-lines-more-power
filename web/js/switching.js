// How much power reaches the cities when some lines are switched off?
// grid = { nodes: [{x, y, power}], lines: [{a, b, s, cap}] }. "power" is the share that a node
// sends (plant, total 1) or takes (cities, total -1). s is the line's susceptance, cap its limit.
// A set of lines is a bit mask: bit i is 1 if line i is on.

export const allOn = (grid) => 2 ** grid.lines.length - 1;

// Flows for 1 MW sent, or null if a city is cut off from the plant.
export function flows(grid, mask) {
  const n = grid.nodes.length;
  const M = Array.from({ length: n }, () => new Float64Array(n + 1));
  grid.nodes.forEach((p, i) => { M[i][n] = p.power; });
  grid.lines.forEach((l, i) => {
    if (!((mask >> i) & 1)) return;
    M[l.a][l.a] += l.s; M[l.b][l.b] += l.s;
    M[l.a][l.b] -= l.s; M[l.b][l.a] -= l.s;
  });
  const pivot = new Array(n).fill(false);
  for (let c = 0; c < n; c += 1) {
    if (M[c][c] < 1e-9) { // last node of an island: its angle is free
      if (Math.abs(M[c][n]) > 1e-9) return null;
      continue;
    }
    pivot[c] = true;
    for (let r = 0; r < n; r += 1) {
      if (r === c || M[r][c] === 0) continue;
      const f = M[r][c] / M[c][c];
      for (let j = c; j <= n; j += 1) M[r][j] -= f * M[c][j];
    }
  }
  const angle = M.map((row, i) => (pivot[i] ? row[n] / row[i] : 0));
  return grid.lines.map((l, i) => ((mask >> i) & 1 ? l.s * (angle[l.a] - angle[l.b]) : 0));
}

// Raise the power until the first line reaches its limit.
export function deliver(grid, mask) {
  const share = flows(grid, mask);
  if (!share) return { power: 0, full: -1, flow: grid.lines.map(() => 0) };
  let power = Infinity;
  let full = -1;
  share.forEach((f, i) => {
    const p = Math.abs(f) > 1e-9 ? grid.lines[i].cap / Math.abs(f) : Infinity;
    if (p < power - 1e-9) { power = p; full = i; }
  });
  return { power, full, flow: share.map((f) => f * power) };
}

// Tries every combination, so the result is the true maximum. Up to 2^13 cases here.
export function best(grid) {
  let top = { power: 0, mask: 0 };
  const bits = (m) => { let k = 0; for (let x = m; x; x &= x - 1) k += 1; return k; };
  for (let mask = allOn(grid); mask > 0; mask -= 1) {
    const { power } = deliver(grid, mask);
    if (power > top.power + 1e-9 || (power > top.power - 1e-9 && bits(mask) > bits(top.mask))) top = { power, mask };
  }
  return top;
}

// Flip one line at a time as long as that helps.
export function climb(grid) {
  let mask = allOn(grid);
  let { power } = deliver(grid, mask);
  for (;;) {
    const next = grid.lines.map((_, i) => mask ^ (1 << i)).map((m) => [deliver(grid, m).power, m]).sort((p, q) => q[0] - p[0])[0];
    if (next[0] <= power + 1e-9) return { power, mask };
    [power, mask] = next;
  }
}

// What the lines could carry if one could steer the flow freely (maximum flow). With the
// cities' fixed shares, tried by bisection. No switching can beat it.
export function steered(grid) {
  const n = grid.nodes.length;
  const fits = (total) => {
    const C = Array.from({ length: n + 2 }, () => new Float64Array(n + 2));
    grid.lines.forEach((l) => { C[l.a][l.b] += l.cap; C[l.b][l.a] += l.cap; });
    grid.nodes.forEach((p, i) => { if (p.power > 0) C[n][i] = p.power * total; if (p.power < 0) C[i][n + 1] = -p.power * total; });
    let sent = 0;
    for (;;) {
      const from = new Array(n + 2).fill(-1);
      from[n] = n;
      const queue = [n];
      while (queue.length && from[n + 1] < 0) {
        const u = queue.shift();
        for (let v = 0; v < n + 2; v += 1) if (from[v] < 0 && C[u][v] > 1e-9) { from[v] = u; queue.push(v); }
      }
      if (from[n + 1] < 0) return sent >= total - 1e-6;
      let push = Infinity;
      for (let v = n + 1; v !== n; v = from[v]) push = Math.min(push, C[from[v]][v]);
      for (let v = n + 1; v !== n; v = from[v]) { C[from[v]][v] -= push; C[v][from[v]] += push; }
      sent += push;
    }
  };
  let [low, high] = [0, grid.lines.reduce((s, l) => s + l.cap, 0)];
  for (let k = 0; k < 40; k += 1) { const mid = (low + high) / 2; if (fits(mid)) low = mid; else high = mid; }
  return low;
}

// ---------- levels ----------
export function generator(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function draft(random, cols, rows, cities) {
  const int = (a, b) => a + Math.floor(random() * (b - a + 1));
  const nodes = [];
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) nodes.push({ x: c + 0.3 * (random() - 0.5), y: r + 0.3 * (random() - 0.5), power: 0 });
  const at = (c, r) => r * cols + c;
  const lines = [];
  const add = (a, b) => lines.push({ a, b, s: int(1, 4), cap: 10 * int(2, 12) });
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (c + 1 < cols && random() < 0.86) add(at(c, r), at(c + 1, r));
      if (r + 1 < rows && random() < 0.86) add(at(c, r), at(c, r + 1));
      if (c + 1 < cols && r + 1 < rows && random() < 0.4) {
        if (random() < 0.5) add(at(c, r), at(c + 1, r + 1)); else add(at(c + 1, r), at(c, r + 1));
      }
    }
  }
  nodes[at(0, int(0, rows - 1))].power = 1;
  // Not sort(() => random() - 0.5): engines sort differently, and the daily grid would differ.
  const right = Array.from({ length: rows }, (_, r) => at(cols - 1, r));
  for (let k = 0; k < cities; k += 1) nodes[right.splice(int(0, right.length - 1), 1)[0]].power = -1 / cities;
  return { nodes, lines };
}

// A fair puzzle: switching off helps clearly, needs several lines, and (if "trap") cannot be
// solved by always taking the best next step.
export function puzzle(seed, cols, rows, cities, trap) {
  const random = generator(seed);
  for (;;) {
    const grid = draft(random, cols, rows, cities);
    const degree = grid.nodes.map((_, i) => grid.lines.filter((l) => l.a === i || l.b === i).length);
    if (Math.min(...degree) < 2 || grid.lines.length > 13) continue;
    const start = deliver(grid, allOn(grid)).power;
    const easy = climb(grid).power;
    if (!start || (!trap && easy < 1.3 * start) || easy > 3 * start) continue;
    const top = best(grid);
    if (top.power < 1.3 * start || top.power > 3 * start) continue;
    const off = grid.lines.filter((_, i) => !((top.mask >> i) & 1)).length;
    if (off < 2 || (trap && easy > top.power - 1)) continue;
    return { ...grid, start, best: top.power, answer: top.mask };
  }
}

const TRIANGLE = {
  nodes: [{ x: 0, y: 1, power: 1 }, { x: 1, y: 0, power: 0 }, { x: 2, y: 1, power: -1 }],
  lines: [{ a: 0, b: 1, s: 1, cap: 100 }, { a: 1, b: 2, s: 1, cap: 100 }, { a: 0, b: 2, s: 1, cap: 40 }],
};
export const LEVELS = [null, [110, 3, 2, 1, true], [124, 3, 2, 2, true], [104, 4, 2, 1, true], [109, 3, 3, 2, true]];
export function level(k) {
  if (LEVELS[k]) return puzzle(...LEVELS[k]);
  const top = best(TRIANGLE);
  return { ...TRIANGLE, start: deliver(TRIANGLE, 7).power, best: top.power, answer: top.mask };
}
export const daily = (date) => puzzle(Number(date.replaceAll("-", "")), 3, 3, 2, true);
