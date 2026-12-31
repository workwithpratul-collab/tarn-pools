import { VERT } from "./shader.js";
/** A full-window shader and its helpers. @param {HTMLCanvasElement} canvas @param {string} frag */
export function open(canvas, frag) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [type, src] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]])) {
    const s = /** @type {WebGLShader} */ (gl.createShader(type));
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(pr, s);
  }
  gl.bindAttribLocation(pr, 0, "a");
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  /** @type {Record<string, WebGLUniformLocation|null>} */
  const U = {};
  const u = (/** @type {string} */ n) => (U[n] ??= gl.getUniformLocation(pr, n));
  /** @param {TexImageSource} im */
  const put = (im, mips = false) => {
    const x = /** @type {WebGLTexture} */ (gl.createTexture());
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    return x;
  };
  const load = async (/** @type {string} */ src, mips = false) => {
    const im = new Image();
    im.src = src;
    await im.decode();
    return put(im, mips);
  };
  /** @param {number} slot @param {WebGLTexture} x */
  const bind = (slot, x) => {
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, x);
  };
  return { gl, u, put, load, bind };
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Rings left by the last touches. */
export function rings() {
  /** @type {{x:number,y:number,born:number,s:number}[]} */
  const list = [];
  return {
    add(/** @type {number} */ x, /** @type {number} */ y, s = 1) {
      list.push({ x, y, born: performance.now(), s });
      if (list.length > 24) list.splice(0, 12);
    },
    read(/** @type {number} */ ms) {
      const d = new Float32Array(32);
      list.slice(-8).forEach((p, i) => d.set([p.x, p.y, (ms - p.born) / 1000, (ms - p.born) / 1000 < 4 ? p.s : 0], i * 4));
      return d;
    },
  };
}
/** Draws only while the picture is on the screen, and asks for fewer pixels when the phone falls behind.
 * @param {HTMLCanvasElement} canvas @param {(ms:number)=>void} draw @param {(scale:number)=>void} size */
export function loop(canvas, draw, size) {
  let on = false, ready = false, raf = 0, last = 0, slow = 0, scale = 1;
  const frame = (/** @type {number} */ ms) => {
    raf = 0;
    const gap = ms - last;
    last = ms;
    if (gap > 34 && gap < 400) slow++;
    else slow = Math.max(0, slow - 0.5);
    if (slow > 24 && scale > 0.5 && !fixed) {
      scale *= 0.8;
      slow = 0;
      size(scale);
    }
    draw(ms);
    if (!on || still) return;
    // the browser tests run on machines without a graphics chip: a few pictures a second are enough there
    if (fixed) raf = window.setTimeout(() => requestAnimationFrame(frame), 250);
    else raf = requestAnimationFrame(frame);
  };
  const still = calm(), fixed = location.search.includes("probe");
  const wake = () => {
    if (on && ready && !raf) raf = requestAnimationFrame(frame);
  };
  new ResizeObserver(() => {
    size(scale);
    wake();
  }).observe(canvas);
  new IntersectionObserver((e) => {
    on = e[e.length - 1].isIntersecting;
    wake();
  }).observe(canvas);
  return {
    wake,
    begin() {
      ready = true;
      size(scale);
      on = true;
      wake();
    },
  };
}
