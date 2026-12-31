// Facts and rules about a pool. No page access, always tested. Every price is a sample, in thousands of dollars.
export const SHAPES = {
  long: { name: "The Long One", size: "15 × 40 ft", deep: "3½ to 8 ft", weeks: 11, note: "A straight run for swimming, with steps at the house end." },
  spa: { name: "The Long One with a spa", size: "15 × 40 ft, spa 7 × 15 ft", deep: "3½ to 8 ft", weeks: 13, note: "The same pool, with a warm shelf to sit on beside it." },
  free: { name: "The Bend", size: "18 × 38 ft", deep: "3½ to 8 ft", weeks: 12, note: "Soft curves, for a yard with trees to work around." },
};
export const FINISHES = {
  white: { name: "White plaster", water: "Pale, bright blue", cost: [7, 9] },
  sand: { name: "Sand pebble", water: "Soft lagoon green", cost: [11, 14] },
  blue: { name: "Blue quartz", water: "Strong, clean blue", cost: [10, 13] },
  dark: { name: "Dark pebble", water: "Deep, like a spring", cost: [12, 15] },
};
export const STONES = { cream: { name: "Cream limestone", cost: [19, 27] }, grey: { name: "Gray slate", cost: [24, 33] } };
export const EXTRAS = {
  fence: { name: "Safety fence and self-closing gate", cost: [5, 8] },
  heat: { name: "Heater", cost: [5, 7] },
  cover: { name: "Automatic cover", cost: [14, 19], not: ["free"], why: "An automatic cover needs straight sides, so it is not offered on The Bend." },
};
/** @typedef {{shape:keyof typeof SHAPES, stone:keyof typeof STONES, finish:keyof typeof FINISHES, time?:string, extras:(keyof typeof EXTRAS)[]}} Pool */
/** @type {Pool} */
export const START = { shape: "long", stone: "cream", finish: "white", extras: ["fence"] };

/** What each part costs, in the order it is built. @param {Pool} p @returns {{id:string, name:string, low:number, high:number}[]} */
export function parts(p) {
  const more = { long: [0, 0], spa: [9, 13], free: [4, 6] }[p.shape];
  const gear = p.shape === "spa" ? [6, 8] : [0, 0];
  /** @type {[string, string, number[]][]} */
  const L = [
    ["dig", "Plans, permits and digging", [15, 20]],
    ["shell", "Steel and concrete shell", [32 + more[0], 41 + more[1]]],
    ["pipes", "Pipes, pump, filter and lights", [17 + gear[0], 23 + gear[1]]],
    ["edge", "Waterline tile and coping", [9, 13]],
    ["stone", `Terrace in ${STONES[p.stone].name.toLowerCase()}`, STONES[p.stone].cost],
    ["finish", FINISHES[p.finish].name, FINISHES[p.finish].cost],
  ];
  for (const e of allowed(p)) L.push([e, EXTRAS[e].name, EXTRAS[e].cost]);
  return L.map(([id, name, [low, high]]) => ({ id, name, low: low * 1000, high: high * 1000 }));
}
/** Extras that can really be built on this pool. @param {Pool} p */
export const allowed = (p) => p.extras.filter((e) => !(/** @type {{not?:string[]}} */ (EXTRAS[e]).not?.includes(p.shape)));
/** @param {Pool} p */
export function total(p) {
  return parts(p).reduce((s, x) => ({ low: s.low + x.low, high: s.high + x.high }), { low: 0, high: 0 });
}
export const WAIT_WEEKS = 4; // until the crew is free
/** @param {Pool} p */
export const weeks = (p) => SHAPES[p.shape].weeks + (allowed(p).includes("cover") ? 1 : 0);
/** The first day they could swim if they said yes today. @param {Pool} p @param {Date} today */
export function swimBy(p, today) {
  const d = new Date(today);
  d.setDate(d.getDate() + 7 * (WAIT_WEEKS + weeks(p)));
  return d;
}
export const money = (/** @type {number} */ n) => `$${Math.round(n).toLocaleString("en-US")}`;
export const day = (/** @type {Date} */ d) => d.toLocaleDateString("en-US", { month: "long", day: "numeric" });

/** Reads a pool out of a link such as ?shape=spa&finish=dark. Anything unknown is ignored. @param {string} q @returns {Pool} */
export function fromLink(q) {
  const s = new URLSearchParams(q), p = structuredClone(START);
  const pick = (/** @type {string} */ k, /** @type {object} */ from) => (Object.hasOwn(from, s.get(k) ?? "") ? s.get(k) : null);
  p.shape = /** @type {any} */ (pick("shape", SHAPES)) ?? p.shape;
  p.stone = /** @type {any} */ (pick("stone", STONES)) ?? p.stone;
  p.finish = /** @type {any} */ (pick("finish", FINISHES)) ?? p.finish;
  if (s.has("extras")) p.extras = /** @type {any} */ ((s.get("extras") ?? "").split(",").filter((e) => Object.hasOwn(EXTRAS, e)));
  return p;
}
/** @param {Pool} p */
export const toLink = (p) => new URLSearchParams({ shape: p.shape, stone: p.stone, finish: p.finish, extras: p.extras.join(",") }).toString();

/** The places in the yard, in the order people walk them. */
export const STOPS = [
  { id: "arrive", name: "Arrive" },
  { id: "stone", name: "Shape and stone" },
  { id: "water", name: "The water" },
  { id: "yours", name: "Make it yours" },
  { id: "yard", name: "Your backyard" },
  { id: "night", name: "First evening" },
];
/** Sample terms. A real builder puts in what his lender offers. */
export const TERMS = { down: 0.1, years: 15, rate: 0.085 };
/** What the middle of the range costs each month. @param {{low:number, high:number}} t */
export function monthly(t) {
  const r = TERMS.rate / 12, n = TERMS.years * 12, loan = ((t.low + t.high) / 2) * (1 - TERMS.down);
  return Math.round((loan * r) / (1 - (1 + r) ** -n) / 10) * 10;
}

/** The five layers under the water, from the top down. */
export const LAYERS = [
  { id: "finish", name: "The finish", spec: "½ inch, troweled by hand in one day", why: "The only layer you touch. Done over two days, it dries in patches." },
  { id: "shell", name: "The concrete shell", spec: "10 inches thick at the floor", why: "Sprayed at high pressure so there are no air pockets. This is what holds the water in." },
  { id: "steel", name: "The steel", spec: "Bars every 8 inches, tied at each crossing", why: "Texas clay swells and shrinks. The steel is what stops a crack." },
  { id: "pipes", name: "The pipes", spec: "Pressure tested before we cover them", why: "A leak here means breaking the floor to fix it, so you get a photo of the gauge." },
  { id: "gravel", name: "The gravel bed", spec: "6 inches, washed and packed", why: "Lets ground water move away, so an empty pool is not pushed up out of the ground." },
];
