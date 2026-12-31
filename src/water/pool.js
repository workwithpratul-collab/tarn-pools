import { calm, loop, open, rings } from "./gl.js";
import { FRAG } from "./shader.js";

/** Where the camera stood when the pictures were made. */
const CAM = { d: { eye: [0, 0, 2.05], fov: 70, tilt: -3.9, tall: false, ratio: 16 / 9 }, p: { eye: [0, 0.4, 2.15], fov: 64, tilt: -8, tall: true, ratio: 1080 / 2200 } };
export const FULL = -0.1;
export const EMPTY = -2.6;
/** The colour of each finish when it is dry. */
export const DRY = { white: [0.8, 0.79, 0.76], sand: [0.6, 0.53, 0.38], blue: [0.24, 0.45, 0.58], dark: [0.1, 0.115, 0.12] };
const ORDER = ["long", "spa", "free"];
const ease = (/** @type {number} */ x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

/** @param {HTMLCanvasElement} canvas @param {{base:string, kind:"d"|"p", state:import("../domain/pool.js").Pool & {time:string}}} opt */
export function makePool(canvas, { base, kind, state }) {
  const g = open(canvas, FRAG);
  if (!g) return null;
  const { gl, u, load, bind } = g;
  ["A", "B", "MA", "MB"].forEach((n, i) => gl.uniform1i(u(n), i));
  const cam = CAM[kind], a = (cam.tilt * Math.PI) / 180, half = Math.tan((cam.fov * Math.PI) / 360);
  const span = cam.tall ? [half * cam.ratio, half] : [half, half / cam.ratio];
  gl.uniform3f(u("eye"), cam.eye[0], cam.eye[1], cam.eye[2]);
  gl.uniform3f(u("fwd"), 0, Math.cos(a), Math.sin(a));
  gl.uniform3f(u("up"), 0, -Math.sin(a), Math.cos(a));
  gl.uniform2f(u("span"), span[0], span[1]);

  /** @type {Map<string, Promise<WebGLTexture>>} */
  const cache = new Map();
  const tex = (/** @type {string} */ name) => {
    let p = cache.get(name);
    if (!p) {
      p = load(`${base}${name}.webp`);
      cache.set(name, p);
      p.catch(() => cache.delete(name));
    }
    return p;
  };
  const need = (s = state) => Promise.all([tex(`${s.shape}-${s.stone}-${s.time}-${kind}`), tex(`mirror-${s.time}-${kind}`)]);

  const L = { h: EMPTY, stir: 0, mix: 0, dusk: state.time === "dusk" ? 1 : 0, fin: 1, shape: ORDER.indexOf(state.shape) };
  let was = DRY[state.finish], now = was, crop = [0, 0, 1, 1], busy = Promise.resolve();
  const drops = rings();
  /** @type {{from:number,to:number,start:number,ms:number,set:(v:number)=>void,done:()=>void}[]} */
  let runs = [];
  /** @param {number} from @param {number} to @param {number} ms @param {(v:number)=>void} set */
  const run = (from, to, ms, set) =>
    new Promise((ok) => {
      runs.push({ from, to, start: performance.now(), ms: calm() ? 1 : ms, set, done: () => ok(undefined) });
      tick();
    });
  // Changes are timed here and not by the picture, so they finish even when the pool is off the screen.
  let timer = 0;
  function tick() {
    if (timer) return;
    timer = window.setInterval(() => {
      const ms = performance.now();
      for (const r of runs) {
        const k = Math.min(1, (ms - r.start) / r.ms);
        r.set(r.from + (r.to - r.from) * ease(Math.max(0, k)));
        if (k >= 1) r.done();
      }
      runs = runs.filter((r) => ms - r.start < r.ms);
      lp.wake();
      if (!runs.length) {
        clearInterval(timer);
        timer = 0;
      }
    }, 15);
  }
  function size(/** @type {number} */ scale) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, kind === "p" ? 1.75 : 1.5) * scale;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const r = w / h;
    crop = r > cam.ratio ? [0, (1 - cam.ratio / r) * 0.3, 1, cam.ratio / r] : [(1 - r / cam.ratio) / 2, 0, r / cam.ratio, 1];
  }
  const lp = loop(
    canvas,
    (ms) => {
      gl.uniform4fv(u("crop"), crop);
      gl.uniform1f(u("mixAB"), L.mix);
      gl.uniform1f(u("h"), L.h);
      gl.uniform1f(u("t"), calm() ? 3 : (ms / 1000) % 900);
      gl.uniform1f(u("dusk"), L.dusk);
      gl.uniform1f(u("stir"), L.stir);
      gl.uniform1f(u("fin"), L.fin);
      gl.uniform1f(u("px"), 1 / canvas.height);
      gl.uniform1i(u("shape"), L.shape);
      gl.uniform3fv(u("finish"), now);
      gl.uniform3fv(u("was"), was);
      gl.uniform4fv(u("drop"), drops.read(ms));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    size,
  );
  /** @param {string} what @param {string} value */
  async function change(what, value) {
    const s = /** @type {any} */ (state);
    if (s[what] === value) return;
    s[what] = value;
    if (what === "finish") {
      was = now;
      now = DRY[state.finish];
      L.fin = 0;
      await run(0, 1, 1300, (v) => (L.fin = v));
      return;
    }
    const [p, m] = await need();
    bind(1, p);
    bind(3, m);
    const full = L.h > -1;
    if (what === "shape" && full) {
      await run(L.h, -0.9, 380, (v) => (L.h = v));
      L.shape = ORDER.indexOf(state.shape);
      run(0.7, 0, 1800, (v) => (L.stir = v));
      run(-0.9, FULL, 1400, (v) => (L.h = v));
    } else L.shape = ORDER.indexOf(state.shape);
    const to = state.time === "dusk" ? 1 : 0, from = L.dusk;
    await run(0, 1, what === "time" ? 1500 : 420, (v) => {
      L.mix = v;
      L.dusk = from + (to - from) * v;
    });
    bind(0, p);
    bind(2, m);
    L.mix = 0;
  }
  return {
    L,
    canvas,
    /** Rings where the water was touched. @param {number} cx @param {number} cy */
    touch(cx, cy, s = 1) {
      const b = canvas.getBoundingClientRect(), x = crop[0] + ((cx - b.left) / b.width) * crop[2], y = crop[1] + (1 - (cy - b.top) / b.height) * crop[3];
      const X = (x * 2 - 1) * span[0], Y = (y * 2 - 1) * span[1], dy = Math.cos(a) - Y * Math.sin(a), dz = Math.sin(a) + Y * Math.cos(a);
      if (dz > -0.02) return;
      const k = (cam.eye[2] - L.h) / -dz;
      drops.add(X * k, cam.eye[1] + dy * k, s);
      lp.wake();
    },
    async start() {
      const [p, m] = await need();
      for (const [i, x] of [p, p, m, m].entries()) bind(i, x);
      lp.begin();
    },
    async fill(ms = 6500) {
      run(0.2, 1, ms * 0.3, (v) => (L.stir = v)).then(() => run(1, 0, ms * 0.9, (v) => (L.stir = v)));
      await run(L.h, FULL, ms, (v) => (L.h = v));
    },
    /** One change after another, so quick taps never leave half a pool. @param {string} what @param {string} value */
    set(what, value) {
      busy = busy.then(() => change(what, value)).catch(() => undefined);
      return busy;
    },
    /** Loads the other pictures while nobody is waiting. */
    async warm() {
      for (const s of ORDER) await need({ .../** @type {any} */ (state), shape: s }).catch(() => undefined);
    },
    wake: lp.wake,
  };
}
