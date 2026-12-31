// Works out where a camera stood from four corners of a rectangle on the ground. No page access, always tested.
/** The outer edge of the pool with its stone border, in metres: near left, near right, far right, far left. */
export const RECT = [[-2.75, 4], [2.75, 4], [2.75, 17], [-2.75, 17]];
/** @param {number[][]} A @param {number[]} b */
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = M[r][c] / M[c][c];
      for (let q = c; q <= n; q++) M[r][q] -= k * M[c][q];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/** Puts taps in the order near left, near right, far right, far left. @param {{x:number,y:number}[]} t */
export function order(t) {
  const s = t.toSorted((a, b) => b.y - a.y), near = s.slice(0, 2).sort((a, b) => a.x - b.x), far = s.slice(2).sort((a, b) => a.x - b.x);
  return [near[0], near[1], far[1], far[0]];
}
/** Taps as parts of the photo, 0 to 1 from its top left corner. `turn` moves the pool a quarter round.
 * @param {{x:number,y:number}[]} taps @param {number} ratio width over height @param {number} [turn]
 * @returns {import("../scene/cams.js").View|null} */
export function cameraFrom(taps, ratio, turn = 0) {
  if (taps.length !== 4) return null;
  const P = order(taps).map((t) => [(t.x * 2 - 1) * ratio, 1 - t.y * 2]); // half the height of the photo is 1
  /** @type {number[][]} */ const A = [];
  /** @type {number[]} */ const b = [];
  P.forEach(([x, y], i) => {
    const [u, v] = RECT[(i + turn) % 4];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x], [0, 0, 0, u, v, 1, -u * y, -v * y]);
    b.push(x, y);
  });
  const h = solve(A, b);
  if (!h) return null;
  const H = [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
  // the lens: right angles on the ground have to stay right angles
  const f2 = -(H[0][0] * H[0][1] + H[1][0] * H[1][1]) / (H[2][0] * H[2][1]), usual = 1.55, f = f2 > 0.9 ** 2 && f2 < 3.2 ** 2 ? Math.sqrt(f2) : usual;
  let B = [0, 1, 2].map((c) => [H[0][c] / f, H[1][c] / f, H[2][c]]);
  const mid = B[0][2] * 0 + B[1][2] * 10.5 + B[2][2];
  if (mid < 0) B = B.map((c) => c.map((x) => -x));
  const len = (/** @type {number[]} */ a) => Math.hypot(...a), cross = (/** @type {number[]} */ a, /** @type {number[]} */ c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
  const s = (len(B[0]) + len(B[1])) / 2;
  let n = cross(B[0], B[1]);
  n = n.map((x) => (x / len(n)) * s);
  if (n[1] < 0) n = n.map((x) => -x); // up is up
  const back = (/** @type {number[]} */ q) => solve([0, 1, 2].map((r) => [B[0][r], B[1][r], n[r]]), q);
  const eye = back(B[2].map((x) => -x)), right = back([1, 0, 0]), up = back([0, 1, 0]), fwd = back([0, 0, 1]);
  if (!eye || !right || !up || !fwd || eye[2] <= 0.05) return null;
  const k = 1 / len(fwd);
  return { eye, fwd: fwd.map((x) => x * k), right: right.map((x) => x * k), up: up.map((x) => x * k), span: [ratio / f, 1 / f] };
}
