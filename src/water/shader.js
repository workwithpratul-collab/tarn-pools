// The water. The backyard is a finished picture; everything below the waterline is worked out here for
// every pixel: where a bent line of sight lands on the shell, how much light gets there, what colour is left.
export const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

export const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D A, B, MA, MB;      // backyard before and after a change, and what the water mirrors
uniform float mixAB, h, t, dusk, stir, px;
uniform vec4 crop;                   // which part of the picture the screen shows
uniform vec3 eye, fwd, up, finish, was; uniform vec2 span; // half width and height of the view at one metre
uniform int shape; uniform float fin;
uniform vec4 drop[8];                // x, y, age, strength
const float NEAR = 4.4, FAR = 16.6;
const vec3 SUN = vec3(-.676, -.360, .643);
const vec3 ABS = vec3(.300, .052, .030);
float rbox(vec2 p, vec2 c, vec2 s, float r){ vec2 d = abs(p - c) - s + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float sm(float a, float b, float k){ float q = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, q) - k * q * (1. - q); }
float sdf(vec2 p){
  if (shape == 2) return sm(length(vec2(p.x + .35, (p.y - 7.6) * .86)) - 2.75, length(vec2((p.x - .75) * .8, p.y - 13.2)) - 3.05, 1.6);
  float d = rbox(p, vec2(0., 10.5), vec2(2.35, 6.1), .12);
  return shape == 1 ? min(d, rbox(p, vec2(3.3, 14.3), vec2(1.7, 2.3), .12)) : d;
}
float deep(vec2 p){
  if (shape == 1 && p.x > 1.62 && p.y > 12.) return .5;
  float d = 1.07 + clamp((12.4 - p.y) / 5.2, 0., 1.) * 1.37, s = (shape == 2 ? 16.2 : FAR) - p.y;
  if (s < 1.6) d = min(d, s < .75 ? .28 : s < 1.1 ? .56 : s < 1.45 ? .82 : 1.07);
  return d;
}
/** Follows a line into the shell. Gives the place it lands and whether that is a wall. */
vec4 land(vec3 a, vec3 d){
  float k = 0.; float wall = 0.; float flat_ = max(length(d.xy), 1e-4);
  for (int i = 0; i < 44; i++){
    vec3 p = a + d * k; float w = -sdf(p.xy), g = p.z + deep(p.xy);
    if (w < .004) { wall = 1.; break; }
    if (g < .004) break;
    k += max(min(w / flat_, g / max(-d.z, 1e-3) * .8 + .002), .004);
  }
  if (wall < .5) for (int i = 0; i < 4; i++){ vec3 p = a + d * k; k += (p.z + deep(p.xy)) / max(-d.z, .05) * .7; } // settle exactly on the floor
  return vec4(a + d * k, wall);
}
float ridge(vec2 p){ // light gathered into bright threads by the ripples
  float s = 0.; vec2 q = p;
  for (int i = 0; i < 3; i++){
    float f = float(i); q = mat2(.80, .60, -.60, .80) * q * 1.32 + f * 3.7;
    vec2 w = q + vec2(sin(q.y * 1.3 + t * .8 + f), cos(q.x * 1.2 - t * .7 - f)) * .62; w += vec2(sin(w.y * 2.3 - t * .6), cos(w.x * 2.1 + t * .5)) * .24;
    float a = abs(sin(w.x) ), b = abs(sin(w.y)); s += pow(1. - min(a, b), 7.) * (1. - .22 * f);
  }
  return s * .62;
}
vec2 slope(vec2 p){
  vec2 g = vec2(0.); float k = .55 + stir * 3.4;
  g += vec2(.86, .5) * cos(dot(p, vec2(.86, .5)) * 5.1 + t * 1.7) * .010;
  g += vec2(-.42, .91) * cos(dot(p, vec2(-.42, .91)) * 7.7 - t * 2.1) * .009;
  g += vec2(.97, -.24) * cos(dot(p, vec2(.97, -.24)) * 12.3 + t * 2.9 + p.y) * .007;
  g += vec2(.2, .98) * cos(dot(p, vec2(.2, .98)) * 17.9 - t * 3.7 + p.x * 1.3) * .0055;
  g += vec2(-.78, -.62) * cos(dot(p, vec2(-.78, -.62)) * 26. + t * 4.9) * .004;
  g *= k;
  for (int i = 0; i < 8; i++){ if (drop[i].w <= 0.) continue; vec2 d = p - drop[i].xy; float r = length(d) + 1e-3, e = r - drop[i].z * 1.15; g += d / r * sin(e * 21.) * exp(-e * e * 16.) * exp(-drop[i].z * 1.25) * drop[i].w * .17; }
  return g;
}
vec3 tone(vec3 c){ float p = max(c.r, max(c.g, c.b)), q = p < .72 ? p : 1. - .0784 / (p - .44); c *= q / max(p, 1e-5); float g = 1. - 1. / (.12 * (p - q) + 1.); return mix(c, vec3(q), g); }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 mosaic(vec3 p, vec2 n){ vec2 q = vec2(abs(n.x) > abs(n.y) ? p.y : p.x, p.z) / .05; vec2 i = floor(q), f = abs(fract(q) - .5); float r = fract(sin(dot(i, vec2(12.99, 78.23))) * 43758.5); float w = clamp(px * 14., .02, .5); vec3 c = mix(vec3(.10, .22, .28), vec3(.26, .41, .45), r); return mix(c, vec3(.5, .5, .46), smoothstep(.5 - w - .02, .5, max(f.x, f.y)) * .7); }
vec3 shellAt(vec4 q, vec3 tint){ // colour of the shell itself
  vec2 e = vec2(.01, 0.), n = vec2(sdf(q.xy + e.xy) - sdf(q.xy - e.xy), sdf(q.xy + e.yx) - sdf(q.xy - e.yx));
  return q.w > .5 && q.z > -.19 ? mosaic(q.xyz, n) : tint;
}
vec3 lit(vec4 q, vec3 n, float hh){
  float down = max(hh - q.z, 0.);
  // sunlight bends as it enters, and the near wall throws a shade
  vec3 L = normalize(vec3(SUN.xy / 1.33, sqrt(1. - dot(SUN.xy, SUN.xy) / 1.77)));
  vec2 s = q.xy + L.xy / L.z * down; float sun = smoothstep(.02, .12, -sdf(s)) * (q.w > .5 ? clamp(dot(n, L), 0., 1.) : L.z);
  float edge = clamp(-sdf(q.xy) * .8 + .35, 0., 1.), open = q.w > .5 ? .62 : .60 + .4 * edge;
  vec3 day = vec3(1.42, 1.28, 1.05) * sun * (.52 + ridge(s * 2.1) * (.35 + .55 * smoothstep(0., .8, down))) * exp(-ABS * down / L.z) + vec3(.36, .47, .60) * open * exp(-ABS * down * 1.2);
  vec3 eve = vec3(.020, .032, .070) * open; // lamps set in the long walls
  for (int i = 0; i < 4; i++){ vec3 l = vec3(i % 2 == 0 ? -2.3 : 2.3, i < 2 ? 7.2 : 12.6, -.62); if (shape == 2) l.x *= i < 2 ? 1. : 1.25; vec3 d = l - q.xyz; float r2 = dot(d, d); eve += vec3(.86, 1., .92) * 2.3 / (r2 + .30) * (.45 + .55 * max(dot(n, d / sqrt(r2)), 0.)) * exp(-ABS * sqrt(r2) * .8) * (.82 + .3 * ridge(q.xy * 2.3)); }
  return mix(day, eve, dusk);
}
void main(){
  vec2 uv = crop.xy + v * crop.zw;
  vec3 ca = texture(A, vec2(uv.x, 1. - uv.y)).rgb, cb = texture(B, vec2(uv.x, 1. - uv.y)).rgb, base = mix(ca, cb, mixAB);
  vec3 right = cross(fwd, up), d = normalize(fwd + right * (uv.x * 2. - 1.) * span.x + up * (uv.y * 2. - 1.) * span.y);
  vec3 c = lin(base);
  if (d.z < -.01){
    vec3 a = eye + d * (eye.z / -d.z); float rim = -sdf(a.xy);
    if (rim > 0.){
      vec4 q = land(a, d); vec3 tint = mix(was, finish, smoothstep(-.12, .12, fin * 14. - (a.y - NEAR + a.x * .5)));
      vec3 dry = c * (q.w > .5 && q.z > -.19 ? vec3(1.) : tint / .79);
      c = dry;
      if (q.z < h){
        vec3 p = a + d * ((h - a.z) / d.z); vec2 g = slope(p.xy); vec3 n = normalize(vec3(-g, 1.));
        float ci = -dot(d, n), f = .02 + .98 * pow(1. - clamp(ci, 0., 1.), 5.);
        vec3 r = refract(d, n, 1. / 1.33); vec4 w = land(p, r); float path = distance(p, w.xyz);
        vec2 e = vec2(.01, 0.); vec3 wn = w.w > .5 ? -normalize(vec3(sdf(w.xy + e.xy) - sdf(w.xy - e.xy), sdf(w.xy + e.yx) - sdf(w.xy - e.yx), 0.)) : vec3(0., 0., 1.);
        vec3 body = shellAt(w, tint) * lit(w, wn, h) * exp(-ABS * path);
        vec3 haze = mix(vec3(.05, .30, .36), vec3(.02, .13, .17), dusk) * dot(tint, vec3(.33)) * 1.1; body += haze * (1. - exp(-path * .10));
        vec2 m = clamp(uv + vec2(g.x * .9, g.y * .55), .002, .998); vec3 mir = lin(mix(texture(MA, vec2(m.x, m.y)).rgb, texture(MB, vec2(m.x, m.y)).rgb, mixAB)) * 1.05;
        vec3 wet = mix(body, mir, f);
        float foam = stir * smoothstep(.55, .95, ridge(p.xy * 3.1 + t * .4) + stir * .3); wet = mix(wet, vec3(.75, .85, .86) * mix(1., .25, dusk), foam * .35);
        float deepen = h - q.z; wet = mix(wet, wet * .82, 1. - smoothstep(0., .03, deepen)); // the wet line on the wall
        c = mix(dry, tone(wet), smoothstep(0., .012, deepen));
      }
      c = mix(lin(base), c, smoothstep(0., .008 + px * 1.5, rim));
    }
  }
  o = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.);
}`;
