import { LEVELS, allOn, daily, deliver, level } from "./switching.js";

const $ = (id) => document.getElementById(id);
const PAGE = "https://kursat6155.github.io/fewer-lines-more-power/";
const NS = "http://www.w3.org/2000/svg";
const svg = $("map");
const UNIT = 150;
const PAD = 62;
const today = new Date();
const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
let now;

const el = (name, attributes, parent) => {
  const e = document.createElementNS(NS, name);
  Object.entries(attributes).forEach(([k, v]) => e.setAttribute(k, v));
  parent?.append(e);
  return e;
};
const spot = (p) => [PAD + p.x * UNIT, PAD + p.y * UNIT];
const mw = (x) => Math.round(x);

function open(id) {
  document.querySelectorAll("#levels button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === String(id))));
  if (id !== "daily") { begin(id, level(id)); return; }
  $("say").textContent = "Preparing today's grid…";
  setTimeout(() => begin(id, daily(date)), 30); // tries every combination first
}

function begin(id, grid) {
  now = { id, grid, mask: allOn(grid), top: grid.start, moves: 0, solved: false };
  $("next").hidden = true;
  $("copy").hidden = true;
  $("share").hidden = true;
  $("show").hidden = true;
  $("goal").textContent = id === 0
    ? "Tap a line to switch it off. Can you deliver more than 60 MW?"
    : id === 1 ? "Always taking the best next step leads to a dead end here. A step that looks worse can be the right one."
      : id === "daily" ? `The same grid for everyone on ${date}.` : "Tap lines to switch them off and on. Deliver as much as possible.";
  draw();
}

function draw(focus = -1) {
  const { grid, mask } = now;
  const { power, full, flow } = deliver(grid, mask);
  now.power = power;
  if (power > now.top) now.top = power;
  const won = power > grid.best - 1e-6;
  if (won && !now.solved) { now.solved = true; now.solvedIn = now.moves; }

  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${Math.max(...grid.nodes.map((p) => spot(p)[0])) + PAD} ${Math.max(...grid.nodes.map((p) => spot(p)[1])) + PAD}`);
  grid.lines.forEach((l, i) => {
    const [x1, y1] = spot(grid.nodes[l.a]);
    const [x2, y2] = spot(grid.nodes[l.b]);
    const on = Boolean((mask >> i) & 1);
    const g = el("g", {
      class: `line${on ? "" : " off"}${i === full ? " full" : ""}`, tabindex: 0, role: "button", "aria-pressed": on,
      "aria-label": `Line ${i + 1}, ${on ? `on, carries ${mw(Math.abs(flow[i]))} of ${l.cap} megawatts` : "off"}${i === full ? ", at its limit" : ""}`,
    }, svg);
    el("line", { x1, y1, x2, y2, class: "touch" }, g);
    el("line", { x1, y1, x2, y2, class: "wire", "stroke-width": 3 + l.cap / 11 }, g);
    if (on && Math.abs(flow[i]) > 0.5) {
      const [a, b, c, d] = flow[i] > 0 ? [x1, y1, x2, y2] : [x2, y2, x1, y1];
      el("line", { x1: a, y1: b, x2: c, y2: d, class: "stream", style: `animation-duration:${(1.6 / (0.35 + Math.abs(flow[i]) / l.cap)).toFixed(2)}s` }, g);
    }
    const tag = el("g", { transform: `translate(${(x1 + x2) / 2} ${(y1 + y2) / 2})`, class: "tag" }, g);
    el("rect", { x: -29, y: -11, width: 58, height: 22, rx: 4 }, tag);
    el("text", { dy: "0.35em" }, tag).textContent = on ? `${mw(Math.abs(flow[i]))}/${l.cap}` : "off";
    const flip = () => { now.mask ^= 1 << i; now.moves += 1; draw(i); };
    g.onclick = flip;
    g.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
  });
  grid.nodes.forEach((p) => {
    const [x, y] = spot(p);
    const g = el("g", { transform: `translate(${x} ${y})`, class: "node" }, svg);
    if (p.power > 0) {
      el("circle", { r: 23, class: "plant" }, g);
      el("path", { d: "M3 -14L-9 3h8l-3 11L9 -3H1z", class: "bolt" }, g);
    } else if (p.power < 0) {
      el("path", { d: "M-24 21V-4h13v-17h15v10h20v32z", class: "city" }, g);
      el("text", { y: 13, class: "takes" }, g).textContent = mw(-p.power * power);
    } else el("circle", { r: 8, class: "hub" }, g);
  });
  if (focus >= 0) svg.querySelectorAll(".line")[focus].focus({ preventScroll: true });

  const scale = 100 / (1.06 * grid.best);
  $("power").textContent = `${mw(power)} MW`;
  $("moves").textContent = `${now.moves} ${now.moves === 1 ? "switch" : "switches"}`;
  $("fill").style.width = `${power * scale}%`;
  $("startmark").style.left = `${grid.start * scale}%`;
  $("bestmark").style.left = `${grid.best * scale}%`;
  $("legend").textContent = `All lines on: ${mw(grid.start)} MW. Best possible: ${mw(grid.best)} MW.`;
  $("copy").hidden = !now.solved || now.shown;
  $("next").hidden = !now.solved || now.id === "daily";
  $("next").textContent = now.id === LEVELS.length - 1 ? "Play today's grid" : "Next grid";
  $("show").hidden = now.solved || now.moves < 12;
  $("say").textContent = power === 0
    ? "A city is cut off. Switch a line back on."
    : won
      ? `${mw(power)} MW, ${mw(100 * (power / grid.start - 1))}% more than with all lines on. No combination does better: all ${2 ** grid.lines.length} were tried.`
      : `The red line is at its limit, so nothing more can be sent. ${power > grid.start + 0.5 ? "Already better than with all lines on." : ""}`;
}

$("all").onclick = () => { now.mask = allOn(now.grid); now.moves += 1; draw(); };
$("next").onclick = () => open(now.id === LEVELS.length - 1 ? "daily" : now.id + 1);
$("show").onclick = () => {
  now.mask = now.grid.answer;
  now.solved = true;
  now.shown = true;
  draw();
};
$("copy").onclick = async () => {
  const { grid, id } = now;
  const text = `I switched off power lines and delivered ${mw(100 * (grid.best / grid.start - 1))}% MORE power (${mw(grid.start)} → ${mw(grid.best)} MW), the proven maximum on ${id === "daily" ? `the grid of ${date}` : `grid ${id + 1}`}. Can you?\n${PAGE}`;
  try {
    await navigator.clipboard.writeText(text);
    $("copy").textContent = "Copied";
    setTimeout(() => { $("copy").textContent = "Copy my result"; }, 1500);
  } catch {
    $("share").hidden = false;
    $("share").value = text;
    $("share").select();
  }
};

[...LEVELS.keys(), "daily"].forEach((id) => {
  const b = document.createElement("button");
  b.dataset.id = id;
  b.textContent = id === "daily" ? "Today" : id + 1;
  b.setAttribute("aria-label", id === "daily" ? "Today's grid" : `Grid ${id + 1}`);
  b.onclick = () => open(id);
  $("levels").append(b);
});
open(0);
