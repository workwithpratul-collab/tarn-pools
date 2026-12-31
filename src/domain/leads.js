import { FINISHES, SHAPES, STONES, money, total } from "./pool.js";
/** @typedef {{id:string, name:string, phone:string, town:string, yard:string, pool:import("./pool.js").Pool, at:number, state:"new"|"called"|"visit"|"signed"|"lost", sample?:boolean, when?:string, pic?:string}} Lead */
export const STATES = { new: "Not called yet", called: "Called", visit: "Yard visit booked", signed: "Signed", lost: "Not going ahead" };
/** @param {{name:string, phone:string}} f */
export function check(f) {
  /** @type {Record<string,string>} */
  const e = {};
  if (f.name.trim().length < 2) e.name = "Please type your name.";
  const n = f.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (n.length !== 10) e.phone = "Please type a 10-digit phone number.";
  return e;
}
/** Who to call first: new ones, and among them the one who has waited longest. @param {Lead[]} list */
export const order = (list) => list.toSorted((a, b) => +(b.state === "new") - +(a.state === "new") || (a.state === "new" ? a.at - b.at : b.at - a.at));
/** @param {number} ms */
export function waited(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return `${m} min`;
  if (m < 60 * 48) return `${Math.round(m / 60)} hours`;
  return `${Math.round(m / 1440)} days`;
}
/** @param {Lead} l */
export const line = (l) => `${SHAPES[l.pool.shape].name}, ${FINISHES[l.pool.finish].name.toLowerCase()}, ${STONES[l.pool.stone].name.toLowerCase()}`;
/** @param {Lead} l */
export const worth = (l) => { const t = total(l.pool); return `${money(t.low)} to ${money(t.high)}`; };
/** Middle of the range for everything still open. @param {Lead[]} list */
export const open = (list) => list.filter((l) => !["signed", "lost"].includes(l.state)).reduce((s, l) => { const t = total(l.pool); return s + (t.low + t.high) / 2; }, 0);
/** @param {number} now @returns {Lead[]} */
export function samples(now) {
  const H = 3600e3;
  /** @type {[string,string,string,string,import("./pool.js").Pool,number,Lead["state"]][]} */
  const L = [
    ["Sample family A", "(512) 555-0142", "Dripping Springs", "Large, with trees", { shape: "free", stone: "cream", finish: "sand", extras: ["fence"] }, 26 * H, "new"],
    ["Sample family B", "(830) 555-0117", "Fredericksburg", "Open and flat", { shape: "spa", stone: "grey", finish: "dark", extras: ["fence", "heat", "cover"] }, 3 * H, "new"],
    ["Sample family C", "(512) 555-0188", "Wimberley", "On a slope", { shape: "long", stone: "cream", finish: "blue", extras: ["fence"] }, 70 * H, "visit"],
    ["Sample family D", "(830) 555-0163", "Boerne", "Open and flat", { shape: "long", stone: "grey", finish: "white", extras: [] }, 120 * H, "called"],
  ];
  return L.map(([name, phone, town, yard, pool, ago, state], i) => ({ id: `s${i}`, name, phone, town, yard, pool, at: now - ago, state, sample: true, when: ["Morning", "Evening", "Afternoon", "Morning"][i] }));
}
