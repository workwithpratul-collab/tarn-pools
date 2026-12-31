/** Where the camera stood for every picture. Kept equal to render/back.py by tests/unit/cams.test.js. */
export const CAMS = {
  "arrive-d": { eye: [-5.7, 0.7, 1.62], aim: [1.55, 14.6, 1.3], fov: 62 },
  "arrive-p": { eye: [-3.9, -1.2, 1.72], aim: [1.7, 13, 1.05], fov: 66 },
  "stone-d": { eye: [-4.3, 1.9, 2.75], aim: [0.95, 10.2, 0.1], fov: 62 },
  "stone-p": { eye: [-3.1, -0.4, 3], aim: [0.75, 10.6, -0.1], fov: 66 },
  "water-d": { eye: [0.55, 5.6, -0.015], aim: [0.1, 17, 0.55], fov: 74 },
  "water-p": { eye: [0.35, 5.2, -0.015], aim: [0.1, 17, 0.25], fov: 72 },
  "yours-d": { eye: [6.3, 1.2, 1.75], aim: [-1.2, 13.2, 0.95], fov: 62 },
  "yours-p": { eye: [5.2, -0.4, 1.85], aim: [-0.6, 13.4, 0.7], fov: 66 },
  "night-d": { eye: [-2.9, 2.6, 1.3], aim: [2, 17.5, 1.62], fov: 64 },
  "night-p": { eye: [-2.2, 1, 1.45], aim: [1.2, 17, 1.2], fov: 66 },
};
export const RATIO = { d: 16 / 9, p: 1080 / 2200 };
/** @typedef {{eye:number[], fwd:number[], right:number[], up:number[], span:number[]}} View */
const unit = (/** @type {number[]} */ a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const cross = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** @param {number[]} eye @param {number[]} ahead @param {number[]} span @returns {View} */
export function look(eye, ahead, span) {
  const fwd = unit(ahead), right = unit(cross(fwd, [0, 0, 1]));
  return { eye, fwd, right, up: cross(right, fwd), span };
}
/** @param {string} stop @param {"d"|"p"} kind */
export function view(stop, kind) {
  const c = CAMS[/** @type {keyof typeof CAMS} */ (`${stop}-${kind}`)], h = Math.tan((c.fov * Math.PI) / 360), r = RATIO[kind];
  return look(c.eye, c.aim.map((a, i) => a - c.eye[i]), kind === "p" ? [h * r, h] : [h, h / r]);
}
/** A place on the way from one view to another. @param {View} a @param {View} b @param {number} t */
export function between(a, b, t) {
  const m = (/** @type {number[]} */ p, /** @type {number[]} */ q) => p.map((x, i) => x + (q[i] - x) * t);
  return look(m(a.eye, b.eye), m(a.fwd, b.fwd), m(a.span, b.span));
}
