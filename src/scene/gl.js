/** Small helpers around WebGL2. */
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** The browser tests run on machines without a graphics chip: a few pictures a second are enough there. */
export const slow = location.search.includes("probe");

/** @param {WebGL2RenderingContext} gl @param {string} vert @param {string} frag */
export function program(gl, vert, frag) {
  const p = /** @type {WebGLProgram} */ (gl.createProgram());
  for (const [type, src] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]])) {
    const s = /** @type {WebGLShader} */ (gl.createShader(type));
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "a");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  /** @type {Record<string, WebGLUniformLocation|null>} */
  const at = {};
  return { p, u: (/** @type {string} */ n) => (at[n] ??= gl.getUniformLocation(p, n)) };
}
/** @param {WebGL2RenderingContext} gl @param {TexImageSource|null} im @param {{w?:number,h?:number,near?:boolean,mips?:boolean,wrap?:boolean}} [o] */
export function texture(gl, im, o = {}) {
  const x = /** @type {WebGLTexture} */ (gl.createTexture());
  gl.activeTexture(gl.TEXTURE15);
  gl.bindTexture(gl.TEXTURE_2D, x);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.w ?? 1, o.h ?? 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (o.mips) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.near ? gl.NEAREST : o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.near ? gl.NEAREST : gl.LINEAR);
  return x;
}
/** @param {string} src */
export async function picture(src) {
  const im = new Image();
  im.src = src;
  await im.decode();
  return im;
}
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
      list.slice(-8).forEach((p, i) => d.set([p.x, p.y, Math.max(0, ms - p.born) / 1000, ms - p.born < 4000 ? p.s : 0], i * 4));
      return d;
    },
  };
}
