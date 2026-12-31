import { describe, expect, it } from "vitest";
import { EXTRAS, FINISHES, LAYERS, SHAPES, START, STONES, allowed, fromLink, parts, swimBy, toLink, total, weeks } from "../../src/domain/pool.js";
import { check, open, order, samples, waited } from "../../src/domain/leads.js";
import { STAGES } from "../../src/data/facts.js";

const every = Object.keys(SHAPES).flatMap((shape) => Object.keys(STONES).flatMap((stone) => Object.keys(FINISHES).map((finish) => /** @type {any} */ ({ shape, stone, finish, extras: Object.keys(EXTRAS) }))));
describe("the price", () => {
  it("is always a real range that matches its parts", () => {
    for (const p of every) {
      const t = total(p);
      expect(t.low).toBeLessThan(t.high);
      expect(parts(p).reduce((s, x) => s + x.low, 0)).toBe(t.low);
      expect(t.low).toBeGreaterThan(90000);
      expect(t.high).toBeLessThan(260000);
    }
  });
  it("never sells an automatic cover for a curved pool", () => {
    expect(allowed({ ...START, shape: "free", extras: ["cover", "heat"] })).toEqual(["heat"]);
    expect(parts({ ...START, shape: "free", extras: ["cover"] }).some((p) => p.id === "cover")).toBe(false);
  });
  it("goes up when a spa is added", () => expect(total({ ...START, shape: "spa" }).low).toBeGreaterThan(total(START).low));
});
describe("dates", () => {
  it("counts the wait and the building time", () => {
    const d = swimBy(START, new Date(2027, 0, 4));
    expect(Math.round((+d - +new Date(2027, 0, 4)) / 864e5)).toBe(7 * (4 + 11));
  });
  it("agrees with the calendar page", () => expect(STAGES.reduce((s, x) => s + x.weeks, 0)).toBe(weeks({ ...START, extras: [] })));
});
describe("links", () => {
  it("go there and back", () => { for (const p of every) expect(fromLink(toLink(p))).toEqual(p); });
  it("ignore anything unknown", () => expect(fromLink("shape=__proto__&finish=gold&extras=constructor,heat")).toEqual({ ...START, extras: ["heat"] }));
});
describe("the board", () => {
  it("puts the longest wait first", () => {
    const l = order(samples(1e12));
    expect(l[0].state).toBe("new");
    expect(l[0].at).toBeLessThan(l[1].at);
    expect(l.slice(2).every((x) => x.state !== "new")).toBe(true);
  });
  it("only counts open work", () => { const l = samples(1e12).map((x) => ({ ...x, state: /** @type {"lost"} */ ("lost") })); expect(open(l)).toBe(0); });
  it("says how long in plain words", () => expect([waited(60000 * 5), waited(3600e3 * 26), waited(864e5 * 3)]).toEqual(["5 min", "26 hours", "3 days"]));
  it("wants a name and a ten-digit number", () => {
    expect(Object.keys(check({ name: " ", phone: "123" }))).toEqual(["name", "phone"]);
    expect(check({ name: "Ann", phone: "+1 (512) 555-0101" })).toEqual({});
  });
});
it("the layers do not overlap", () => LAYERS.forEach((l, i) => i && expect(l.band[1]).toBeLessThanOrEqual(LAYERS[i - 1].band[0] + 0.12)));
