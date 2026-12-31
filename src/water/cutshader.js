// The pool cut open from the side. The picture gives stone, steel and soil; the water, its light and the
// letters that sit in it are worked out here.
export const CUT = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D P, W;              // the picture, and the words that cross the waterline
uniform vec4 view;                   // centre x and z on the cut, half width and half height in metres
uniform float t, fin, words, px; uniform vec2 band; uniform float bandOn;
uniform vec3 finish, was; uniform vec4 box; // where the words sit: left, bottom, right, top in metres
uniform vec4 drop[8];
const float ASPECT = 2160. / 3276., DIST = 13., CZ = .9, TOP = 2.2, TALL = 8.5, HW = 2.15, Z0 = -2.45, BACK = 4.2, R = .55, LV = -.1;
const vec3 ABS = vec3(.300, .052, .030);
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float inside(vec2 p){ vec2 d = vec2(abs(p.x) - HW + R, Z0 + R - p.y); return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - R; }
float ridge(vec2 p){
  float s = 0.; vec2 q = p;
  for (int i = 0; i < 3; i++){ float f = float(i); q = mat2(.80, .60, -.60, .80) * q * 1.32 + f * 3.7; vec2 w = q + vec2(sin(q.y * 1.3 + t * .8 + f), cos(q.x * 1.2 - t * .7 - f)) * .62; w += vec2(sin(w.y * 2.3 - t * .6), cos(w.x * 2.1 + t * .5)) * .24; s += pow(1. - min(abs(sin(w.x)), abs(sin(w.y))), 7.) * (1. - .22 * f); }
  return s * .62;
}
float wave(float x){ // the line itself moves
  float z = sin(x * 2.1 + t * 1.3) * .010 + sin(x * 4.7 - t * 1.9) * .006 + sin(x * 9.1 + t * 2.7) * .003;
  for (int i = 0; i < 8; i++){ if (drop[i].w <= 0.) continue; float d = abs(x - drop[i].x), e = d - drop[i].z * 1.2; z += sin(e * 14.) * exp(-e * e * 9.) * exp(-drop[i].z * 1.2) * drop[i].w * .055; }
  return z;
}
vec3 plate(vec2 p){ // from the cut plane to the picture
  vec2 uv = vec2(p.x / ASPECT / TALL + .5, (TOP - p.y) / TALL); return lin(texture(P, clamp(uv, .001, .999)).rgb);
}
void main(){
  vec2 p = view.xy + (v * 2. - 1.) * view.zw;
  vec3 c = plate(p); vec3 eye = vec3(0., -DIST, CZ), d = normalize(vec3(p.x, 0., p.y) - eye);
  vec3 tint = mix(was, finish, smoothstep(-.15, .15, fin * 3.4 - .5 - (p.y + 2.45)));
  float lv = LV + wave(p.x), under = smoothstep(px, -px, p.y - lv), shell = smoothstep(px, -px, inside(p));
  if (inside(p) < 0. && p.y < .02){
    // where this line of sight lands inside the pool
    vec3 a = vec3(p.x, 0., p.y), D = d; float kb = BACK / D.y, kw = D.x > 0. ? (HW - a.x) / max(D.x, 1e-4) : (-HW - a.x) / min(D.x, -1e-4), kf = D.z < 0. ? (Z0 - a.z) / D.z : 1e3; float k = min(kb, min(kw, kf)); vec3 q = a + D * k; bool wall = kb <= kw && kb <= kf;
    bool mark = wall && abs(q.x) < .42 && (abs(q.z + .62) < .16 || abs(q.z + 1.3) < .16 || abs(q.z + 2.) < .16), tile = q.z > -.225, lamp = wall && length(vec2(abs(q.x) - 1.45, q.z + 1.05)) < .13;
    vec3 raw = c; if (!mark && !tile && !lamp) raw *= mix(vec3(1.), tint / .79, .96);
    c = mix(c, raw, shell);
    if (under > 0.){
      vec2 bend = vec2(sin(p.y * 7. + t * 1.4) + sin(p.y * 13. - t * 2.2 + p.x * 3.), cos(p.x * 6. - t * 1.2)) * .006;
      vec3 b = plate(p + bend); if (!mark && !tile && !lamp) b *= mix(vec3(1.), tint / .79, .96);
      float depth = max(lv - q.z, 0.), side = wall ? 1. : 1.25;
      float net = ridge(wall ? vec2(q.x * 2.3, q.z * 1.7 + 3.) : q.xy * 2.3);
      b *= .46 + net * .62 * side * exp(-depth * .42);
      vec3 w = b * exp(-ABS * (k * .85 + depth * 1.5)) * (1.06 - depth * .13);
      vec3 haze = mix(vec3(.03, .27, .34), vec3(.02, .20, .26), depth / 2.4) * (.55 + dot(tint, vec3(.33)));
      float beam = 0.; for (int i = 0; i < 3; i++){ float f = float(i); float x = p.x + p.y * (.38 + .05 * f) + f * 1.7; beam += pow(.5 + .5 * sin(x * (2.3 + f) + sin(t * .3 + f) * 1.4), 6.) * pow(.5 + .5 * sin(x * 5.3 - t * .35 + f), 2.); }
      w += haze * (1. - exp(-k * .11)); w += vec3(.20, .34, .34) * beam * .22 * exp(-(lv - p.y) * .75);
      c = mix(c, w, under * shell);
      c = mix(c, vec3(.78, .93, .95), smoothstep(px * 3.2 + .006, 0., abs(p.y - lv + .004)) * .75 * shell); // the bright skin of the water
    } else {
      // looking down on the top of the water
      float ks = (LV - eye.z) / d.z; vec3 s = eye + d * ks;
      if (s.y > 0. && s.y < BACK && abs(s.x) < HW){ float r = sin(s.x * 9. + s.y * 3. + t * 1.6) * sin(s.y * 11. - t * 1.9 + s.x * 2.) * .5 + sin(s.x * 23. - t * 3.) * .2; vec3 sky = mix(vec3(.30, .50, .66), vec3(.80, .90, .95), smoothstep(-.4, .7, r)); vec3 deepc = tint * vec3(.25, .72, .80); c = mix(mix(deepc, sky, .42 + .3 * r), c, smoothstep(.02, .0, BACK - s.y)); }
    }
  }
  // words standing in the water
  if (words > 0.) c *= 1. - words * .42 * smoothstep(.95, .25, p.y) * smoothstep(-.12, -.02, p.y - LV + .1);
  if (words > 0.){
    float b = p.y - lv; vec2 q = p; bool low = b < 0.;
    if (low){ q.x += (sin(p.y * 9. + t * 1.7) * .022 + sin(p.y * 21. - t * 2.6) * .008) * min(1., -b * 7.) + .035; q.y = lv + b * .93; }
    vec2 uv = (q - box.xy) / (box.zw - box.xy);
    if (all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))){ float a = texture(W, vec2(uv.x, 1. - uv.y)).r * words; vec3 ink = low ? vec3(.86, .98, 1.) * (.92 + .4 * ridge(p * vec2(1.7, 1.2))) : vec3(1.); c = mix(c, ink, a * (low ? .92 : 1.)); }
  }
  // one layer at a time
  float dim = bandOn * smoothstep(-2.72, -2.95, p.y); float in_ = smoothstep(band.x - .10, band.x + .02, p.y) * smoothstep(band.y + .10, band.y - .02, p.y); c *= mix(1., mix(.34, 1.2, in_), dim);
  c = mix(c, vec3(.012, .010, .009), smoothstep(-5.9, -6.3, p.y));
  o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`;
