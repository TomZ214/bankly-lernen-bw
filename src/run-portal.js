import { Color } from 'three'

const c = (hex) => {
  const { r, g, b } = new Color(hex)
  return `vec3(${[r, g, b].map((v) => v.toFixed(4)).join(', ')})`
}
// Three places behind the gates: a lagoon, a night of crystals and a desert. They only follow the colour of the lane,
// so they give no hint. All of it is painted by the shader: layers at their own depth move against each other.
const place = (low, mid, top, far, hill, near, path) => `Place(${[low, mid, top, far, hill, near, path].map(c).join(', ')})`
export const inside = /* glsl */ `
struct Place { vec3 low, mid, top, far, hill, near, path; };
Place placeOf(float n) {
  if (n < 0.5) return ${place('#fff3cf', '#5fdcc6', '#0b87a0', '#5cc0ae', '#1c9678', '#0b5f55', '#e9fff4')};
  if (n < 1.5) return ${place('#ff9fd6', '#8b5cf0', '#1d1266', '#7d55d8', '#43279c', '#22124f', '#e6d4ff')};
  return ${place('#ffeeb0', '#ffa04f', '#c23c22', '#e88a4a', '#c45422', '#6e210f', '#fff0cc')};
}
float ridge(float x) { return noise2(vec2(x, 3.7)) * 0.65 + noise2(vec2(x * 2.7, 9.1)) * 0.35; }
// p: point in the opening, from the middle of the ground. eye: sideways distance of the camera. away: its distance.
vec3 inside(float n, vec2 p, float eye, float away) {
  Place w = placeOf(n);
  const float line = 1.36;
  // Like a wide lens: the closer Fino comes, the more he sees.
  vec2 s = vec2(p.x - eye, p.y - line) * 3.0 / max(away, 2.5);
  float seed = n * 17.0, day = n < 0.5 ? 1.0 : n < 1.5 ? 0.0 : 0.6;
  float h = max(s.y, 0.0) + max(p.y - line, 0.0) * 0.12;
  vec3 sky = mix(mix(w.low, w.mid, smoothstep(0.0, 0.17, h)), w.top, smoothstep(0.1, 0.5, h));
  // Sun or moon stands far away and hardly moves.
  vec2 star = vec2(p.x * 0.3 + s.x * 3.0, p.y - line + s.y * 9.0) / (1.0 + 27.0 / max(away, 2.5)) * 1.9 - vec2(0.1, 0.5);
  float disc = length(star), size = n < 1.5 ? 0.26 : 0.4, px = fwidth(disc) + 0.004;
  sky += w.low * (0.3 * exp(-max(disc - size, 0.0) * 4.0));
  vec3 round0 = n > 0.5 && n < 1.5 ? mix(vec3(1.0, 0.75, 0.9), vec3(0.7, 0.45, 0.95), noise2(star * 9.0 + 4.0)) : vec3(1.0, 0.95, 0.78);
  sky = mix(sky, round0 * 1.5, smoothstep(size + px, size - px, disc));
  if (n > 0.5 && n < 1.5) {
    vec2 r0 = vec2(star.x + star.y * 0.35, (star.y - star.x * 0.3) * 3.4);
    float ring = abs(length(r0) - 0.47);
    sky += vec3(1.0, 0.8, 0.95) * smoothstep(0.07, 0.03, ring) * (star.y - star.x * 0.3 < 0.0 || disc > size ? 0.9 : 0.0);
    vec2 g = p * 6.0 + s * 20.0, id = floor(g);
    float lit = hash21(id + 5.0);
    sky += vec3(1.0, 0.9, 1.0) * step(0.72, lit) * smoothstep(0.16, 0.0, length(fract(g) - 0.5)) * (0.6 + 0.4 * sin(uTime * 2.0 + lit * 40.0)) * smoothstep(0.03, 0.2, h);
  }
  vec2 q = p + s * 34.0;
  float puff = noise2(vec2(q.x * 0.5 + uTime * 0.05 + seed, (q.y - line) * 1.5)) * 0.62 + noise2(vec2(q.x * 1.3 - uTime * 0.04, (q.y - line) * 3.6 + seed)) * 0.38;
  sky = mix(sky, mix(w.low, vec3(1.0), 0.35), smoothstep(0.5, 0.95, puff) * smoothstep(0.0, 0.14, h) * 0.85);
  vec3 col = sky;
  // Mountains, hills and what stands on them, one behind the other
  for (int i = 0; i < 3; i++) {
    float t = i == 0 ? 24.0 : i == 1 ? 11.0 : 4.6;
    q = p + s * t;
    float x = q.x * (i == 0 ? 0.42 : i == 1 ? 0.55 : 0.8) + seed + float(i) * 7.3, up = q.y - line;
    float high = i == 0 ? ridge(x) * 2.6 - 0.35 : i == 1 ? ridge(x) * 1.15 - 0.28 : -0.62 + min(abs(q.x) * abs(q.x) * 0.1, 0.7) + ridge(x) * 0.4;
    vec3 tone = i == 0 ? mix(w.far, w.low, 0.35) : i == 1 ? w.hill : w.near;
    if (i == 0 && n < 1.5) high += abs(fract(x * 1.7) - 0.5) * (n < 0.5 ? 0.2 : 1.1);
    if (i > 0) {
      // Trees, crystals or needles of rock
      float grid = i == 1 ? 1.3 : 0.62, cell = floor(q.x * grid), at0 = fract(q.x * grid) - 0.5, r = hash21(vec2(cell, seed + float(i)));
      at0 += (r - 0.5) * 0.4;
      float tall = (0.35 + r * 0.75) * (i == 1 ? 0.75 : 1.5) * step(0.3, fract(r * 7.7)) * step(1.7, abs(cell + 0.5) + (i == 1 ? 1.5 : 0.0));
      float shape = n < 0.5 ? tall * sqrt(max(1.0 - at0 * at0 * 9.0, 0.0)) : n < 1.5 ? tall * (1.0 - abs(at0 + 0.08) * 4.6) * 1.35 : tall * smoothstep(0.3, 0.2, abs(at0)) * (0.85 + 0.25 * noise2(vec2(q.x * 9.0, r)));
      high = max(high, high + max(shape, 0.0));
      tone *= 0.75 + 0.6 * smoothstep(0.2, -0.3, at0) * step(0.01, shape);
    }
    float edge = fwidth(up) + 0.012, on = smoothstep(edge, -edge, up - high);
    float rim = smoothstep(0.16, 0.0, high - up);
    tone = mix(tone, w.low, (i == 0 ? 0.2 : 0.0) + (i == 2 ? 0.06 : 0.34) * smoothstep(0.45, -0.1, up)) + w.low * rim * (i == 0 ? 0.12 : 0.4);
    col = mix(col, tone, on);
  }
  // The ground: a shining path through water, glass or sand
  float down = line - p.y;
  float t = p.y * max(away, 2.5) / (3.0 * max(down, 0.001));
  if (down > 0.0 && t < 60.0) {
    vec2 g = vec2(p.x + s.x * t, t - uTime * 0.0);
    float fade = exp(-t * 0.055), fine = exp(-t * 0.22);
    float ripple = noise2(vec2(g.x * 1.4, g.y * 2.6 + uTime * 0.6) + seed) + noise2(vec2(g.x * 3.1 - uTime * 0.3, g.y * 5.0)) * 0.5;
    vec3 land = n < 1.5 ? mix(w.top, w.mid, 0.12 + 0.34 * ripple) : mix(w.hill, w.mid, 0.35 + 0.35 * sin(g.y * 5.0 + ripple * 5.0) * fine) + w.low * 0.12;
    float side = abs(g.x) - 0.62 - 0.05 * sin(g.y * 1.2);
    float tile = smoothstep(0.02, 0.09, abs(fract(g.y * 0.9) - 0.5)) ;
    float flow = pow(0.501 + 0.499 * sin(g.y * 1.7 - uTime * 3.2), 5.0);
    vec3 road = mix(w.hill, w.path, 0.62) * mix(1.0, 0.6 + 0.4 * tile, fine) + w.path * flow * 0.55;
    float e = fwidth(g.x) * 1.5 + 0.02;
    land = mix(land, road, smoothstep(e, -e, side));
    land += w.path * exp(-abs(side) * 9.0) * 0.55;
    // Sun or moon in the water and on the sand
    float gleam = exp(-pow(abs(g.x * 0.3 - 0.1), 2.0) * 1.5) * smoothstep(0.55, 1.2, ripple);
    land += w.low * gleam * (n < 1.5 ? 1.1 : 0.35) * step(0.0, side);
    col = mix(mix(w.low, w.mid, 0.6) * 0.85, land, fade);
  }
  // Sparks of light drift out of it, at three depths.
  for (int i = 0; i < 3; i++) {
    float t0 = 0.8 + float(i) * 1.6;
    vec2 g = (p + s * t0) * (1.7 + float(i) * 0.5) + vec2(sin(uTime * 0.4 + float(i)) * 0.3, -uTime * (0.32 + 0.1 * float(i)) + seed);
    vec2 id = floor(g);
    float r = hash21(id + float(i) * 9.0);
    float d = length(fract(g) - 0.5 - vec2(r - 0.5, fract(r * 9.0) - 0.5) * 0.6);
    col += mix(w.path, vec3(1.0), 0.4) * step(0.55, r) * (exp(-d * d * 420.0) * 1.7 + exp(-d * 13.0) * 0.16) * (0.55 + 0.45 * sin(uTime * 2.4 + r * 30.0));
  }
  return col;
}
`
