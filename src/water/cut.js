import { CUT } from "./cutshader.js";
import { calm, loop, open, rings } from "./gl.js";
import { DRY } from "./pool.js";

/** @param {HTMLCanvasElement} canvas @param {{src:string, finish:keyof typeof DRY}} opt */
export function makeCut(canvas, { src, finish }) {
  const g = open(canvas, CUT);
  if (!g) return null;
  const { gl, u, put, load, bind } = g;
  gl.uniform1i(u("P"), 0);
  gl.uniform1i(u("W"), 1);
  /** What the screen shows: centre on the cut, metres across. */
  const view = { x: 0, z: 0, w: 5, words: 0, band: [0, 0], bandOn: 0 };
  let now = DRY[finish], was = now, fin = 1, since = 0, box = [0, 0, 1, 1];
  const drops = rings();
  const lp = loop(
    canvas,
    (ms) => {
      if (fin < 1) fin = Math.min(1, (ms - since) / (calm() ? 1 : 1200));
      const hh = (view.w * canvas.height) / canvas.width / 2;
      gl.uniform4f(u("view"), view.x, view.z, view.w / 2, hh);
      gl.uniform1f(u("t"), calm() ? 3 : (ms / 1000) % 900);
      gl.uniform1f(u("fin"), fin);
      gl.uniform1f(u("px"), view.w / canvas.width);
      gl.uniform1f(u("words"), view.words);
      gl.uniform2f(u("band"), view.band[0], view.band[1]);
      gl.uniform1f(u("bandOn"), view.bandOn);
      gl.uniform4fv(u("box"), box);
      gl.uniform3fv(u("finish"), now);
      gl.uniform3fv(u("was"), was);
      gl.uniform4fv(u("drop"), drops.read(ms));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    (scale) => {
      const dpr = Math.min(devicePixelRatio || 1, 1.75) * scale;
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
  );
  return {
    view,
    wake: lp.wake,
    /** @param {number} x metres along the cut */
    touch(x) {
      drops.add(x, 0);
      lp.wake();
    },
    /** Puts lines of big letters on the waterline. @param {string[]} lines @param {number} wide metres @param {number} split how many lines stand above the water */
    write(lines, wide, split) {
      const c = document.createElement("canvas"), x = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d")), S = 200, LH = S * 0.96;
      const font = `900 ${S}px Overpass, "Arial Black", sans-serif`;
      x.font = font;
      const W = Math.max(...lines.map((l) => x.measureText(l).width)) + 20;
      c.width = Math.round(Math.min(2048, W));
      const k = c.width / W, H = LH * lines.length + S * 0.25;
      c.height = Math.round(H * k);
      x.scale(k, k);
      x.font = font;
      x.fillStyle = "#fff";
      x.textAlign = "center";
      lines.forEach((l, i) => x.fillText(l, W / 2, LH * (i + 0.86)));
      bind(1, put(c, true));
      const m = wide / W, top = -0.1 + LH * split * m;
      box = [-wide / 2, top - H * m, wide / 2, top];
    },
    /** @param {keyof typeof DRY} f */
    paint(f) {
      if (now === DRY[f]) return;
      was = now;
      now = DRY[f];
      fin = 0;
      since = performance.now();
      lp.wake();
    },
    async start() {
      bind(0, await load(src, true));
      lp.begin();
    },
  };
}
