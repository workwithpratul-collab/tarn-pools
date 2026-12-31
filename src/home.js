import { EXTRAS, FINISHES, LAYERS, SHAPES, STONES, allowed, day, fromLink, money, parts, swimBy, total } from "./domain/pool.js";
import { check } from "./domain/leads.js";
import { EMPTY, FULL, makePool } from "./water/pool.js";
import { makeCut } from "./water/cut.js";
import { calm } from "./water/gl.js";
import { $, $$, el, get, put } from "./ui/dom.js";
import { menu } from "./ui/menu.js";

menu();
const linked = new URLSearchParams(location.search).has("shape");
const kept = get("tarn.pool");
const pool = fromLink(linked ? location.search : (kept ?? ""));
const tall = matchMedia("(max-aspect-ratio: 4/5)");
const kind = tall.matches ? "p" : "d";
const state = { ...pool, time: "day" };
const say = (/** @type {string} */ id, /** @type {string} */ t) => { const e = $(id); if (e) e.textContent = t; };

/* ---------- the numbers */
let shown = 0;
/** @param {HTMLElement} e @param {number} to */
function count(e, to) {
  const from = shown || to, t0 = performance.now();
  shown = to;
  const span = total(pool).high - total(pool).low;
  const step = () => {
    const k = calm() ? 1 : Math.min(1, (performance.now() - t0) / 500), v = from + (to - from) * k;
    e.textContent = `${money(Math.round(v / 1000) * 1000)} to ${money(Math.round(v / 1000) * 1000 + span)}`;
    if (k < 1 && to === shown) requestAnimationFrame(step);
  };
  step();
}
function tell(/** @type {string} */ changed = "") {
  const t = total(pool), list = $("#parts"), sum = $("#sum");
  if (list) {
    const top = Math.max(...parts(pool).map((p) => p.high));
    const old = new Map($$("li", list).map((li) => [li.dataset.id, li]));
    list.replaceChildren(
      ...parts(pool).map((p) => {
        const li = el("li", { "data-id": p.id }, el("span", {}, p.name), el("b", {}, `${money(p.low)} to ${money(p.high)}`));
        li.style.setProperty("--w", `${(p.high / top) * 100}%`);
        if (changed && (!old.has(p.id) || old.get(p.id)?.textContent !== li.textContent)) li.classList.add("new");
        return li;
      }),
    );
  }
  if (sum) count(sum, t.low);
  for (const b of $$("[data-shape]")) b.setAttribute("aria-pressed", String(b.dataset.shape === pool.shape));
  for (const b of $$("[data-finish]")) b.setAttribute("aria-pressed", String(b.dataset.finish === pool.finish));
  for (const b of $$("[data-stone]")) b.setAttribute("aria-pressed", String(b.dataset.stone === pool.stone));
  for (const i of /** @type {HTMLInputElement[]} */ ($$("[name=extra]"))) {
    const e = EXTRAS[/** @type {keyof typeof EXTRAS} */ (i.value)];
    i.disabled = Boolean(/** @type {{not?:string[]}} */ (e).not?.includes(pool.shape));
    i.checked = pool.extras.includes(/** @type {any} */ (i.value)) && !i.disabled;
  }
  const s = SHAPES[pool.shape];
  say("#say", `${s.size}, ${s.deep} deep. ${s.note}`);
  say("#xsay", pool.shape === "free" ? EXTRAS.cover.why : "");
  const extras = allowed(pool).map((e) => EXTRAS[e].name.toLowerCase());
  say("#mine", `${s.name}, ${FINISHES[pool.finish].name.toLowerCase()}, ${STONES[pool.stone].name.toLowerCase()}${extras.length ? `, ${extras.join(", ")}` : ""}. ${money(t.low)} to ${money(t.high)}. Say yes this week and you could swim by ${day(swimBy(pool, new Date()))}.`);
  put("tarn.pool", new URLSearchParams({ shape: pool.shape, stone: pool.stone, finish: pool.finish, extras: pool.extras.join(",") }).toString());
}

/* ---------- the two pictures that move */
const canvas = el("canvas", { "aria-hidden": "true" });
$("#hero")?.append(canvas);
const water = makePool(canvas, { base: "./yard/", kind, state });
const cutCanvas = el("canvas", { "aria-hidden": "true" });
$("#cut")?.append(cutCanvas);
const cut = makeCut(cutCanvas, { src: "./yard/cut-day.webp", finish: pool.finish });
if (!water || !cut) document.documentElement.classList.add("flat");

/** @param {"shape"|"finish"|"stone"} what @param {string} value */
function choose(what, value) {
  /** @type {any} */ (pool)[what] = value;
  if (what === "finish") cut?.paint(pool.finish);
  tell(what);
  return water?.set(what, value);
}
for (const what of /** @type {const} */ (["shape", "finish", "stone"]))
  for (const b of $$(`[data-${what}]`)) b.addEventListener("click", () => choose(what, b.dataset[what] ?? ""));
for (const i of /** @type {HTMLInputElement[]} */ ($$("[name=extra]")))
  i.addEventListener("change", () => {
    pool.extras = /** @type {any} */ (Object.keys(EXTRAS).filter((e) => (e === i.value ? i.checked : pool.extras.includes(/** @type {any} */ (e)))));
    tell("extras");
  });

/* ---------- filling */
const yard = $("#yard"), dock = $("#dock"), fillBox = $("#fill");
let filled = false;
/** @param {number} ms */
async function fill(ms) {
  if (filled) return;
  filled = true;
  yard?.classList.add("filling");
  const run = water?.fill(ms);
  await new Promise((r) => setTimeout(r, calm() ? 0 : ms * 0.72));
  if (fillBox) fillBox.hidden = true;
  if (dock) dock.hidden = false;
  yard?.classList.add("full");
  const hint = $("#hint");
  if (hint) hint.hidden = false;
  await run;
  water?.warm();
}
$("#tap")?.addEventListener("click", async () => {
  await fill(6200);
  /** @type {HTMLElement|null} */ ($(`[data-shape="${pool.shape}"]`))?.focus({ preventScroll: true });
});
canvas.addEventListener("pointerdown", (/** @type {PointerEvent} */ e) => {
  if (!filled) return void fill(6200);
  water?.touch(e.clientX, e.clientY);
});
let lastMove = 0;
canvas.addEventListener("pointermove", (/** @type {PointerEvent} */ e) => {
  if (!filled || e.pointerType !== "mouse" || e.timeStamp - lastMove < 170) return;
  lastMove = e.timeStamp;
  water?.touch(e.clientX, e.clientY, 0.35);
});

/* ---------- going down */
const under = /** @type {HTMLElement} */ ($("#under")), blocks = $$(".deep", under), floor = /** @type {HTMLElement} */ ($("#d8"));
const buttons = $$("[data-layer]"), box = $("#tell");
let layer = -1;
/** Where the camera looks for each part, in metres on the cut. */
function stops() {
  const w = innerWidth, h = innerHeight, a = w / h;
  if (a < 0.8) return [{ z: -0.2 + Math.min(0, 2.15 - (2.2 / a / 2 - 0.2)), w: 2.2 }, { z: -1.05, w: 1.95 }, { z: -1.75, w: 1.8 }, { z: -2.75 - (3.95 / a) * 0.25, w: 3.95 }];
  const wide = Math.min(5.55, 3.25 * a);
  return [{ z: 0.2, w: Math.min(5.4, 3.3 * a) }, { z: -1.4, w: Math.min(4.3, 2.5 * a) }, { z: -1.5, w: Math.min(3.9, 2.2 * a) }, { z: -4.55, w: wide }];
}
/** @param {number} i */
function light(i) {
  if (i === layer) return;
  layer = i;
  const l = LAYERS[i];
  if (box) {
    const [a, b, c] = /** @type {HTMLElement[]} */ ([...box.children]);
    a.textContent = l.name;
    b.textContent = l.spec;
    c.textContent = l.why;
    box.classList.remove("in");
    void box.offsetWidth;
    box.classList.add("in");
  }
  buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
}
const smooth = (/** @type {number} */ x) => x * x * (3 - 2 * x);
let raf = 0;
function look() {
  raf = 0;
  if (!cut) return;
  const S = stops(), H = innerHeight, mids = blocks.map((b, i) => { const r = b.getBoundingClientRect(); return i === 3 ? r.top : r.top + r.height / 2 - H / 2; });
  let k = 0;
  while (k < 3 && mids[k + 1] < 0) k++;
  const t = k === 3 ? 0 : Math.max(0, Math.min(1, -mids[k] / Math.max(1, mids[k + 1] - mids[k]))), a = S[k], b = S[Math.min(3, k + 1)], e = smooth(t), v = cut.view;
  const goal = { z: a.z + (b.z - a.z) * e, w: a.w * (b.w / a.w) ** e };
  v.z = goal.z;
  v.w = goal.w;
  v.words = k === 0 ? 1 - Math.max(0, Math.min(1, (t - 0.45) / 0.3)) : 0;
  const r = floor.getBoundingClientRect(), p = Math.max(0, Math.min(0.999, -r.top / Math.max(1, r.height - H)));
  const i = Math.floor(p * LAYERS.length);
  light(i);
  const here = r.top < H * 0.45;
  floor.classList.toggle("here", here);
  document.body.classList.toggle("bottom", here && r.bottom > H * 0.6);
  const L = LAYERS[i];
  v.bandOn += ((here ? 1 : 0) - v.bandOn) * (calm() ? 1 : 0.14);
  v.band[0] += (L.band[0] - v.band[0]) * (calm() || !here ? 1 : 0.16);
  v.band[1] += (L.band[1] - v.band[1]) * (calm() || !here ? 1 : 0.16);
  // labels stand beside their layer
  const ppm = innerWidth / v.w;
  buttons.forEach((b, n) => { b.style.top = `${H / 2 - (LAYERS[n].z - v.z) * ppm}px`; b.style.left = `${innerWidth / H < 0.8 ? innerWidth / 2 - 1.88 * ppm : Math.min(innerWidth / 2 + 1.98 * ppm, innerWidth - 200)}px`; });
  cut.wake();
  const u = under.getBoundingClientRect();
  if (u.top < H && u.bottom > 0 && (Math.abs(v.bandOn - (here ? 1 : 0)) > 0.01 || Math.abs(v.band[0] - L.band[0]) > 0.005)) raf = requestAnimationFrame(look);
}
buttons.forEach((b, i) =>
  b.addEventListener("click", () => {
    const r = floor.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + ((i + 0.5) / LAYERS.length) * (r.height - innerHeight), behavior: calm() ? "instant" : "smooth" });
  }),
);
cutCanvas.addEventListener("pointerdown", (/** @type {PointerEvent} */ e) => cut?.touch((e.clientX / innerWidth - 0.5) * cut.view.w));

/* ---------- the depth marks */
const gauge = $("#gauge"), marks = gauge ? $$("a", gauge) : [];
function depth() {
  const y = innerHeight * 0.5, ids = ["#yard", "#d3", "#d5", "#d8", "#night"];
  let at = 0;
  ids.forEach((s, i) => { const r = $(s)?.getBoundingClientRect(); if (r && r.top < y) at = i; });
  marks.forEach((m, i) => (i === at ? m.setAttribute("aria-current", "true") : m.removeAttribute("aria-current")));
  gauge?.style.setProperty("--at", String(at));
  document.body.classList.toggle("bill-up", at === 2);
  document.body.classList.toggle("wet", ($("#hl")?.getBoundingClientRect().top ?? 1e9) < innerHeight * 0.4 && at < 4);
}
/* One pool, two evenings: the same water is carried from the top of the page to the bottom. */
let place = "day";
function carry() {
  const n = $("#night")?.getBoundingClientRect(), want = n && n.top < innerHeight * 1.6 ? "dusk" : "day";
  if (!water || want === place) return;
  place = want;
  $(want === "dusk" ? "#evening" : "#hero")?.append(canvas);
  if (want === "dusk" && water.L.h < -1) water.L.h = FULL;
  if (want === "day" && !filled) water.L.h = EMPTY;
  water.set("time", want);
}
addEventListener("scroll", () => {
  if (!raf) raf = requestAnimationFrame(look);
  depth();
  carry();
}, { passive: true });

/* ---------- sending it */
const form = /** @type {HTMLFormElement|null} */ ($("#ask"));
form?.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form)), v = { name: String(f.name), phone: String(f.phone) }, bad = check(v);
  for (const [k, id] of [["name", "n"], ["phone", "p"]]) {
    const input = $(`#${id}`);
    say(`#e${id}`, bad[k] ?? "");
    if (bad[k]) {
      input?.setAttribute("aria-invalid", "true");
      input?.setAttribute("aria-describedby", `e${id}`);
    } else input?.removeAttribute("aria-invalid");
  }
  if (Object.keys(bad).length) return void $(bad.name ? "#n" : "#p")?.focus();
  const list = JSON.parse(get("tarn.leads") ?? "[]");
  list.push({ id: `l${Date.now()}`, ...v, town: "", yard: String(f.yard), pool: { shape: pool.shape, stone: pool.stone, finish: pool.finish, extras: allowed(pool) }, at: Date.now(), state: "new" });
  put("tarn.leads", JSON.stringify(list.slice(-40)));
  const sent = $("#sent");
  form.hidden = true;
  if (sent) {
    const p = $("p", sent), t = total(pool);
    if (p) p.textContent = `Thank you, ${v.name.trim()}. ${SHAPES[pool.shape].name} in ${FINISHES[pool.finish].name.toLowerCase()}, ${money(t.low)} to ${money(t.high)}. This is a concept, so it stays in this browser and nobody will call.`;
    sent.hidden = false;
    sent.focus({ preventScroll: true });
  }
});

/* ---------- start */
tell();
const still = () => {
  // No water can be drawn here: everything else works on top of the picture.
  document.documentElement.classList.add("flat");
  yard?.classList.add("live");
  if (linked) fill(200);
};
if (water)
  water
    .start()
    .then(() => {
      yard?.classList.add("live");
      if (linked) fill(2600);
    })
    .catch(still);
else still();
let words = "";
async function letters() {
  await document.fonts.load('900 100px "Overpass"');
  const p = innerWidth / innerHeight < 0.8;
  if (!cut || words === String(p)) return;
  words = String(p);
  cut.write(p ? ["What you", "pay for is", "under the", "water"] : ["What you pay for", "is under the water"], p ? 1.95 : 4.7, p ? 2 : 1);
}
new IntersectionObserver((e, o) => {
  if (!e.some((x) => x.isIntersecting)) return;
  o.disconnect();
  letters().then(() => cut?.start()).then(() => { under.classList.add("live"); look(); }).catch(() => document.documentElement.classList.add("flat"));
}, { rootMargin: "150% 0px" }).observe(under);
addEventListener("resize", () => { letters(); look(); depth(); });
depth();
light(0);
if (import.meta.env.DEV || location.search.includes("probe")) Object.assign(window, { tarn: { water, cut, fill } });
