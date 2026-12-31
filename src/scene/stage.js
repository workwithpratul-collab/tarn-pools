import { RATIO, between, look, view } from "./cams.js";
import { calm, picture, program, rings, slow, texture } from "./gl.js";
import { CAUSTIC, FRAG, VERT, WARP_F, WARP_V } from "./shader.js";

/** @typedef {import("../domain/pool.js").Pool} Pool */
/** @typedef {{key:string, stop:string, view:import("./cams.js").View, color:WebGLTexture, depth:WebGLTexture}} Plate */
export const FULL = -0.1;
export const EMPTY = -2.6;
/** The color of each finish when it is dry. */
export const DRY = { white: [0.8, 0.79, 0.76], sand: [0.6, 0.53, 0.38], blue: [0.24, 0.45, 0.58], dark: [0.1, 0.115, 0.12] };
export const STONE = { cream: [0.6, 0.53, 0.43], grey: [0.2, 0.21, 0.22] };
const ORDER = ["long", "spa", "free"];
const ease = (/** @type {number} */ x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const ZOOM = 0.955; // a little of every picture is kept outside the window, so the view can lean without showing an edge

/** @param {HTMLCanvasElement} canvas @param {{base:string, kind:"d"|"p", pool:Pool, stop?:string}} opt */
export function makeStage(canvas, { base, kind, pool, stop = "arrive" }) {
  const got = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!got) return null;
  const gl = got;
  const warp = program(gl, WARP_V, WARP_F), water = program(gl, VERT, FRAG), threads = program(gl, VERT, CAUSTIC);
  if (!warp || !water || !threads) return null;
  const vao = gl.createVertexArray(), none = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const grid = kind === "p" ? [150, 300] : [320, 180];
  gl.useProgram(water.p);
  ["A", "B", "DA", "DB", "ED", "EN", "EZ", "EZN"].forEach((n, i) => gl.uniform1i(water.u(n), i));
  gl.uniform1i(water.u("W"), 10);
  const TILE = kind === "p" ? 192 : 288, tile = texture(gl, null, { w: TILE, h: TILE, wrap: true }), tileFb = gl.createFramebuffer();
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, tileFb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tile, 0);
  gl.useProgram(warp.p);
  gl.uniform1i(warp.u("C"), 8);
  gl.uniform1i(warp.u("Z"), 9);
  gl.uniform2i(warp.u("grid"), grid[0], grid[1]);

  /** @type {Map<string, Promise<WebGLTexture>>} */
  const cache = new Map();
  /** @param {string} name @param {Parameters<typeof texture>[2]} [o] */
  const tex = (name, o) => {
    let p = cache.get(name);
    if (!p) {
      p = picture(`${base}${name}.webp`).then((im) => texture(gl, im, o));
      cache.set(name, p);
      p.catch(() => cache.delete(name));
    }
    return p;
  };
  /** @param {string} s @param {Pool} [p] @returns {Promise<Plate>} */
  async function plate(s, p = pool) {
    const key = `${s}-${p.shape}-${p.stone}-${kind}`, [color, depth] = await Promise.all([tex(key, { mips: true }), tex(`z-${s}-${kind}`)]);
    return { key, stop: s, view: view(s, kind), color, depth };
  }

  /* ---------- everything that moves */
  const L = { h: EMPTY, stir: 0, dusk: stop === "night" ? 1 : 0, fin: 1, s: 0, wipe: 0, lens: 0, fence: 0, shut: 0, warm: 0, pit: 0, lit: -1, leanX: 0, leanY: 0 };
  let shape = ORDER.indexOf(pool.shape), shapeB = shape, stop_ = stop, now = DRY[pool.finish], was = now;
  /** @type {Plate|null} */ let A = null;
  /** @type {Plate|null} */ let B = null;
  let cam = view(stop, kind), aimX = 0, aimY = 0, crop = [0, 0, 1, 1];
  /** @type {{view:import("./cams.js").View, photo:WebGLTexture, ratio:number, on:boolean}|null} */ let own = null;
  const drops = rings();
  let busy = Promise.resolve();
  /** @type {{key:string, from:number, to:number, start:number, ms:number, curve:(x:number)=>number, done:()=>void}[]} */
  let runs = [];
  let timer = 0;
  /** @param {keyof typeof L} key @param {number} to @param {number} ms @param {(x:number)=>number} [curve] */
  const run = (key, to, ms, curve = ease) =>
    new Promise((ok) => {
      runs.filter((r) => r.key === key).forEach((r) => r.done());
      runs = runs.filter((r) => r.key !== key);
      runs.push({ key, from: L[key], to, start: performance.now(), ms: calm() ? 1 : ms, curve, done: () => ok(undefined) });
      if (!timer) timer = window.setInterval(step, 12);
    });
  // Changes are timed here and not by the picture, so they finish even when the window is hidden.
  function step(ms = performance.now()) {
    for (const r of runs) {
      const k = Math.min(1, Math.max(0, (ms - r.start) / r.ms));
      L[/** @type {keyof typeof L} */ (r.key)] = r.from + (r.to - r.from) * r.curve(k);
      if (k >= 1) r.done();
    }
    runs = runs.filter((r) => ms - r.start < r.ms);
    wake();
    if (!runs.length) {
      clearInterval(timer);
      timer = 0;
    }
  }

  /* ---------- drawing */
  /** @type {{fb:WebGLFramebuffer, c:WebGLTexture, d:WebGLTexture, z:WebGLRenderbuffer}[]} */
  let layers = [];
  let scale = 1;
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = slow ? 0.5 : Math.min(devicePixelRatio || 1, kind === "p" ? 1.6 : 1.5) * scale, W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr));
    if (W !== canvas.width || H !== canvas.height || !layers.length) {
      canvas.width = W;
      canvas.height = H;
      for (const l of layers) {
        gl.deleteFramebuffer(l.fb);
        gl.deleteTexture(l.c);
        gl.deleteTexture(l.d);
        gl.deleteRenderbuffer(l.z);
      }
      layers = [0, 1].map(() => {
        const fb = /** @type {WebGLFramebuffer} */ (gl.createFramebuffer()), c = texture(gl, null, { w: W, h: H }), d = texture(gl, null, { w: W, h: H, near: true }), z = /** @type {WebGLRenderbuffer} */ (gl.createRenderbuffer());
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, d, 0);
        gl.bindRenderbuffer(gl.RENDERBUFFER, z);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        return { fb, c, d, z };
      });
    }
    const r = w / h, full = own?.on ? own.ratio : RATIO[kind], z = own?.on ? 1 : ZOOM;
    if (own?.on) {
      // a photo is shown whole, so its corners can be tapped
      const k = r / full;
      crop = k > 1 ? [(1 - k) / 2, 0, k, 1] : [0, (1 - 1 / k) / 2, 1, 1 / k];
    } else crop = r > full ? [(1 - z) / 2, (1 - (z * full) / r) * 0.42, z, (z * full) / r] : [(1 - (z * r) / full) / 2, (1 - z) / 2, (z * r) / full, z];
  }
  const bind = (/** @type {number} */ i, /** @type {WebGLTexture|null} */ x) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, x);
  };
  /** @param {Plate} p @param {number} i @param {import("./cams.js").View} c @param {number} t @param {number} far how far the camera is from this picture's own place, 0 to 1 */
  function lay(p, i, c, t, far) {
    const w = /** @type {NonNullable<typeof warp>} */ (warp), l = layers[i], v = p.view;
    gl.bindFramebuffer(gl.FRAMEBUFFER, l.fb);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.frontFace(gl.CW);
    bind(8, p.color);
    bind(9, p.depth);
    gl.uniform3fv(w.u("pe"), v.eye);
    gl.uniform3fv(w.u("pf"), v.fwd);
    gl.uniform3fv(w.u("pr"), v.right);
    gl.uniform3fv(w.u("pu"), v.up);
    gl.uniform2fv(w.u("ps"), v.span);
    gl.uniform3fv(w.u("eye"), c.eye);
    gl.uniform3fv(w.u("fwd"), c.fwd);
    gl.uniform3fv(w.u("right"), c.right);
    gl.uniform3fv(w.u("up"), c.up);
    gl.uniform2fv(w.u("span"), c.span);
    gl.uniform4fv(w.u("crop"), crop);
    gl.uniform1f(w.u("t"), t);
    const gap = Math.min(1, far / 0.3);
    gl.uniform1f(w.u("gap"), gap * gap * (3 - 2 * gap));
    for (const strict of far > 0 ? [0, 1] : [1]) {
      gl.uniform1f(w.u("strict"), strict);
      if (strict) {
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.CULL_FACE); // a wall seen from behind is not in the picture
      } else gl.disable(gl.CULL_FACE);
      gl.drawArrays(gl.TRIANGLES, 0, grid[0] * grid[1] * 6);
    }
  }
  function draw(/** @type {number} */ ms) {
    if (!A || !layers.length || !warp || !water || !threads) return;
    const t = calm() ? 3 : (ms / 1000) % 900, going = Boolean(B) && !L.wipe, two = Boolean(B);
    L.leanX += (aimX - L.leanX) * 0.05;
    L.leanY += (aimY - L.leanY) * 0.05;
    const from = own?.on ? own.view : A.view, c0 = B && going ? between(from, B.view, L.s) : from, lean = own?.on || calm() ? 0 : 1;
    const eye = c0.eye.map((x, i) => x + c0.right[i] * L.leanX * 0.10 * lean + c0.up[i] * L.leanY * 0.035 * lean);
    cam = look(eye, c0.fwd.map((x, i) => x - (c0.right[i] * L.leanX * 0.10 + c0.up[i] * L.leanY * 0.035) * lean / 11), c0.span);
    if (own?.on) cam = own.view;
    if (!own?.on) {
      gl.bindVertexArray(none);
      gl.useProgram(warp.p);
      gl.viewport(0, 0, canvas.width, canvas.height);
      lay(A, 0, cam, t, going ? L.s : 0);
      if (B) lay(B, 1, cam, t, going ? 1 - L.s : 0);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, tileFb);
    gl.viewport(0, 0, TILE, TILE);
    gl.useProgram(threads.p);
    gl.uniform1f(threads.u("t"), t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    bind(10, tile);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(vao);
    gl.useProgram(water.p);
    const u = water.u;
    bind(0, own?.on ? own.photo : layers[0].c);
    bind(1, layers[1].c);
    bind(2, layers[0].d);
    bind(3, layers[1].d);
    gl.uniform1i(u("two"), two && !own?.on ? 1 : 0);
    gl.uniform4fv(u("crop"), crop);
    gl.uniform3fv(u("eye"), cam.eye);
    gl.uniform3fv(u("fwd"), cam.fwd);
    gl.uniform3fv(u("right"), cam.right);
    gl.uniform3fv(u("up"), cam.up);
    gl.uniform2fv(u("span"), cam.span);
    gl.uniform1f(u("s"), L.s);
    gl.uniform1f(u("wipe"), L.wipe);
    gl.uniform1f(u("h"), L.h);
    gl.uniform1f(u("t"), t);
    gl.uniform1f(u("dusk"), L.dusk);
    gl.uniform1f(u("lamp"), 1);
    gl.uniform1f(u("stir"), L.stir);
    gl.uniform1f(u("fin"), L.fin);
    gl.uniform1f(u("lens"), own?.on ? 0 : L.lens);
    gl.uniform1f(u("fenceUp"), own?.on ? 0 : L.fence);
    gl.uniform1f(u("shut"), L.shut);
    gl.uniform1f(u("warm"), L.warm);
    gl.uniform1f(u("pit"), L.pit);
    gl.uniform1f(u("lit5"), L.lit);
    gl.uniform1f(u("yard"), own?.on ? 1 : 0);
    gl.uniform1f(u("px"), (cam.span[1] * crop[3] * 2) / canvas.height);
    gl.uniform1i(u("shape"), shape);
    gl.uniform1i(u("shapeB"), shapeB);
    gl.uniform3fv(u("finish"), now);
    gl.uniform3fv(u("was"), was);
    gl.uniform3fv(u("stone"), STONE[pool.stone]);
    gl.uniform4fv(u("drop"), drops.read(ms));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------- the loop: draws only while the picture is seen, and asks for fewer pixels as soon as it falls behind */
  let raf = 0, last = 0, late = 0, seen = true, ready = false;
  function frame(/** @type {number} */ ms) {
    raf = 0;
    const gap = ms - last;
    last = ms;
    if (gap < 400 && !slow) {
      late = Math.max(0, late + (gap > 21 ? 1 : -0.35));
      if (late > 6 && scale > 0.45) {
        scale *= gap > 34 ? 0.72 : 0.86;
        late = 0;
        size();
      }
    }
    draw(ms);
    if (!seen || (calm() && !runs.length)) return;
    if (slow) raf = window.setTimeout(() => requestAnimationFrame(frame), 220);
    else raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (seen && ready && !raf) raf = requestAnimationFrame(frame);
  }
  new ResizeObserver(() => {
    size();
    wake();
  }).observe(canvas);
  new IntersectionObserver((e) => {
    seen = e[e.length - 1].isIntersecting;
    wake();
  }).observe(canvas);

  /** One change after another, so quick taps never leave half a pool. @template T @param {() => Promise<T>} job */
  const queue = (job) => {
    const p = busy.then(job);
    busy = p.then(() => undefined, () => undefined);
    return p;
  };
  const LENS = { d: 0.46, p: 0.47 };
  const api = {
    L,
    canvas,
    get stop() { return stop_; },
    get still() { return !B && !runs.length; },
    async start() {
      size();
      const [a, ed, en, ez, ezn] = await Promise.all([plate(stop_), tex("env-day", { mips: true, wrap: true }), stop_ === "night" ? tex("env-night", { mips: true, wrap: true }) : tex("env-day", { mips: true, wrap: true }), tex("z-env-day", { wrap: true }), stop_ === "night" ? tex("z-env-night", { wrap: true }) : tex("z-env-day", { wrap: true })]);
      A = a;
      [ed, en, ez, ezn].forEach((x, i) => bind(4 + i, x));
      ready = true;
      wake();
      tex("env-night", { mips: true, wrap: true }).then(async (x) => {
        const z = await tex("z-env-night", { wrap: true });
        bind(5, x);
        bind(7, z);
      }).catch(() => undefined);
    },
    /** @param {number} ms */
    async fill(ms) {
      if (L.h >= FULL - 0.001) return;
      if (ms > 400) run("stir", 1, ms * 0.3).then(() => run("stir", 0, ms * 0.9));
      await run("h", FULL, ms, (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2));
    },
    /** The camera walks to another place in the same yard. @param {string} to */
    go(to) {
      return queue(async () => {
        if (to === stop_) return;
        const b = await plate(to);
        await api.fill(L.h < -1 ? 500 : 200);
        if (own?.on) {
          own.on = false;
          size();
        }
        B = b;
        L.s = 0;
        const ms = 1750, night = to === "night";
        run("dusk", night ? 1 : 0, ms);
        if (stop_ === "water") {
          if (L.pit) await api.floor(-1);
          run("lens", 0, 380);
        }
        const walk = run("s", 1, ms);
        if (to === "water") setTimeout(() => run("lens", LENS[kind], calm() ? 1 : 900), calm() ? 0 : ms * 0.62);
        await walk;
        A = b;
        B = null;
        L.s = 0;
        stop_ = to;
        api.ahead();
      });
    },
    /** @param {"shape"|"stone"|"finish"} what @param {string} value */
    set(what, value) {
      return queue(async () => {
        /** @type {any} */ (pool)[what] = value;
        if (what === "finish") {
          was = now;
          now = DRY[pool.finish];
          L.fin = 0;
          await run("fin", 1, 1400);
          return;
        }
        if (own?.on) {
          shape = shapeB = ORDER.indexOf(pool.shape);
          A = await plate(stop_);
          return wake();
        }
        const b = await plate(stop_);
        shapeB = ORDER.indexOf(pool.shape);
        L.s = 0;
        L.wipe = 1;
        B = b;
        if (what === "shape") run("stir", 0.35, 500).then(() => run("stir", 0, 1400));
        await run("s", 1, 1300, (x) => x);
        A = b;
        B = null;
        L.s = 0;
        L.wipe = 0;
        shape = shapeB;
      });
    },
    /** What is standing in the yard. @param {string[]} extras @param {string} [changed] */
    extras(extras, changed = "") {
      const has = (/** @type {string} */ e) => extras.includes(e);
      run("fence", has("fence") ? 1 : 0, changed ? 1100 : 1);
      run("warm", has("heat") ? 1 : 0, changed ? 1600 : 1);
      if (changed === "cover" && has("cover")) return run("shut", 1, 2400).then(() => new Promise((r) => setTimeout(r, calm() ? 600 : 1100))).then(() => run("shut", 0, 2400));
      if (changed === "cover") return run("shut", 0, 600);
    },
    /** Opens the pool floor and lights one of its five layers. -1 closes it. @param {number} i */
    floor(i) {
      if (i >= 0) L.lit = i;
      run("lens", i >= 0 ? 1.2 : LENS[kind], 1200);
      return run("pit", i >= 0 ? 1 : 0, 1300);
    },
    /** Puts the pool into a photo. @param {TexImageSource} photo @param {number} ratio @param {import("./cams.js").View} v */
    place(photo, ratio, v) {
      return queue(async () => {
        if (own) gl.deleteTexture(own.photo);
        own = { photo: texture(gl, photo, {}), ratio, view: v, on: true };
        L.lens = 0;
        L.h = FULL;
        L.dusk = 0;
        size();
        wake();
      });
    },
    /** The picture as it is now, small enough to keep. @param {number} w */
    snap(w) {
      draw(performance.now());
      const c = document.createElement("canvas"), x = Math.max(0, -crop[0] / crop[2]), y = Math.max(0, -crop[1] / crop[3]), W = canvas.width * (1 - 2 * x), H = canvas.height * (1 - 2 * y);
      c.width = Math.min(w, Math.round(W));
      c.height = Math.round((c.width * H) / W);
      c.getContext("2d")?.drawImage(canvas, canvas.width * x, canvas.height * y, W, H, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.8);
    },
    /** Back out of the photo into our own yard. */
    leave() {
      if (!own?.on) return;
      own.on = false;
      size();
      wake();
    },
    /** Loads the places beside this one before anybody asks. */
    ahead() {
      const list = ["arrive", "stone", "water", "yours", "night"], i = list.indexOf(stop_);
      for (const s of [list[i + 1], list[i - 1]]) if (s) plate(s).catch(() => undefined);
      if (stop_ === "arrive" || stop_ === "stone") for (const s of ORDER) plate("stone", { ...pool, shape: /** @type {any} */ (s) }).catch(() => undefined);
    },
    /** Rings where the water was touched. @param {number} cx @param {number} cy */
    touch(cx, cy, s = 1) {
      const b = canvas.getBoundingClientRect(), x = (crop[0] + ((cx - b.left) / b.width) * crop[2]) * 2 - 1, y = (crop[1] + (1 - (cy - b.top) / b.height) * crop[3]) * 2 - 1;
      const d = cam.fwd.map((f, i) => f + cam.right[i] * x * cam.span[0] + cam.up[i] * y * cam.span[1]), k = (L.h - cam.eye[2]) / d[2];
      if (k <= 0 || k > 60) return;
      drops.add(cam.eye[0] + d[0] * k, cam.eye[1] + d[1] * k, s);
      wake();
    },
    /** Holds the camera part of the way to another place, to look at the walk itself. @param {string} to @param {number} t */
    async peek(to, t) {
      B = await plate(to);
      L.s = t;
      wake();
    },
    /** The view leans a little with the pointer or the phone. */
    lean(/** @type {number} */ x, /** @type {number} */ y) {
      aimX = Math.max(-1, Math.min(1, x));
      aimY = Math.max(-1, Math.min(1, y));
    },
    wake,
  };
  return api;
}
