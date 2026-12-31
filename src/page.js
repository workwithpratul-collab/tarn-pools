import { EXTRAS, day, toLink } from "./domain/pool.js";
import { STATES, line, open, order, samples, waited, worth } from "./domain/leads.js";
import { money } from "./domain/pool.js";
import { $, $$, el, get, put } from "./ui/dom.js";
import { menu } from "./ui/menu.js";

menu();

/* the build calendar */
const from = /** @type {HTMLInputElement|null} */ ($("#from"));
if (from) {
  const rows = $$(".pool-weeks li"), out = $("#swim"), iso = (/** @type {Date} */ d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = new Date(), first = new Date(today);
  first.setDate(first.getDate() + 28);
  from.min = iso(today);
  from.value = iso(first);
  const plan = () => {
    const at = new Date(`${from.value}T12:00`);
    if (Number.isNaN(+at)) return;
    rows.forEach((li) => {
      const w = $(".when", li), a = day(at);
      at.setDate(at.getDate() + 7 * Number(li.dataset.weeks));
      if (w) w.textContent = `${a} to ${day(at)}`;
    });
    if (out) out.textContent = `You could swim on ${day(at)}`;
  };
  from.addEventListener("input", plan);
  plan();
  // the rows fill from the bottom, the way a pool does
  rows.forEach((li, i) => li.style.setProperty("--d", String(i)));
  const o = new IntersectionObserver((e) => e.forEach((x) => x.isIntersecting && x.target.classList.add("wet")), { rootMargin: "0px 0px -35% 0px" });
  rows.forEach((li) => o.observe(li));
}

/* the builder's board */
const jobs = $("#jobs");
if (jobs) {
  /** @returns {import("./domain/leads.js").Lead[]} */
  const mine = () => JSON.parse(get("tarn.leads") ?? "[]");
  const marks = () => JSON.parse(get("tarn.marks") ?? "{}");
  /** @type {Record<string,string>} */ const PICS = { s0: "oak", s1: "hill", s2: "kids", s3: "dawn" };
  const draw = () => {
    const now = Date.now(), m = marks(), list = order([...mine(), ...samples(now)].map((l) => ({ ...l, state: m[l.id] ?? l.state })));
    const fresh = list.filter((l) => l.state === "new").length;
    $("#tally")?.replaceChildren(el("span", {}, el("b", {}, String(fresh)), " not called yet"), el("span", {}, el("b", {}, money(Math.round(open(list) / 1000) * 1000)), " of open work, middle of each range"));
    jobs.replaceChildren(
      ...list.map((l, i) => {
        const pick = el("select", { "aria-label": `Where things stand with ${l.name}` }, ...Object.entries(STATES).map(([k, v]) => el("option", { value: k, selected: k === l.state }, v)));
        pick.addEventListener("change", () => {
          put("tarn.marks", JSON.stringify({ ...marks(), [l.id]: pick.value }));
          draw();
          /** @type {HTMLElement|null} */ (jobs.querySelector(`[data-id="${l.id}"] select`))?.focus();
        });
        const top = i === 0 && l.state === "new";
        const extra = l.pool.extras.map((e) => EXTRAS[e].name.toLowerCase()).join(", ");
        return el(
          "article",
          { class: `job${top ? " first" : ""}`, "data-id": l.id },
          el("img", { class: "pic", alt: "", width: 480, height: 300, src: l.pic || `../done/${PICS[l.id] ?? "dawn"}.webp` }),
          el("div", {}, el("h2", {}, l.name), top ? el("a", { class: "go tel", href: `tel:${l.phone.replace(/[^\d+]/g, "")}` }, `Call ${l.phone}`) : el("small", {}, l.phone), l.when ? el("small", {}, `Best time: ${l.when.toLowerCase()}`) : ""),
          el("div", {}, line(l), el("small", {}, `${extra ? `With ${extra}. ` : ""}${l.yard}${l.town ? `, ${l.town}` : ""}`)),
          el("div", {}, el("b", {}, worth(l)), el("span", { class: l.state === "new" ? "late" : "" }, el("br"), l.state === "new" ? `Waiting ${waited(now - l.at)}` : STATES[l.state])),
          el("div", {}, pick, el("a", { href: `../?${toLink(l.pool)}` }, "Open this pool")),
        );
      }),
    );
  };
  draw();
  $("#clear")?.addEventListener("click", () => {
    put("tarn.leads", "[]");
    put("tarn.marks", "{}");
    draw();
  });
}

/* the plates step aside while you read down, and come back as soon as you scroll up */
let last = scrollY;
addEventListener("scroll", () => {
  const y = scrollY;
  if (Math.abs(y - last) < 8) return;
  document.documentElement.classList.toggle("away", y > last && y > 240);
  last = y;
}, { passive: true });
