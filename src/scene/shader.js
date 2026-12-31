// Two steps for every picture. First the finished photographs are laid over their own depth, so the camera can really
// move between them. Then the water, the glass fence, the cover and the steam are worked out for every pixel on top.
export const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

export const WARP_V = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D Z; uniform ivec2 grid;
uniform vec3 pe, pf, pr, pu, eye, fwd, right, up; uniform vec2 ps, span; uniform vec4 crop; uniform float strict;
out vec3 h; out float edge; out float far_;
float iz(ivec2 q){ ivec2 s = textureSize(Z, 0); vec2 c = texelFetch(Z, clamp(ivec2(vec2(q) / vec2(grid) * vec2(s - 1) + .5), ivec2(0), s - 1), 0).rg; return max((c.r * 65280. + c.g * 255.) / 65535., .0012); }
void main(){
  int i = gl_VertexID / 6, k = gl_VertexID % 6; ivec2 c = ivec2(i % grid.x, i / grid.x) + ivec2(k == 1 || k == 2 || k == 4 ? 1 : 0, k == 2 || k == 4 || k == 5 ? 1 : 0);
  float q = iz(c), z = .9 / q; vec2 g = vec2(c) / vec2(grid); g.y = 1. - g.y; if (strict < .5) g += step(1., g) * .6 - step(g, vec2(0.)) * .6; // the loose copy reaches past the frame, so no corner is ever empty
  edge = max(abs(iz(c + ivec2(1, 0)) + iz(c - ivec2(1, 0)) - 2. * q), abs(iz(c + ivec2(0, 1)) + iz(c - ivec2(0, 1)) - 2. * q)) / q;
  vec3 P = pe + (pf + pr * (g.x * 2. - 1.) * ps.x + pu * (g.y * 2. - 1.) * ps.y) * z - eye;
  float w = dot(P, fwd); vec2 n = vec2(dot(P, right), dot(P, up)) / span;
  h = vec3(g * z, z); far_ = w;
  vec2 u = ((n + w) * .5 - crop.xy * w) / crop.zw * 2. - w;
  gl_Position = vec4(u, w - .1, w);
}`;

export const WARP_F = `#version 300 es
precision highp float;
in vec3 h; in float edge; in float far_; uniform sampler2D C, Z; uniform float gap, t, strict; 
layout(location = 0) out vec4 o; layout(location = 1) out vec4 d;
void main(){
  vec2 g = clamp(h.xy / h.z, 0., 1.); vec2 rim = smoothstep(vec2(0.), vec2(.09), min(g, 1. - g));
  vec2 q = vec2(g.x, 1. - g.y); float leaf = texture(Z, q).b, torn = smoothstep(.05, .16, edge * (1. - leaf * .3)) * gap; if (strict > .5 && torn > .5) discard;
  vec2 s = vec2(sin(t * 1.1 + q.x * 31. + q.y * 17.) + .6 * sin(t * 2.3 + q.x * 67.), sin(t * 1.4 + q.y * 43. + q.x * 23.)) * leaf * .0008;
  o = vec4(strict > .5 ? texture(C, q + s).rgb : textureLod(C, q, 4.6).rgb, strict > .5 ? mix(1., .02 + .98 * rim.x * rim.y, gap) : .0045);
  float iz = clamp(.9 / far_, 0., 1.) * 255.; d = vec4(floor(iz) / 255., fract(iz), 0., 1.);
}`;

export const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D W; uniform sampler2D A, B, DA, DB, ED, EN, EZ, EZN;   // the two pictures and their depth; what the water mirrors by day and evening
uniform float pit, lit5; uniform float s, wipe, h, t, dusk, stir, px, lens, fenceUp, shut, warm, yard, lamp; uniform int two;
uniform vec4 crop; uniform vec3 eye, fwd, right, up, finish, was; uniform vec2 span, still_;
uniform int shape, shapeB; uniform float fin; uniform vec4 drop[8]; uniform vec3 stone;
int S;
const vec3 SUN = vec3(.8138, -.2029, .5446);
const vec3 ABS = vec3(.245, .050, .034);
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .5 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .2; }
float rbox(vec2 p, vec2 c, vec2 b, float r){ vec2 d = abs(p - c) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float sm(float a, float b, float k){ float q = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, q) - k * q * (1. - q); }
float sdf(vec2 p){
  if (S == 2) return sm(length(vec2(p.x + .35, (p.y - 7.6) * .86)) - 2.75, length(vec2((p.x - .75) * .8, p.y - 13.2)) - 3.05, 1.6);
  float d = rbox(p, vec2(0., 10.5), vec2(2.35, 6.1), .12);
  return S == 1 ? min(d, rbox(p, vec2(3.3, 14.3), vec2(1.7, 2.3), .12)) : d;
}
float deep0(vec2 p){
  if (S == 1 && p.x > 1.62 && p.y > 12.) return .5;
  float d = 1.07 + clamp((12.4 - p.y) / 5.2, 0., 1.) * 1.37, e = (S == 2 ? 16.2 : 16.6) - p.y;
  if (e < 1.6) d = min(d, e < .75 ? .28 : e < 1.1 ? .56 : e < 1.45 ? .82 : 1.07);
  return d;
}
const vec2 PIT = vec2(.50, 8.75);
float strip(vec2 p){ vec2 q = abs(p - PIT); return pit > .001 && q.x < 1.7 && q.y < 1.1 ? floor((p.x - PIT.x + 1.7) / .68) : -1.; }
float deep(vec2 p){
  float k = strip(p); if (k > 0.) return deep0(p) + .13 * k * pit;
  return deep0(p);
}
vec4 land(vec3 a, vec3 d){
  float k = 0., last = 0., wall = 0., f = max(length(d.xy), 1e-4);
  for (int i = 0; i < 48; i++){
    vec3 p = a + d * k; float w = -sdf(p.xy), g = p.z + deep(p.xy);
    if (w < .004) { wall = 1.; break; }
    if (g < .004) { if (g < -.012) { float lo = last, hi = k; for (int j = 0; j < 7; j++){ float m = (lo + hi) * .5; vec3 e = a + d * m; if (e.z + deep(e.xy) < 0.) hi = m; else lo = m; } k = lo; } break; }
    float go = min(w / f, g / max(-d.z + .27 * max(d.y, 0.), 1e-3) * .85 + .002);
    if (d.y > 1e-4) { float e = (S == 2 ? 16.2 : 16.6) - p.y; for (int j = 0; j < 4; j++){ float at = j == 0 ? 1.6 : j == 1 ? 1.45 : j == 2 ? 1.1 : .75; if (e > at) { go = min(go, (e - at) / d.y + .004); break; } } if (S == 1 && p.y < 12.) go = min(go, (12. - p.y) / d.y + .004); }
    if (S == 1 && d.x > 1e-4 && p.x < 1.62) go = min(go, (1.62 - p.x) / d.x + .004);
    last = k; k += max(go, .006);
  }
  return vec4(a + d * k, wall);
}
float web(vec2 p){ // the tile below, bent a little so nobody sees it repeat
  return texture(W, (p + .35 * vec2(noise(p * .7 + t * .10), noise(p * .7 - t * .09 + 5.))) * .24669).r * 2.2;
}
float light_(vec2 p, float down){ return web(p) * .62 + web(p * 1.37 + 11.) * .38 * smoothstep(.2, 1.4, down); }
vec2 slope(vec2 p){
  vec2 g = vec2(0.), w = p + .5 * vec2(noise(p * .9 + t * .2), noise(p * .9 - t * .17 + 9.)); float calm = .35 + .9 * noise(p * .35 + t * .06), k = (.42 + stir * 3.2) * calm;
  vec4 d1 = vec4(.86, .5, -.42, .91), d2 = vec4(.97, -.24, .2, .98), d3 = vec4(-.78, -.62, .5, -.86);
  g += d1.xy * cos(dot(w, d1.xy) * 4.6 + t * 1.5) * .010; g += d1.zw * cos(dot(w, d1.zw) * 7.3 - t * 1.9) * .009;
  g += d2.xy * cos(dot(w, d2.xy) * 12.7 + t * 2.7) * .0075; g += d2.zw * cos(dot(w, d2.zw) * 19.1 - t * 3.5) * .006;
  g += d3.xy * cos(dot(w, d3.xy) * 29. + t * 4.7) * .0045; g += d3.zw * cos(dot(w, d3.zw) * 41. - t * 6.1) * .003; g *= k;
  for (int i = 0; i < 8; i++){ if (drop[i].w <= 0.) continue; vec2 d = p - drop[i].xy; float r = length(d) + 1e-3, e = r - drop[i].z * 1.15; g += d / r * sin(e * 21.) * exp(-e * e * 16.) * exp(-drop[i].z * 1.1) * drop[i].w * .24; }
  return g;
}
vec3 tone(vec3 c){ float p = max(c.r, max(c.g, c.b)), q = p < .72 ? p : 1. - .0784 / (p - .44); c *= q / max(p, 1e-5); float g = 1. - 1. / (.12 * (p - q) + 1.); return mix(c, vec3(q), g); }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float un(vec4 c){ return .9 / max(c.r + c.g / 255., .0008); }
vec2 sky(vec3 r){ return vec2(.5 + atan(r.x, r.y) / 6.28318, 1. - asin(clamp(r.z, 0., 1.)) / 1.5708); }
float envD(vec2 q){ return 3. / max(mix(texture(EZ, q).r, texture(EZN, q).r, step(.5, dusk)), .03); }
vec3 envAt(vec3 p, vec3 r){ // finds the real place the mirror line meets, so the house stands where it should in the water
  vec3 c = p - vec3(0., 10.5, .3); float k = 16.; r.z = max(r.z, .004); vec2 q = vec2(0.);
  for (int i = 0; i < 4; i++){ vec3 w = c + r * k; float l = length(w); q = sky(w / l); k = max(k + (envD(q) - l) * .8, .3); }
  q = clamp(q, .001, .998); return lin(mix(textureLod(ED, q, yard > .5 ? 6. : .6).rgb, textureLod(EN, q, .6).rgb, dusk));
}
vec3 mosaic(vec3 p, vec2 n, float dist){ vec2 q = vec2(abs(n.x) > abs(n.y) ? p.y : p.x, p.z) / .05; vec2 i = floor(q), f = abs(fract(q) - .5); vec3 c = mix(vec3(.10, .23, .27), vec3(.25, .42, .43), hash(i)); float w = clamp(dist * px * 26., .03, .5); return mix(c, vec3(.52, .52, .47), smoothstep(.5 - w - .02, .5, max(f.x, f.y)) * .7 * (1. - smoothstep(4., 9., dist)) ); }
vec2 nrm(vec2 p){ vec2 e = vec2(.01, 0.); return normalize(vec2(sdf(p + e.xy) - sdf(p - e.xy), sdf(p + e.yx) - sdf(p - e.yx)) + 1e-5); }
vec3 lit(vec4 q, vec3 n, float hh){
  float down = max(hh - q.z, 0.); vec3 L = normalize(vec3(SUN.xy / 1.33, sqrt(1. - dot(SUN.xy, SUN.xy) / 1.77)));
  vec2 e = q.xy + L.xy / L.z * down; float sun = smoothstep(.0, .10, -sdf(e)) * (q.w > .5 ? clamp(dot(n, L), 0., 1.) * 1.2 : L.z);
  float edge = clamp(-sdf(q.xy) * .8 + .35, 0., 1.), open = q.w > .5 ? .62 : .60 + .4 * edge;
  vec3 day = vec3(1.22, 1.10, .92) * sun * (.56 + light_(e * .92, down) * (.30 + .72 * smoothstep(0., .9, down))) * exp(-ABS * down / L.z) + vec3(.36, .42, .48) * open * exp(-ABS * down * 1.2);
  vec3 eve = vec3(.020, .032, .060) * open;
  for (int i = 0; i < 4; i++){ vec3 l = vec3(i % 2 == 0 ? -2.3 : 2.3, i < 2 ? 7.2 : 12.6, -.62); if (S == 2) l.x *= i < 2 ? 1. : 1.25; vec3 d = l - q.xyz; float r2 = dot(d, d); eve += vec3(.80, 1., .90) * 1.7 * lamp / (r2 + .55) * (.45 + .55 * max(dot(n, d / sqrt(r2)), 0.)) * exp(-ABS * sqrt(r2) * .8) * (.84 + .22 * web(q.xy)); }
  return mix(day, eve, dusk);
}
vec3 surf(vec4 q, vec3 tint, float dist){ if (q.w > .5 && q.z > -.19) return mosaic(q.xyz, nrm(q.xy), dist); if (pit > .001 && q.w < .5){ float k = strip(q.xy); if (k > -.5){ vec2 p = q.xy; vec3 c = tint;
    if (k > 3.5) { vec2 g = p * 26., i = floor(g); float m = 9., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++){ vec2 n = i + vec2(x, y); float l = length(n + .5 + (vec2(hash(n), hash(n + 9.)) - .5) * .8 - g); if (l < m) { m = l; id = hash(n + 3.); } } c = mix(vec3(.38, .35, .30), vec3(.70, .66, .58), id) * (1.05 - m); }
    else if (k > 2.5) { c = vec3(.30, .25, .19) * (.8 + .4 * fbm(p * 30.)); float x = fract(p.x / .3) * .3 - .15, r = .045; if (abs(x) < r) c = vec3(.86, .87, .85) * (.35 + .8 * sqrt(1. - x * x / r / r)); }
    else if (k > 1.5) { c = vec3(.16, .15, .14) * (.8 + .4 * noise(p * 50.)); vec2 g = abs(fract(p / .2) * .2 - .1); float r = .013; if (min(g.x, g.y) < r) c = vec3(.50, .33, .22) * (.5 + .8 * (1. - min(g.x, g.y) / r)); }
    else if (k > .5) c = vec3(.46, .46, .44) * (.72 + .5 * fbm(p * 16.));
    float e = fract((p.x - PIT.x + 1.7) / .68); c *= smoothstep(0., .03, e) * smoothstep(1., .97, e); return mix(tint, c * (lit5 > -.5 && abs(k - lit5) > .5 ? .55 : 1.25), pit); } }
  return tint * (.94 + .12 * noise(q.xy * 60. + q.z * 40.)); }
vec3 wn(vec4 q){ return q.w > .5 ? vec3(-nrm(q.xy), 0.) : vec3(0., 0., 1.); }
vec3 fog_(vec3 tint){ return mix(vec3(.045, .205, .290), vec3(.012, .10, .13), dusk) * (.35 + dot(tint, vec3(.33))) * 1.05; }
vec3 under(vec3 d, vec3 tint){ // the camera has its nose under the water
  d = normalize(vec3(d.xy, d.z * .8 + .10 - .62 * pit)); vec3 p = vec3(eye.xy, h - .22); vec3 fogc = fog_(tint); float path = 0.; vec3 c; vec4 q;
  float kt = d.z > 1e-4 ? (h - p.z) / d.z : 1e6; q = land(p, d);
  if (distance(q.xyz, p) > kt){
    vec3 a = p + d * kt; vec2 g = slope(a.xy) * 1.6; vec3 n = normalize(vec3(g, -1.)); vec3 r = refract(d, n, 1.33); path = kt; vec3 m = reflect(d, n); m.z = min(m.z, -.02); vec4 w = land(a - vec3(0., 0., .004), m); float l = distance(a, w.xyz);
    vec3 back = surf(w, tint, path + l) * lit(w, wn(w), h) * exp(-ABS * l) + fogc * (1. - exp(-l * .16)); float ci = max(dot(d, -n), 0.);
    float f = dot(r, r) < .01 ? 1. : .02 + .98 * pow(1. - sqrt(max(1. - 1.77 * (1. - ci * ci), 0.)), 4.); c = mix(dot(r, r) < .01 ? back : envAt(a, normalize(r)), back, f);
  } else { path = distance(q.xyz, p); c = surf(q, tint, path) * lit(q, wn(q), h); }
  c = c * exp(-ABS * path) + fogc * (1. - exp(-path * .15));
  vec3 L = normalize(vec3(SUN.xy / 1.33, .78)); float ray = 0., len = min(path, 9.); // shafts of light
  for (int i = 0; i < 8; i++){ vec3 w = p + d * len * (float(i) + .3 + .5 * hash(v * 991.)) / 8.; vec2 e = w.xy + L.xy / L.z * (h - w.z); ray += smoothstep(.25, 1.1, texture(W, e * .1357).r * 2.2) * step(sdf(e), 0.) * exp(-(h - w.z) * .5); }
  c += vec3(.55, .95, .95) * ray / 8. * len * .055 * (1. - dusk * .8);
  float m = 0.; for (int i = 0; i < 3; i++){ float f = float(i) + 1.; vec2 u = v * vec2(9., 9. * span.y / span.x) * f + vec2(sin(t * .13 + f) * .4, t * .07 * f); vec2 k = floor(u); vec2 g = fract(u) - .5 - (vec2(hash(k + f), hash(k * 1.7 + f)) - .5) * .7; m += smoothstep(.030, .0, length(g)) * step(.62, hash(k + 3. * f)) / f; }
  return c * mix(.86, 1., dusk) + m * .08;
}
void main(){
  vec2 uv = crop.xy + v * crop.zw; vec3 d = normalize(fwd + right * (uv.x * 2. - 1.) * span.x + up * (uv.y * 2. - 1.) * span.y);
  vec4 ca = yard > .5 ? texture(A, vec2(uv.x, 1. - uv.y)) : texture(A, v), cb = two > 0 ? texture(B, v) : ca; float k = s;
  bool floor_ = d.z < -.004 && eye.z > 0.; vec3 a = floor_ ? eye + d * (eye.z / -d.z) : eye;
  if (wipe > .5 && two > 0){ // slab by slab, nearest first
    float row = floor(a.y / .8); vec2 cell = vec2(floor(a.x / 1.2 - .5 * mod(row, 2.)), row); float late = hash(cell) * .30 + clamp(length(a.xy - eye.xy) / 24., 0., 1.) * .55; k = floor_ ? smoothstep(late, late + .12, s) : s; }
  if (wipe < .5) { float low = .06 * smoothstep(0., .12, min(s, 1. - s)); k = clamp(smoothstep(.30, .70, s), low, 1. - low); } // where one picture has a gap the other always helps
  float wa = ca.a * (1. - k), wb = two > 0 ? cb.a * k : 0.; vec3 base = (ca.rgb * wa + cb.rgb * wb) / max(wa + wb, 1e-4);
  float zz = wb > wa ? un(texture(DB, v)) : un(texture(DA, v)); S = wipe > .5 && k > .5 ? shapeB : shape;
  vec3 c = lin(base); float dl = dot(d, fwd);
  vec3 tint; vec3 env = vec3(0.);
  if (yard > .5){ zz = 1e4; if (floor_){ float e = sdf(a.xy); if (e > 0. && e < .42){ vec2 u = a.xy; float n = fbm(u * 5.) * .5 + fbm(u * 22.) * .3; float al = atan(a.y - 10.5, a.x) * 9.; vec3 st = stone * (.78 + .42 * n); st *= smoothstep(.0, .03, e) * .3 + .7; float sh = smoothstep(.42, .40, e); c = mix(c, st, sh); } else if (e >= .42 && e < .62) c *= mix(.72, 1., smoothstep(.42, .62, e)); } }
  bool wet = false, below = lens > 0. && v.y < lens - .03; // under the waterline nothing above it has to be worked out
  if (d.z < -.004 && !below){
    float rim = -sdf(a.xy), dist = distance(eye, a) * dl;
    if (rim > 0. && zz > dist - (eye.z > 0. ? .25 : 1e3) - .02 * dist){
      vec4 q = land(a, d); tint = mix(was, finish, smoothstep(-.12, .12, fin * 14. - (a.y - 4.4 + a.x * .5)));
      vec3 dry = c * (q.z > -.19 ? vec3(1.) : tint / .79); if (yard > .5) dry = surf(q, tint, 5.) * .8; c = eye.z > 0. ? dry : c;
      if (q.z < h){
        wet = true; vec3 p = a + d * ((h - a.z) / d.z); float far = distance(eye, p); vec2 g = slope(p.xy) * mix(1., .55, smoothstep(5., 18., far)); vec3 n = normalize(vec3(-g, 1.)); float ci = max(-dot(d, n), 0.), f = .02 + .98 * pow(1. - ci, 5.);
        vec3 r = refract(d, n, .752); vec4 w = land(p, r); float path = distance(p, w.xyz);
        vec3 body = surf(w, tint, far + path) * lit(w, wn(w), h) * exp(-ABS * path); body += fog_(tint) * (1. - exp(-path * .10));
        vec3 m = reflect(d, n); m.z = abs(m.z) + .003; vec3 mir = envAt(p, m); float sp = pow(max(dot(m, SUN), 0.), 900.) * 14. * (1. - dusk);
        body = mix(body, mir, f) + sp * vec3(1., .93, .82);
        float foam = stir * smoothstep(.45, .8, fbm(p.xy * 4.2 + t * .5) + stir * .15); body = mix(body, vec3(.80, .88, .88) * mix(1., .22, dusk), foam * .45);
        float deepen = h - q.z; body *= mix(.80, 1., smoothstep(0., .035, deepen)); vec3 wetc = tone(body);
        if (shut > 0.){ // the automatic cover
          float e = rbox(p.xy, vec2(0., 10.5), vec2(2.33, 6.08), .1), y0 = 16.7 - shut * 12.6; if (e < 0. && p.y > y0){ float sl = fract(p.y / .16); vec3 cv = mix(vec3(.52, .53, .50), vec3(.05, .06, .075), dusk * .8) * (.82 + .18 * smoothstep(.0, .12, sl) * smoothstep(1., .88, sl)); cv = mix(cv, envAt(p, m), .05 + f * .5); wetc = tone(cv * (.72 + .28 * smoothstep(0., .12, -e))); } else if (e < 0.) wetc *= mix(.55, 1., smoothstep(0., .35, y0 - p.y)); }
        c = mix(dry, wetc, smoothstep(0., .012, deepen)); }
      c = eye.z > 0. ? mix(lin(base), c, smoothstep(0., .006 + px * 1.2 * dist, rim) * (yard > .5 ? 1. : 1.)) : c;
    }
  }
  if (fenceUp > .001 && eye.z > 0. && !below){ // clear panels, seen through and lightly mirrored
    for (int i = 0; i < 2; i++){
      bool side = i == 1; float k2 = side ? (-8.9 - eye.x) / d.x : (18.9 - eye.y) / d.y; if (k2 <= 0.) continue; vec3 p = eye + d * k2; if (k2 * dl > zz * 1.01 + .03) continue;
      float along = side ? p.y - .2 : p.x + 8.9, len = side ? 18.7 : 17.8, top = 1.22 * fenceUp; if (along < 0. || along > len || p.z < 0. || p.z > top) continue;
      float u = fract(along / 1.5) * 1.5, seam = min(u, 1.5 - u), w = px * k2 * 1.6; vec3 n = side ? vec3(1., 0., 0.) : vec3(0., -1., 0.); float f = .04 + .96 * pow(1. - abs(dot(d, n)), 5.);
      if (p.z > .07){ vec3 m = envAt(p, reflect(d, n)); vec3 gl = mix(c * vec3(.93, .97, .955), m, f * .75) + vec3(.010, .014, .013) * (1. - dusk); float e = smoothstep(w + .007, .005, min(top - p.z, seam)); c = mix(gl, mix(vec3(.45, .60, .55), vec3(.10, .15, .15), dusk), e * .5); }
      float post = min(abs(u - .3), abs(u - 1.2)); if (p.z < .17 && post < .026) c = mix(vec3(.42, .42, .40), vec3(.06, .06, .065), dusk) * (.6 + .6 * smoothstep(-.026, .02, u - (u < .75 ? .3 : 1.2))); }
  }
  if (warm > .001 && eye.z > 0. && !below){ float sum = 0.; for (int i = 0; i < 6; i++){ float z = .06 + float(i) * .16; vec3 p; if (abs(d.z) < 1e-3) continue; float k2 = (z - eye.z) / d.z; if (k2 <= 0. || k2 * dl > zz) continue; p = eye + d * k2; float in_ = smoothstep(.15, -.5, sdf(p.xy)); if (in_ <= 0.) continue; float n = fbm(p.xy * vec2(1.5, 1.1) + vec2(t * .10 + z * 1.6, -t * .22 - z * 2.2)); sum += in_ * smoothstep(.42, .80, n) * (1. - float(i) / 7.); } c = mix(c, mix(vec3(.92, .93, .92), vec3(.34, .40, .42), dusk), clamp(sum * mix(.17, .09, dusk) * warm, 0., .40)); }
  if (lens > 0.){ // the waterline across the lens
    float y = lens + .010 * sin(v.x * 7. + t * 1.1) + .006 * sin(v.x * 17. - t * 1.7) + .004 * sin(v.x * 31. + t * 2.9), e = v.y - y; tint = finish;
    if (e < .012){ vec3 u = tone(under(d, tint)); float band = smoothstep(.012, .0, e); c = mix(c * .8, u, band); c = mix(c, vec3(.75, .93, .95) * mix(1., .3, dusk), smoothstep(.006, .0, abs(e)) * .55); c *= 1. - .35 * smoothstep(.022, .004, -e) * smoothstep(-.03, -.004, e); } }
  if (yard > .5 && (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.)) c = vec3(.0065, .0143, .0109);
  vec3 out_ = pow(max(c, 0.), vec3(1. / 2.2)); o = vec4(out_ + (hash(v * 731. + fract(t)) - .5) / 255., 1.);
}`;

/** Sunlight gathered by the ripples into fine moving threads: one small tile, drawn once for each picture. */
export const CAUSTIC = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float t;
void main(){ vec2 q = v * 6.28318 - 250., i = q; float c = 1.;
  for (int n = 0; n < 5; n++){ float u = t * .55 * (1. - 3.5 / float(n + 1)); i = q + vec2(cos(u - i.x) + sin(u + i.y), sin(u - i.y) + cos(u + i.x)); c += 1. / length(vec2(q.x / (sin(i.x + u) / .005), q.y / (cos(i.y + u) / .005))); }
  c = 1.17 - pow(c / 5., 1.4); o = vec4(vec3(clamp(pow(abs(c), 8.), 0., 2.2) / 2.2), 1.); }`;
