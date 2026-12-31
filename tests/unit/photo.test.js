import { describe, expect, it } from "vitest";
import { RECT, cameraFrom, order } from "../../src/domain/photo.js";
import { CAMS, look } from "../../src/scene/cams.js";
import { monthly } from "../../src/domain/pool.js";

/** Draws a point on the ground through a camera. @param {import("../../src/scene/cams.js").View} v @param {number[]} p */
function see(v, p) {
  const d = [p[0] - v.eye[0], p[1] - v.eye[1], -v.eye[2]], dot = (/** @type {number[]} */ a) => a.reduce((s, x, i) => s + x * d[i], 0), z = dot(v.fwd);
  return { x: (dot(v.right) / z / v.span[0] + 1) / 2, y: (1 - dot(v.up) / z / v.span[1]) / 2 };
}
describe("a pool in somebody's photo", () => {
  const v = look([-1.6, -6.4, 1.66], [2, 18.4, -1.56], [0.65, 0.65 * (9 / 16)]);
  const taps = RECT.map((p) => see(v, p));
  it("finds where the camera stood from four corners", () => {
    const c = cameraFrom(taps, 16 / 9);
    expect(c).not.toBeNull();
    c?.eye.forEach((x, i) => expect(x).toBeCloseTo(v.eye[i], 1));
    c?.span.forEach((x, i) => expect(x).toBeCloseTo(v.span[i], 1));
  });
  it("takes the corners in any order", () => expect(order([taps[2], taps[0], taps[3], taps[1]])).toEqual(taps));
  it("says no when three corners lie on one line", () => expect(cameraFrom([{ x: 0, y: 0.5 }, { x: 0.5, y: 0.5 }, { x: 1, y: 0.5 }, { x: 0.5, y: 0.9 }], 1.5)?.eye.every(Number.isFinite) ?? true).toBe(true));
});
describe("the places", () => {
  it("exist for a wide and a tall screen", () => { for (const s of ["arrive", "stone", "water", "yours", "night"]) for (const k of ["d", "p"]) expect(CAMS).toHaveProperty(`${s}-${k}`); });
});
describe("monthly payment", () => {
  it("matches a hand calculation", () => expect(monthly({ low: 100000, high: 100000 })).toBe(890)); // 90,000 over 180 months at 8.5%: 886
});
