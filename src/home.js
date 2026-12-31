import { EXTRAS, FINISHES, LAYERS, SHAPES, STONES, STOPS, TERMS, allowed, day, fromLink, money, monthly, parts, swimBy, toLink, total } from "./domain/pool.js";
import { check } from "./domain/leads.js";
import { cameraFrom } from "./domain/photo.js";
import { calm } from "./scene/gl.js";
import { FULL, makeStage } from "./scene/stage.js";
import { $, $$, el, get, put } from "./ui/dom.js";
import { menu } from "./ui/menu.js";

menu();
const linked = new URLSearchParams(location.search).has("shape");
const pool = fromLink(linked ? location.search : (get("tarn.pool") ?? ""));
const kind = matchMedia("(max-aspect-ratio: 4/5)").matches ? "p" : "d";
const root = document.documentElement, scene = /** @type {HTMLElement} */ ($("#scene")), glass = $("#glass");
const say = (/** @type {string} */ id, /** @type {string} */ t) => { const e = $(id); if (e) e.textContent = t; };
const show = (/** @type {string} */ id, /** @type {boolean} */ on) => { const e = $(id); if (e) e.hidden = !on; };
/** @type {typeof pool|null} */ let before = null;

/* ---------- the words and the numbers */
let shown = 0, turning = 0;
/** @param {number} to @param {number} span */
function count(to, span) {
  const from = shown || to, t0 = performance.now(), me = ++turning, out = $("#pcost");
  shown = to;
  const step = () => {
    if (me !== turning || !out) return;
    const k = calm() ? 1 : Math.min(1, (performance.now() - t0) / 650), v = Math.round((from + (to - from) * k) / 1000) * 1000;
    const short = innerWidth < 700, say_ = (/** @type {number} */ n) => (short ? `$${n / 1000}k` : money(n));
    out.textContent = `${say_(v)} to ${say_(v + span)}`;
    if (k < 1) requestAnimationFrame(step);
  };
  step();
}
function tell(changed = "") {
  const t = total(pool), list = $("#parts"), s = SHAPES[pool.shape], keep = toLink(pool);
  if (list) {
    const old = new Map($$("li", list).map((li) => [li.dataset.id, li.textContent]));
    list.replaceChildren(...parts(pool).map((p) => {
      const li = el("li", { "data-id": p.id }, el("span", {}, p.name), el("b", {}, `${money(p.low)} to ${money(p.high)}`));
      if (changed && old.get(p.id) !== li.textContent) li.classList.add("new");
      return li;
    }));
  }
  count(t.low, t.high - t.low);
  say("#sum", `${money(t.low)} to ${money(t.high)}`);
  say("#pname", s.name);
  say("#month", `About ${money(monthly(t))} a month on sample terms: ${TERMS.down * 100}% down, ${TERMS.years} years at ${TERMS.rate * 100}%.`);
  if (changed) {
    const p = $("#price");
    p?.classList.remove("up");
    void p?.offsetWidth;
    p?.classList.add("up");
  }
  for (const what of /** @type {const} */ (["shape", "finish", "stone"])) for (const b of $$(`[data-${what}]`)) b.setAttribute("aria-pressed", String(b.dataset[what] === pool[what]));
  for (const i of /** @type {HTMLInputElement[]} */ ($$("[name=extra]"))) {
    const e = EXTRAS[/** @type {keyof typeof EXTRAS} */ (i.value)];
    i.disabled = Boolean(/** @type {{not?:string[]}} */ (e).not?.includes(pool.shape));
    i.checked = pool.extras.includes(/** @type {any} */ (i.value)) && !i.disabled;
  }
  $("#say")?.replaceChildren(`${s.size}, ${s.deep} deep. `, el("span", { class: "long" }, s.note));
  say("#xsay", pool.shape === "free" ? EXTRAS.cover.why : "");
  const more = allowed(pool).map((e) => EXTRAS[e].name.toLowerCase());
  $("#mine")?.replaceChildren(el("span", { class: "long" }, `${s.name} in ${FINISHES[pool.finish].name.toLowerCase()} with ${STONES[pool.stone].name.toLowerCase()}${more.length ? `, ${more.join(", ")}` : ""}. `), `Say yes this week and you could swim by ${day(swimBy(pool, new Date()))}.`);
  say("#ringwhat", "this pool");
  say("#callwhat", "this pool");
  say("#autotext", `Sorry we missed you, we are on a dig. We have your pool here: ${s.name}, ${money(t.low)} to ${money(t.high)}. We will call you back today.`);
  put("tarn.pool", keep);
}

/* ---------- the yard */
const canvas = el("canvas", { "aria-hidden": "true" });
glass?.append(canvas);
const hash = location.hash.slice(1), first = STOPS.some((s) => s.id === hash) && hash !== "yard" ? hash : "arrive";
const stage = makeStage(canvas, { base: "./yard/", kind, pool, stop: first });
let at = first, ready = false, full = false, walking = false;
/** @type {string|null} */ let photo = null;
const flat = () => { root.classList.add("flat"); paint(); };
/** Without a graphics chip every place is a finished picture. */
function paint() {
  const im = /** @type {HTMLImageElement|null} */ ($("#still")), s = at === "yard" ? "yours" : at;
  if (!im || !root.classList.contains("flat")) return;
  $("source", im.parentElement ?? document)?.setAttribute("srcset", `./still/${s}-p.webp`);
  im.src = `./still/${s}-d.webp`;
}
async function fill(ms = 3200) {
  if (full) return;
  full = true;
  show("#tap", false);
  show("#begin", true);
  if (document.activeElement === document.body || document.activeElement === $("#tap")) $("#begin")?.focus({ preventScroll: true });
  stage?.extras(allowed(pool), "all");
  await stage?.fill(ms);
}
/** @param {string} to @param {boolean} [quiet] */
async function go(to, quiet = false) {
  if (to === at || walking) return;
  walking = true;
  const was = at;
  at = to;
  document.body.dataset.stop = to;
  document.body.classList.add("walking");
  full = true;
  show("#tap", false);
  show("#begin", true);
  for (const p of $$("[data-panel]")) p.hidden = p.dataset.panel !== to;
  for (const b of $$("#stops [data-go]")) b.dataset.go === to ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current");
  const i = STOPS.findIndex((s) => s.id === to);
  root.style.setProperty("--walk", String(i));
  /** @type {HTMLButtonElement} */ ($("#prev")).disabled = i === 0;
  /** @type {HTMLButtonElement} */ ($("#next")).disabled = i === STOPS.length - 1;
  show("#bill", false);
  $("#price")?.setAttribute("aria-expanded", "false");
  if (was === "water") closeFloor();
  if (!quiet) history.replaceState(null, "", `${location.pathname}${location.search}#${to}`);
  paint();
  soft("");
  yardView(to === "yard");
  if (stage && ready) {
    stage.extras(allowed(pool), was === "arrive" ? "all" : "");
    await Promise.race([stage.go(to === "yard" ? "yours" : to).catch(() => undefined), new Promise((r) => setTimeout(r, 6000))]);
  }
  walking = false;
  document.body.classList.remove("walking");
  if (to === "stone") soft("Tap the water");
  if (to === "water" && !swiped) soft(matchMedia("(pointer: coarse)").matches ? "Swipe to walk on" : "Scroll once or press an arrow key to walk on");
}
let fading = 0;
/** A hint that leaves by itself. @param {string} t */
function soft(t) {
  const e = $("#soft");
  if (!e) return;
  clearTimeout(fading);
  e.hidden = !t;
  e.textContent = t;
  if (t) fading = window.setTimeout(() => (e.hidden = true), 4200);
}
for (const b of $$("[data-go]")) b.addEventListener("click", () => go(b.dataset.go ?? "arrive"));
const walk = (/** @type {number} */ d) => { const s = STOPS[STOPS.findIndex((x) => x.id === at) + d]; if (s) go(s.id); };
$("#prev")?.addEventListener("click", () => walk(-1));
$("#next")?.addEventListener("click", () => walk(1));
$("#tap")?.addEventListener("click", () => fill());

/* one swipe, one turn of the wheel or one arrow key is one walk: the camera never follows the finger */
let push = 0, rest = 0, swiped = false;
$("#main")?.addEventListener("wheel", (/** @type {WheelEvent} */ e) => {
  const over = e.target instanceof Element ? e.target.closest(".panels, .bill") : null;
  if ((at === "yard" && photo) || (over && over.scrollHeight > over.clientHeight + 2)) return;
  e.preventDefault();
  const now = performance.now();
  if (now - rest < 160) { rest = now; return; }
  push += e.deltaY + e.deltaX;
  if (Math.abs(push) < 40) return;
  rest = now;
  if (at === "arrive" && !full && push > 0) fill();
  else { swiped = true; walk(push > 0 ? 1 : -1); }
  push = 0;
}, { passive: false });
addEventListener("keydown", (e) => {
  if (!(e.target instanceof Element) || e.target.closest("input, select, dialog, .dot, .menu")) return;
  if (e.key === "ArrowRight") walk(1);
  if (e.key === "ArrowLeft") walk(-1);
});
let down = { x: 0, y: 0, t: 0 }, lastRing = 0;
canvas.addEventListener("pointerdown", (/** @type {PointerEvent} */ e) => (down = { x: e.clientX, y: e.clientY, t: e.timeStamp }));
canvas.addEventListener("pointerup", (/** @type {PointerEvent} */ e) => {
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4 && e.timeStamp - down.t < 900) {
    swiped = true;
    return walk(dx < 0 ? 1 : -1);
  }
  if (Math.hypot(dx, dy) > 14) return;
  if (!full) return void fill();
  if (stage && stage.L.h < FULL - 0.02) return void stage.fill(300);
  stage?.touch(e.clientX, e.clientY);
});
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || !stage) return;
  stage.lean((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  if (e.target === canvas && full && e.timeStamp - lastRing > 190) {
    lastRing = e.timeStamp;
    stage.touch(e.clientX, e.clientY, 0.28);
  }
});
/** @type {[number,number]|null} */ let held = null;
addEventListener("deviceorientation", (e) => {
  if (e.gamma === null || e.beta === null || !stage) return;
  held ??= [e.gamma, e.beta];
  held = [held[0] + (e.gamma - held[0]) * 0.01, held[1] + (e.beta - held[1]) * 0.01];
  stage.lean((e.gamma - held[0]) / 14, (held[1] - e.beta) / 14);
});

/* ---------- choosing */
const copy = () => structuredClone({ shape: pool.shape, stone: pool.stone, finish: pool.finish, extras: [...pool.extras] });
const remember = () => { before = copy(); show("#swap", true); say("#swap", "Show the pool I had before"); };
/** @param {"shape"|"finish"|"stone"} what @param {string} value */
async function choose(what, value) {
  if (pool[what] === value) return;
  remember();
  /** @type {any} */ (pool)[what] = value;
  tell(what);
  await stage?.set(what, value);
  if (what === "shape") stage?.extras(allowed(pool), "all");
}
for (const what of /** @type {const} */ (["shape", "finish", "stone"])) for (const b of $$(`[data-${what}]`)) b.addEventListener("click", () => choose(what, b.dataset[what] ?? ""));
for (const i of /** @type {HTMLInputElement[]} */ ($$("[name=extra]")))
  i.addEventListener("change", () => {
    remember();
    pool.extras = /** @type {any} */ (Object.keys(EXTRAS).filter((e) => (e === i.value ? i.checked : pool.extras.includes(/** @type {any} */ (e)))));
    tell("extras");
    stage?.extras(allowed(pool), i.value);
    if (i.value === "cover" && i.checked) soft("The cover closes, then opens again");
  });
$("#swap")?.addEventListener("click", async () => {
  if (!before) return;
  const other = before, mine = copy();
  before = mine;
  Object.assign(pool, structuredClone(other));
  tell("all");
  say("#swap", "Back to the other one");
  if (mine.finish !== pool.finish) stage?.set("finish", pool.finish);
  if (mine.shape !== pool.shape || mine.stone !== pool.stone) await stage?.set("shape", pool.shape);
  stage?.extras(allowed(pool), "all");
});

/* ---------- under the floor */
function layer(/** @type {number} */ i) {
  const l = LAYERS[i], [a, b, c] = /** @type {HTMLElement[]} */ ([...(/** @type {HTMLElement} */ ($("#layer"))).children]);
  a.textContent = l.name;
  b.textContent = l.spec;
  c.textContent = l.why;
  $$("[data-layer]").forEach((x, k) => x.setAttribute("aria-pressed", String(k === i)));
  stage?.floor(i);
}
function closeFloor() {
  const open = !$("#tell")?.hidden;
  show("#tell", false);
  show('[data-panel="water"] .a', true);
  return open;
}
$("#dig")?.addEventListener("click", () => {
  show('[data-panel="water"] .a', false);
  show("#tell", true);
  layer(0);
  $("[data-layer]")?.focus({ preventScroll: true });
});
$("#undig")?.addEventListener("click", () => {
  closeFloor();
  stage?.floor(-1);
  $("#dig")?.focus({ preventScroll: true });
});
$$("[data-layer]").forEach((b, i) => b.addEventListener("click", () => layer(i)));

/* ---------- their own backyard */
const box = /** @type {HTMLElement} */ ($("#tap4")), im = /** @type {HTMLImageElement} */ ($("#photo"));
/** @type {{x:number,y:number}[]} */ let taps = [];
let turn = 0;
const NEXT = ["Tap the four corners of where the pool should go, in any order.", "Three more corners.", "Two more corners.", "One more corner."];
/** Where the photo really lies inside its box. */
function frame() {
  const b = box.getBoundingClientRect(), r = im.naturalWidth / im.naturalHeight, w = Math.min(b.width, b.height * r), h = w / r;
  return { left: b.left + (b.width - w) / 2, top: b.top + (b.height - h) / 2, w, h, box: b };
}
function yardView(/** @type {boolean} */ on) {
  box.hidden = !(on && photo);
  scene.classList.toggle("photo", Boolean(on && photo));
  scene.classList.toggle("placed", on && taps.length === 4);
  if (!on) return void stage?.leave();
  if (photo && taps.length === 4) settle();
}
function dots() {
  const f = frame();
  $$(".dot", box).forEach((d) => d.remove());
  taps.forEach((t, i) => {
    const d = el("button", { type: "button", class: "dot", "aria-label": `Corner ${i + 1}. Arrow keys move it.` });
    const put_ = () => { d.style.left = `${f.left - f.box.left + t.x * f.w}px`; d.style.top = `${f.top - f.box.top + t.y * f.h}px`; };
    put_();
    d.addEventListener("keydown", (/** @type {KeyboardEvent} */ e) => {
      const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!s) return;
      e.preventDefault();
      t.x += (s[0] * 4) / f.w;
      t.y += (s[1] * 4) / f.h;
      put_();
      settle();
    });
    d.addEventListener("pointerdown", (/** @type {PointerEvent} */ e) => {
      e.stopPropagation();
      d.setPointerCapture(e.pointerId);
      d.onpointermove = (/** @type {PointerEvent} */ m) => { t.x = Math.max(0, Math.min(1, (m.clientX - f.left) / f.w)); t.y = Math.max(0, Math.min(1, (m.clientY - f.top) / f.h)); put_(); settle(); };
      d.onpointerup = () => (d.onpointermove = null);
    });
    box.append(d);
  });
}
/** Puts the pool on the ground between the four corners. */
function settle() {
  if (taps.length !== 4 || !stage) return;
  const v = cameraFrom(taps, im.naturalWidth / im.naturalHeight, turn);
  if (!v) {
    say("#ysay", "Those four corners do not lie flat on the ground from where you stood. Move one, or tap them again.");
    return;
  }
  stage.place(im, im.naturalWidth / im.naturalHeight, v);
  scene.classList.add("placed");
  say("#ysay", "This is your pool, in your yard. Move a corner to fit it better.");
}
function begin() {
  taps = [];
  turn = 0;
  $$(".dot", box).forEach((d) => d.remove());
  stage?.leave();
  scene.classList.remove("placed");
  say("#ysay", NEXT[0]);
  show("#pickphoto", false);
  show("#withphoto", true);
  yardView(true);
}
box.addEventListener("pointerup", (e) => {
  if (taps.length >= 4 || (e.target instanceof Element && e.target.closest(".dot"))) return;
  const f = frame(), x = (e.clientX - f.left) / f.w, y = (e.clientY - f.top) / f.h;
  if (x < 0 || y < 0 || x > 1 || y > 1) return;
  taps.push({ x, y });
  dots();
  if (taps.length < 4) say("#ysay", NEXT[taps.length]);
  else settle();
});
/** @param {string} src @param {{x:number,y:number}[]} [ready_] */
async function use(src, ready_) {
  im.src = src;
  await im.decode();
  photo = src;
  begin();
  if (ready_) {
    taps = ready_;
    dots();
    settle();
  }
}
const file = /** @type {HTMLInputElement} */ ($("#file"));
file.addEventListener("change", async () => {
  const f = file.files?.[0];
  file.value = "";
  if (!f) return;
  try {
    const b = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = el("canvas", { width: Math.round(b.width * k), height: Math.round(b.height * k) });
    c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
    await use(c.toDataURL("image/jpeg", 0.9));
  } catch {
    say("#ysay", "This file did not open as a picture. A JPG or PNG photo works.");
  }
});
$("#sample")?.addEventListener("click", () => use("./yard/sample.webp", [{ x: 0.17, y: 0.93 }, { x: 0.66, y: 0.93 }, { x: 0.585, y: 0.625 }, { x: 0.37, y: 0.625 }]));
$("#turn")?.addEventListener("click", () => { turn = (turn + 1) % 4; settle(); });
$("#again")?.addEventListener("click", begin);
$("#other")?.addEventListener("click", () => {
  photo = null;
  taps = [];
  yardView(false);
  show("#pickphoto", true);
  show("#withphoto", false);
  say("#ysay", "Take a photo standing up, from one end of where the pool would go. Flat, open ground works best.");
});
$("#keep")?.addEventListener("click", () => { if (stage && taps.length === 4) el("a", { href: stage.snap(1800), download: "my-pool.jpg" }).click(); else say("#ysay", "Tap all four corners first."); });

/* ---------- the price, the link and sending it */
$("#price")?.addEventListener("click", () => {
  const open = Boolean($("#bill")?.hidden);
  show("#bill", open);
  $("#price")?.setAttribute("aria-expanded", String(open));
});
$("#shutbill")?.addEventListener("click", () => { show("#bill", false); $("#price")?.setAttribute("aria-expanded", "false"); $("#price")?.focus(); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#bill")?.hidden) $("#shutbill")?.click(); });
$("#share")?.addEventListener("click", async () => {
  const link = `${location.origin}${location.pathname}?${toLink(pool)}#night`;
  try { await navigator.clipboard.writeText(link); say("#share", "Link copied"); } catch { say("#share", link); }
  setTimeout(() => say("#share", "Copy a link to this pool"), 3500);
});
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
  const pic = photo && taps.length === 4 ? small : (stage?.snap(520) ?? "");
  list.push({ id: `l${Date.now()}`, ...v, town: "", yard: photo ? "Sent a photo of the yard" : "No yard photo yet", when: String(f.when), pic, pool: { ...copy(), extras: allowed(pool) }, at: Date.now(), state: "new" });
  put("tarn.leads", JSON.stringify(list.slice(-6)));
  const sent = $("#sent"), t = total(pool);
  form.hidden = true;
  if (sent) {
    say("#sent p", `Thank you, ${v.name.trim()}. ${SHAPES[pool.shape].name}, ${money(t.low)} to ${money(t.high)}, best time ${String(f.when).toLowerCase()}. This is a concept, so it stays in this browser and nobody will call.`);
    sent.hidden = false;
    sent.focus({ preventScroll: true });
  }
});
/** The last picture of their own yard, kept for the builder. */
let small = "";
setInterval(() => { if (at === "yard" && photo && taps.length === 4 && stage && !walking) small = stage.snap(520); }, 2500);

/* ---------- start */
const dock = $(".dock");
if (dock) new ResizeObserver(() => root.style.setProperty("--dock", `${dock.offsetHeight}px`)).observe(dock);
addEventListener("resize", () => { if (!box.hidden) dots(); tell(); });
tell();
for (const p of $$("[data-panel]")) p.hidden = p.dataset.panel !== at;
document.body.dataset.stop = at;
root.style.setProperty("--walk", String(STOPS.findIndex((s) => s.id === at)));
$(`#stops [data-go="${at}"]`)?.setAttribute("aria-current", "step");
/** @type {HTMLButtonElement} */ ($("#prev")).disabled = at === "arrive";
if (stage) {
  stage.start().then(() => {
    ready = true;
    scene.classList.add("live");
    if (at !== "arrive") { full = true; stage.L.h = FULL; show("#tap", false); show("#begin", true); stage.extras(allowed(pool), ""); if (at === "water") stage.floor(-1); }
    else if (linked) fill(2200);
    else if (full) stage.fill(1200);
    setTimeout(() => stage.ahead(), 900);
  }).catch(flat);
  canvas.addEventListener("webglcontextlost", (/** @type {Event} */ e) => { e.preventDefault(); flat(); });
} else flat();
if (hash === "yard") go("yard", true);
if (import.meta.env.DEV || location.search.includes("probe")) Object.assign(window, { tarn: { stage, go, fill } });
