import { BufferGeometry, InstancedBufferAttribute, MeshDepthMaterial } from 'three'
import { rigged, riggedHead } from './run-rig'
import { solid, swapAt, swapCut, swapGone, swapHead } from './run-surface'

// The material of houses, vehicles and landmarks: plaster, wood, tiles and stone drawn by the shader, rooms behind the
// windows without extra geometry, cloth in the wind and lamps with their own circuits.
// Numbers in _mat and in the colour of glass come from media/3d/bau.py.
const head = /* glsl */ `
attribute vec3 _wall, _accent;
attribute vec4 _seed;
uniform vec4 uLamps;
uniform float uCalm;
varying vec4 vFrom;
varying vec3 vFace, vPane;
varying vec4 vSeed;
float hash31(vec3 p) { p = fract(p * vec3(12.9898, 78.233, 37.719)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
`
const move = /* glsl */ `
  vSeed = _seed;
  vPane = vColor.rgb;
  float kind = vMat.w;
  if (kind > 0.95) {
    float on = 1.0;
    if (vMat.x < 0.15) on = uAir.z * (0.55 + 0.45 * sin(uTime * (1.0 - 0.8 * uCalm) * 2.0 + hash31(floor(position * 5.0)) * 40.0));
    else if (vMat.x < 0.3) on = 0.6;
    else if (vMat.x < 0.5) on = uLamps.w * 1.3;
    else if (vMat.x < 0.7) on = 0.22 + uAir.z * 1.1;
    else {
      float beat = sin(uTime * 7.0 + _seed.x * 6.28 + (vMat.x > 0.9 ? 3.14159 : 0.0));
      on = mix(0.1 + 1.5 * smoothstep(-0.1, 0.35, beat), 0.7, uCalm);
    }
    vMat.z = on;
    vMat.x = 0.35;
  } else if (kind < 0.4 || kind > 0.6) {
    if (kind < 0.85) {
      vColor.rgb *= vMat.z > 0.75 ? _accent : vMat.z > 0.25 ? _wall : vec3(1.0);
      vMat.z = 0.0;
    } else vMat.z = 0.35;
    if (kind > 0.7 && kind < 0.8) {
      float wind = 1.0 - 0.75 * uCalm;
      vec3 at0 = (place * vec4(position, 1.0)).xyz;
      float gust = sin(uTime * 2.6 * wind + at0.z * 1.7 + at0.y * 2.0) + 0.5 * sin(uTime * 5.3 * wind + at0.z * 3.1 + at0.x * 2.0);
      transformed += objectNormal * gust * 0.055 * vMat.x + vec3(0.0, gust * 0.022 * vMat.x, 0.0);
      vMat.x = 0.88;
    } else if (kind > 0.2 && kind < 0.3) transformed += 0.012 * sin(uTime * 2.2 * (1.0 - 0.7 * uCalm) + position * 9.0);
  }
  // Boats rock on the waves.
  if (_seed.w > 0.5) {
    float wave = sin(uTime * (1.3 - 0.8 * uCalm) + _seed.x * 40.0);
    transformed.x += transformed.y * wave * 0.05;
    transformed.y += 0.07 * sin(uTime * (0.9 - 0.5 * uCalm) + _seed.x * 60.0) + transformed.x * wave * -0.05;
  }
  vFace = normalize(mat3(place) * objectNormal);
  vFrom = vec4((place * vec4(transformed, 1.0)).xyz - place[3].xyz, sign(determinant(mat3(place))));
`
const headFragment = /* glsl */ `
varying vec4 vFrom;
varying vec3 vFace, vPane;
varying vec4 vSeed;
vec3 hash33(float n) { return fract(sin(vec3(n, n + 1.7, n + 3.1) * 12.9898) * vec3(43758.54, 22578.14, 19642.34)); }
float inside(vec2 p, vec2 c, vec2 h) { vec2 d = h - abs(p - c); return step(0.0, min(d.x, d.y)); }
#if TOWN > 0
// Each pattern gives a brightness and the slope of its surface. p in metres: along the wall, up the wall.
vec3 tiles(vec2 p, vec2 size, float round_, out float cell) {
  vec2 q = p / size;
  float row = floor(q.y);
  float v = q.y - row;
  float x = q.x + 0.5 * mod(row, 2.0);
  float f = fract(x) - 0.5;
  float edge = round_ * f * f * 4.0 * 0.42 + 0.06;
  float under = step(v, edge);
  // Below the round edge the tile of the row underneath is visible.
  float x2 = q.x + 0.5 * mod(row - 1.0, 2.0);
  cell = mix(hash21(vec2(floor(x), row)), hash21(vec2(floor(x2), row - 1.0)), under);
  float f2 = mix(f, fract(x2) - 0.5, under);
  float gap = smoothstep(0.5, 0.42, abs(f2));
  float shade = mix(1.0 - 0.12 * v, 0.45 + 0.25 * smoothstep(edge, 0.0, v), under);
  float lip = smoothstep(edge + 0.16, edge, v) * (1.0 - under);
  return vec3(shade * (0.55 + 0.45 * gap) + lip * 0.16, f2 * 0.55 * round_, -0.18 - lip * 0.9);
}
vec3 grain(vec2 p, float wide, out float cell) {
  float n = p.y / wide;
  float board = floor(n);
  float f = fract(n);
  cell = hash21(vec2(board, 3.0));
  float g = noise2(vec2(p.x * 1.3 + cell * 31.0, p.y * 34.0)) * 0.6 + noise2(vec2(p.x * 5.0, p.y * 90.0 + cell * 17.0)) * 0.4;
  float seam = smoothstep(0.0, 0.07, f) * smoothstep(1.0, 0.93, f);
  return vec3((0.72 + 0.45 * g) * (0.5 + 0.5 * seam), 0.0, (smoothstep(0.12, 0.0, f) - smoothstep(0.88, 1.0, f)) * -0.6 + (g - 0.5) * 0.3);
}
vec3 blocks(vec2 p, vec2 size, float joint, out float cell) {
  vec2 q = p / size;
  q.x += 0.5 * mod(floor(q.y), 2.0);
  cell = hash21(floor(q));
  vec2 f = fract(q) - 0.5;
  vec2 d = (0.5 - abs(f)) * size;
  vec2 e = smoothstep(vec2(joint * 2.2), vec2(joint * 0.6), d);
  return vec3(mix(1.0, 0.6, smoothstep(joint * 1.4, joint * 0.5, min(d.x, d.y))), sign(f) * e * 0.9);
}
#endif
#if TOWN > 1
uniform highp sampler2DArray uStuff;
// Joints of the boards only, the grain comes from a picture. x: how open the joint is, y: slope across it
vec2 joint(float n, out float board) {
  board = floor(n);
  float f = n - board;
  return vec2(smoothstep(0.05, 0.0, min(f, 1.0 - f)), (smoothstep(0.1, 0.0, f) - smoothstep(0.9, 1.0, f)) * -0.7);
}
// The upper half of an animal as a flat picture. p: from the middle of its head in metres, who: three random numbers,
// a: how visible, rgb: its colour
vec4 dweller(vec2 p, vec3 who, float light) {
  p.x += 0.025 * sin(uTime * (0.7 + who.z) + who.x * 40.0);
  p.y += 0.008 * sin(uTime * 2.3 + who.y * 40.0);
  float look = sin(uTime * (0.35 + 0.3 * who.y) + who.z * 40.0) * 0.035;
  vec3 fur0 = who.x < 0.25 ? vec3(0.8, 0.36, 0.1) : who.x < 0.45 ? vec3(0.42, 0.24, 0.13) : who.x < 0.65 ? vec3(0.6, 0.52, 0.46) : who.x < 0.85 ? vec3(0.8, 0.45, 0.42) : vec3(0.35, 0.34, 0.4);
  float x = abs(p.x);
  // Long ears for hares, round ones for bears and mice, pointed ones for foxes and cats
  float ears = who.y < 0.3 ? length((vec2(x, p.y) - vec2(0.055, 0.2)) * vec2(1.0, 0.42)) - 0.034 : who.y < 0.65 ? length(vec2(x, p.y) - vec2(0.105, 0.1)) - 0.05 : max(abs(x - 0.085) * 1.5 + p.y - 0.19, 0.03 - p.y);
  float skull = length(p * vec2(1.0, 1.08)) - 0.145;
  float coat0 = max(length((p + vec2(0.0, 0.33)) * vec2(1.0, 0.72)) - 0.17, p.y + 0.1);
  vec3 c = fur0;
  if (min(ears, skull) > 0.0) c = 0.12 + 0.6 * fract(who.zxy * 7.3);
  else {
    vec2 f = p - vec2(look, 0.0);
    c = mix(c, vec3(0.9, 0.84, 0.76), step(length((f + vec2(0.0, 0.055)) * vec2(0.8, 1.1)), 0.06));
    c *= step(0.02, length(vec2(abs(f.x) - 0.058, f.y - 0.018))) * step(0.016, length(f + vec2(0.0, 0.035)));
  }
  // Light from above and in front makes them round.
  float deep0 = clamp(-min(ears, min(skull, coat0)) * 9.0, 0.0, 1.0);
  c *= (0.5 + 0.5 * sqrt(deep0)) * (0.82 + 1.3 * clamp(p.y + 0.14, -0.2, 0.25));
  return vec4(c * light, step(min(coat0, min(ears, skull)), 0.0));
}
#endif
// A room behind the window. p: point on the glass, h: half size of the glass, r: view ray (right, up, inwards).
vec3 room(vec2 p, vec2 h, vec3 r, float n, float type, float lit) {
  vec3 a = hash33(n * 91.7 + 2.0);
  vec3 b = hash33(n * 53.3 + 9.0);
  bool shop = type > 0.05 && type < 0.15;
  bool train = type > 0.25 && type < 0.35;
  bool hall = type > 0.35;
  float wide = train ? 60.0 : shop ? h.x + 0.35 : h.x + 0.5 + a.x * 0.5;
  float deep = train ? 1.6 : shop ? 2.2 : hall ? 5.0 : 2.0 + a.y * 1.4;
  float low = -h.y - (shop || hall ? 0.35 : train ? 0.5 : 0.7);
  float top = h.y + (shop ? 0.15 : 0.3);
  r.z = max(r.z, 0.05);
  vec3 t3 = vec3((wide - p.x * sign(r.x)) / max(abs(r.x), 0.001), (r.y > 0.0 ? top - p.y : p.y - low) / max(abs(r.y), 0.001), deep / r.z);
  float t = min(t3.x, min(t3.y, t3.z));
  vec3 q = vec3(p, 0.0) + r * t;
  // Wall paper, floor and ceiling
  vec3 wall = mix(vec3(0.75, 0.42, 0.3), vec3(0.35, 0.55, 0.5), step(0.4, b.x));
  wall = mix(wall, vec3(0.85, 0.68, 0.4), step(0.7, b.x)) * (0.8 + 0.4 * b.y);
  if (shop || hall) wall = mix(vec3(0.8, 0.62, 0.42), vec3(0.62, 0.7, 0.72), step(0.55, b.x));
  if (train) wall = vec3(0.55, 0.62, 0.66);
  vec3 c = wall;
  if (t3.y <= t) c = r.y > 0.0 ? vec3(0.9, 0.86, 0.78) : vec3(0.42, 0.25, 0.14) * (0.8 + 0.2 * step(0.5, fract(q.x * 3.0)));
  #if TOWN > 1
  else {
    bool back = t3.z <= t;
    vec2 w = vec2(back ? q.x : q.z, q.y);
    if (shop) {
      // Shelves full of goods
      vec2 s = vec2(w.x * 5.0, (w.y - low) * 2.6);
      vec3 item = hash33(dot(floor(s), vec2(1.0, 37.0)) + n * 13.0);
      // Boxes, bottles and round loaves
      vec2 g = vec2(abs(fract(s.x) - 0.54), fract(s.y));
      float high = 0.38 + 0.45 * item.x;
      float slim = item.z > 0.62 ? mix(0.3, 0.11, smoothstep(high * 0.55, high * 0.7, g.y)) : 0.39;
      float ware = item.z < 0.3 ? step(length((g - vec2(0.0, 0.24)) * vec2(1.0, 1.5)), 0.4) : step(g.y, high) * step(g.x, slim);
      vec3 paint = mix(vec3(0.78, 0.4, 0.12), item.zxy * item.zxy + 0.06, step(0.35, item.y));
      c = mix(vec3(0.24, 0.13, 0.07) * (0.6 + 0.4 * g.y), paint, ware * step(0.08, g.y));
    } else if (!train) {
      c *= 0.9 + 0.1 * step(0.5, fract(w.x * 4.0));
      vec2 f = w - vec2((a.z - 0.5) * wide, 0.15 + 0.2 * a.x);
      c = mix(c, vec3(0.2, 0.12, 0.08), inside(f, vec2(0.0), vec2(0.34, 0.26)));
      c = mix(c, 0.3 + 0.7 * b.zxy, inside(f, vec2(0.0), vec2(0.28, 0.2)));
    }
  }
  #endif
  float into = q.z;
  #if TOWN > 1
  // Furniture and people are flat pictures at their own depth
  float far = train ? 0.75 : deep * 0.55;
  vec2 f = p + r.xy * (far / r.z);
  if (far < into && abs(f.x) < wide && f.y > low) {
    float g = 0.0;
    vec3 fc = 0.25 + 0.6 * a.yzx;
    if (train) {
      float cell = floor(f.x / 0.8);
      vec3 who = hash33(cell * 7.7 + floor(vSeed.x * 64.0 + 0.5));
      vec2 s = vec2(fract(f.x / 0.8) * 0.8 - 0.4, f.y - (who.y - 0.5) * 0.16 + 0.3);
      float seat = inside(s, vec2(0.0, low + 0.42), vec2(0.27, 0.45));
      fc = vec3(0.12, 0.35, 0.4);
      g = seat;
      if (who.x > 0.3) {
        vec4 d = dweller(s - vec2(0.0, 0.08), fract(who.yzx * 5.7), 1.0);
        if (d.a > 0.5) { g = 1.0; fc = d.rgb; }
      }
    } else if (shop) {
      vec2 s = f - vec2((a.x - 0.5) * wide, low);
      g = inside(s, vec2(0.0, 0.3), vec2(0.55, 0.32));
      fc = vec3(0.45, 0.27, 0.14);
      vec4 d = dweller(s - vec2(0.2, 0.98), b, 1.0);
      if (d.a > g) { g = 1.0; fc = d.rgb; }
    } else {
      vec2 s = f - vec2((a.y - 0.5) * wide * 0.9, low);
      // Sofa, plant or standing lamp
      if (a.z < 0.45) g = max(inside(s, vec2(0.0, 0.3), vec2(0.65, 0.3)), inside(s, vec2(0.0, 0.6), vec2(0.5, 0.28)));
      else if (a.z < 0.75) {
        vec2 l = s - vec2(0.0, 1.05);
        g = step(length(l), 0.36 + 0.09 * sin(atan(l.y, l.x) * 7.0 + a.x * 9.0));
        fc = vec3(0.16, 0.4, 0.16);
        if (inside(s, vec2(0.0, 0.35), vec2(0.18, 0.35)) > 0.5) { g = 1.0; fc = vec3(0.75, 0.4, 0.26); }
      } else {
        g = max(inside(s, vec2(0.0, 0.6), vec2(0.02, 0.6)), inside(s, vec2(0.0, 1.3), vec2(0.22 - (s.y - 1.3) * 0.3, 0.16)));
        fc = s.y > 1.1 ? vec3(1.0, 0.75, 0.4) * (1.0 + 2.0 * lit) : vec3(0.15);
      }
      // In some lit rooms somebody walks up and down or looks out.
      if (lit > 0.1 && b.x > 0.5) {
        vec4 d = dweller(f - vec2(sin(uTime * 0.23 + n * 50.0) * h.x * (0.4 + a.x), -0.12 - 0.1 * a.y), a, 1.0);
        if (d.a > 0.5) { g = 1.0; fc = d.rgb; }
      }
    }
    if (g > 0.5) { c = fc; into = far; q.xy = f; }
  }
  #endif
  vec3 bulb = vec3(clamp(q.x, -0.4, 0.4), top - 0.35, deep * 0.5);
  float near = length(vec3(q.xy, into) - bulb);
  vec3 warm = shop ? vec3(1.0, 0.78, 0.5) : train ? vec3(0.95, 0.95, 0.85) : hall ? vec3(1.0, 0.7, 0.3) : mix(vec3(1.0, 0.56, 0.22), vec3(1.0, 0.76, 0.46), b.z);
  vec3 light = warm * lit * (shop ? 2.9 : 3.4) / (1.0 + near * near * 0.8) + (uSkyMid + uSunColor * 0.05) * 0.42 * exp(-into * 0.75);
  c *= light;
  #if TOWN > 1
  // Curtains or blinds right behind the glass
  if (!shop && !train && !hall) {
    vec2 k = p + r.xy * (0.1 / r.z);
    float fold = sin(k.x * 46.0 + sin(k.y * 3.0 + a.x * 6.0));
    float open = b.y < 0.25 ? 0.15 : 0.42 + 0.4 * a.x;
    float side = h.x * open + 0.05 * (k.y / h.y) * h.x;
    float drape = step(side, abs(k.x)) * step(0.12, b.z);
    vec3 cloth = mix(vec3(0.92, 0.88, 0.8), vec3(0.6, 0.3, 0.2) + a * vec3(0.35, 0.4, 0.3), step(0.6, b.y));
    c = mix(c, cloth * (0.75 + 0.25 * fold) * (warm * lit * 0.85 + (uSkyMid + uSunColor * 0.08) * 0.42), drape * 0.95);
  }
  #endif
  return c;
}
`
const color = /* glsl */ `
  float seen = length(vWorld - uEye);
  float kind = vMat.w;
  vec3 face = normalize(vFace);
  vec3 along = abs(face.y) > 0.98 ? vec3(0.0, 0.0, 1.0) : normalize(cross(vec3(0.0, 1.0, 0.0), face));
  vec3 upward = cross(face, along);
  vec3 tilt = vec3(0.0);
  float gloss = 1.0;
  vec3 behind = vec3(0.0);
  vec2 finish0 = vec2(-1.0, 0.0);
  #if TOWN > 0
    vec2 pat = vec2(dot(vFrom.xyz, along), dot(vFrom.xyz, upward));
    vec2 wide2 = fwidth(pat);
    float blur = max(wide2.x, wide2.y);
  #endif
  if (kind > 0.45 && kind < 0.55) {
    float type = vPane.b;
    bool frame = type > 0.49;
    if (frame) type -= 0.5;
    vec2 p = (vMat.xy - 0.5) * 8.0;
    vec2 h = vec2(vMat.z, vPane.g) * 4.0;
    vec3 ray = (vWorld - uEye) / seen;
    vec3 inward = vec3(dot(ray, along) * vFrom.w, ray.y, -dot(ray, face));
    float n = fract(floor(vPane.r * 255.0 + 0.5) / 255.0 + floor(vSeed.x * 64.0 + 0.5) * 0.11);
    float luck = fract(n * 37.7 + floor(vSeed.y * 64.0 + 0.5) * 0.173);
    float lit = type > 0.25 && type < 0.35 ? 0.2 + 0.22 * uAir.z : type > 0.05 ? 0.4 + 0.75 * min(uAir.z * 1.6, 1.0) : step(luck, 0.08 + 0.75 * min(uAir.z * 1.5, 0.85)) * (0.3 + 0.9 * min(uAir.z * 1.6, 1.0));
    #if TOWN > 0
      behind = seen > 85.0 ? vec3(1.0, 0.62, 0.28) * lit * 0.9 + uSkyMid * 0.1 : room(p, h, inward, n, type, lit);
    #else
      behind = vec3(1.0, 0.62, 0.28) * lit * 1.1 + uSkyMid * 0.22;
    #endif
    // Far houses get their window frames from the shader.
    float bar = 0.0;
    if (frame) {
      vec2 e = h - abs(p);
      #if TOWN > 1
        // Seen from afar a bar is thinner than a pixel. It then only tints the pixel, otherwise white specks would flicker there.
        vec2 px = fwidth(p) + 0.0001, bars = min(vec2(0.035, 0.03) / px * 2.0, 1.0), rim = min(0.07 / px, 1.0);
        rim *= clamp((0.07 - e) / px + 0.5, 0.0, 1.0);
        bars *= clamp((vec2(0.035, 0.03) - abs(p - vec2(0.0, h.y * 0.32))) / px + 0.5, 0.0, 1.0);
        bar = max(max(rim.x, rim.y), max(bars.x, bars.y));
      #else
        bar = step(min(e.x, e.y), 0.07) + step(abs(p.x), 0.035) + step(abs(p.y - h.y * 0.32), 0.03);
      #endif
      bar = min(bar, 1.0) * smoothstep(110.0, 60.0, seen);
    }
    diffuseColor.rgb = mix(vec3(0.015), vec3(0.93, 0.87, 0.76), bar);
    behind *= 1.0 - bar;
    gloss = mix(0.07, 0.6, bar);
    #if TOWN > 1
      // No pane is quite flat: windscreens are curved, old glass has waves. So the mirror image changes from place to place.
      bool curved = type > 0.25 && type < 0.35;
      tilt = -(along * vFrom.w * p.x / max(h.x, 0.1) * (curved ? 0.34 : 0.03) + upward * p.y / max(h.y, 0.1) * (curved ? 0.2 : 0.02));
      if (!curved) tilt += (vec3(noise2(p * 2.6 + n * 40.0), noise2(p * 2.6 + n * 70.0), noise2(p * 1.9 + n * 20.0)) - 0.5) * 0.05;
      if (curved) behind *= 0.62;
    #endif
  }
  #if TOWN > 1
  else if (kind < 0.22 || kind > 0.7 && kind < 0.8) {
    // Which way the surface lies: a picture is laid on from the side that fits best. The width of a pixel comes from the
    // place itself, so nothing shows where the side changes.
    vec3 dx0 = dFdx(vFrom.xyz), dy0 = dFdy(vFrom.xyz), side0 = abs(face);
    vec2 q, qx, qy;
    vec3 ways = vec3(1.0, 0.0, 0.0), rise = vec3(0.0, 1.0, 0.0);
    float n = floor(kind * 32.0 + 0.5);
    if (n > 0.5 && n < 7.5) q = pat, qx = dFdx(pat), qy = dFdy(pat), ways = along, rise = upward;
    else if (side0.y > max(side0.x, side0.z)) q = vFrom.xz, qx = dx0.xz, qy = dy0.xz, rise = vec3(0.0, 0.0, 1.0);
    else if (side0.x > side0.z) q = vFrom.zy, qx = dx0.zy, qy = dy0.zy, ways = vec3(0.0, 0.0, 1.0);
    else q = vFrom.xy, qx = dx0.xy, qy = dy0.xy;
    q += floor(vSeed.xy * 16.0) * 0.37;
    vec4 dirt = textureGrad(uStuff, vec3(q / 3.2, 6.0), qx / 3.2, qy / 3.2);
    // Edges that stand out: there the normal turns within a few centimetres.
    vec3 nx = dFdx(vFace), ny = dFdy(vFace), wx = dFdx(vWorld), wy = dFdy(vWorld);
    float bow = dot(nx, wx) / max(dot(wx, wx), 1e-8) + dot(ny, wy) / max(dot(wy, wy), 1e-8);
    float edge = smoothstep(5.0, 16.0, bow) * smoothstep(0.02, 0.006, blur), low = vFrom.y;
    float rough = vMat.x, metal = vMat.y;
    #define STUFF(layer, size) textureGrad(uStuff, vec3(q / size, layer), qx / size, qy / size)
    vec3 own = diffuseColor.rgb, soil = vec3(0.15, 0.115, 0.08);
    vec4 g = vec4(0.5);
    float give = 1.0, cell = 0.5;
    vec2 more = vec2(0.0);
    if (kind > 0.7) {
      // Cloth: threads and folds that have faded in the sun
      g = STUFF(5.0, 0.16);
      own *= (0.74 + 0.52 * g.b) * (0.9 + 0.2 * dirt.g);
      give = 1.4;
    } else if (n < 0.5) {
      if (metal > 0.95) {
        // Brass and gold: rubbed bright on the edges, dull with a warm tarnish in between
        g = STUFF(2.0, 0.5);
        float dull = clamp(dirt.g * 0.55 + g.a * 0.5 - edge * 0.8, 0.0, 1.0);
        own = mix(own * vec3(1.06, 1.03, 0.98), own * vec3(0.66, 0.5, 0.36), dull * 0.62) * (0.9 + 0.2 * g.b);
        rough = 0.16 + 0.26 * dull;
        give = 0.45;
      } else if (metal > 0.8) {
        // Steel, brushed
        g = STUFF(2.0, 0.5);
        own *= (0.72 + 0.45 * g.b) * (1.0 - 0.2 * g.a);
        rough = 0.24 + 0.2 * g.a - 0.06 * edge;
      } else if (metal > 0.5) {
        // Painted iron: hammered, bare where hands and weather rub
        g = STUFF(4.0, 0.6);
        float bare = edge * smoothstep(0.42, 0.3, g.b);
        own = mix(own * (0.8 + 0.45 * g.b), vec3(0.3, 0.27, 0.25), bare * 0.6);
        own = mix(own, soil * 1.2, dirt.g * smoothstep(0.5, 0.0, low) * 0.5);
        metal = mix(0.35, 0.8, bare); rough = mix(0.4 + 0.25 * g.b, 0.34, bare);
        give = 0.5;
      } else if (metal > 0.2) {
        // Copper that the rain has turned green, with dark runs
        g = STUFF(4.0, 1.2);
        own = mix(own, own * vec3(1.45, 1.22, 1.12) + 0.03, dirt.g * 0.5);
        own = mix(own, vec3(0.16, 0.13, 0.1), 0.55 * dirt.r) * (0.75 + 0.45 * g.b);
        metal = 0.12; rough = 0.62;
        give = 0.5;
      } else if (rough < 0.42) {
        // Paint: a clear coat over the colour, chips on the edges, scratches, dust from the road
        bool foil = rough > 0.34, car = rough < 0.24;
        g = STUFF(1.0, 0.8);
        float worn = edge * (car ? 0.1 : 0.42), bare = foil ? 0.0 : smoothstep(0.012, -0.012, g.b - worn), rim = foil ? 0.0 : (smoothstep(0.06, 0.0, g.b - worn) - bare) * edge;
        float scratch = g.a * (car ? 0.35 : 0.8), dust = clamp(smoothstep(0.75, 0.0, low) * (0.25 + 0.75 * dirt.g) + dirt.r * 0.35 + dirt.b * smoothstep(0.9, 0.1, low), 0.0, 1.0);
        own *= 0.94 + 0.12 * dirt.g;
        own = mix(own, own * 0.45, rim * 0.8);
        own = mix(own, own * 1.25 + 0.06, scratch * 0.6 + edge * 0.25);
        own = mix(own, vec3(0.5, 0.49, 0.47), bare);
        rough = car ? 0.09 : 0.17;
        if (foil) {
          // Reflective foil: small cells that sparkle one by one
          vec2 cells = q * vec2(62.0, 71.6); cells.x += 0.5 * mod(floor(cells.y), 2.0);
          vec2 id = floor(cells), f = fract(cells) - 0.5;
          float web = smoothstep(0.34, 0.47, max(abs(f.x), abs(f.y) * 0.9 + abs(f.x) * 0.4)), near = smoothstep(0.007, 0.0025, blur);
          own *= mix(1.0, mix(1.1, 0.82, web), near);
          more = (vec2(hash21(id), hash21(id + 17.0)) - 0.5) * 0.34 * near * (1.0 - web);
          rough = 0.2;
        }
        rough = mix(rough + scratch * 0.3 + rim * 0.3, 0.42, bare);
        metal = bare * 0.85;
        // Dust dulls the coat.
        own = mix(own, soil * (0.8 + 0.7 * dirt.a), dust * (car ? 0.3 : 0.42));
        rough = mix(rough, 0.75, dust * 0.7);
        give = car ? 0.3 : 0.75;
      } else if (rough < 0.5) {
        // Plastic: grained and scuffed
        g = STUFF(1.0, 0.27);
        own = mix(own * (0.88 + 0.2 * g.b), own * 1.3 + 0.05, g.a * 0.4 + edge * 0.35);
        own = mix(own, soil * 1.3, clamp(dirt.g * smoothstep(0.8, 0.0, low) * 0.55 + dirt.b * 0.25 * smoothstep(1.2, 0.2, low), 0.0, 1.0));
        rough = 0.42 + 0.25 * g.b;
        give = 1.6;
      } else if (rough > 0.9) {
        // Rubber: grey with dust on top
        g = STUFF(4.0, 0.5);
        own = mix(own * (0.7 + 0.6 * g.b), soil * 1.5, clamp((0.25 + 0.6 * max(face.y, 0.0)) * dirt.g + dirt.a * 0.12, 0.0, 0.6));
        rough = 0.78 + 0.2 * g.b;
        give = 0.6;
      } else {
        // Frames, ledges, dressed stone
        g = STUFF(4.0, 1.2);
        own *= (0.84 + 0.36 * g.b) * (1.0 - 0.16 * g.a) * (0.93 + 0.14 * dirt.g);
        own = mix(own, own * 1.12 + 0.03, edge * 0.6);
        own = mix(own, own * vec3(0.5, 0.47, 0.42), dirt.r * 0.42 * (1.0 - max(face.y, 0.0)));
        rough *= 0.86 + 0.25 * g.b;
        give = 0.55;
      }
    } else if (n < 1.5) {
      // Plaster: trowel marks, runs of rain, darker where it splashes up, paler patches
      g = STUFF(0.0, 1.6);
      own = max(mix(vec3(dot(own, vec3(0.3, 0.55, 0.15))), own, 1.16), 0.0) * (1.02 + 0.24 * g.b) * (0.96 + 0.13 * g.a);
      own = mix(own, own * vec3(0.72, 0.68, 0.64), dirt.r * 0.34);
      own = mix(own, own * vec3(0.62, 0.55, 0.45), smoothstep(1.5, 0.0, low + dirt.g * 0.9) * 0.75);
      own = mix(own, own * 1.13 + 0.015, smoothstep(0.62, 0.95, dirt.g) * 0.5);
      give = 0.9;
    } else if (n < 3.5) {
      // Wood: every board shows another part of the grain
      // The planks of the bridge are pieces of the model, 40 cm wide: the joints lie where they end.
      bool tall = n > 2.5, plank = tall && vMat.x > 0.85;
      float size = plank ? 0.4 : tall ? 0.17 : 0.6;
      vec2 k = joint((plank ? vFrom.z + 0.2 : tall ? q.x : q.y) / size, cell);
      cell = hash21(vec2(cell, 3.0));
      vec2 w = tall ? q.yx : q, w1 = tall ? qx.yx : qx, w2 = tall ? qy.yx : qy;
      w = (w + vec2(cell * 7.3, floor(cell * 9.0) * 0.31)) / 1.2;
      g = textureGrad(uStuff, vec3(w, 3.0), w1 / 1.2, w2 / 1.2);
      if (tall) { g.xy = g.yx; more.x = k.y; } else more.y = k.y;
      own *= (0.62 + 0.8 * g.b) * (0.86 + 0.34 * cell) * (1.0 - 0.45 * g.a);
      // Sun and rain leave a silver grey.
      own = mix(own, vec3(dot(own, vec3(0.4, 0.5, 0.1))) * vec3(1.35, 1.08, 0.82) + 0.01, 0.4 + 0.25 * dirt.g);
      own = mix(own, own * 1.5 + 0.03, edge * (0.3 + 0.7 * g.b) * 0.7);
      float keep = smoothstep(size * 0.5, size * 0.1, blur);
      own *= 1.0 - 0.72 * k.x * keep;
      more *= keep;
      rough = 0.62 + 0.3 * g.b;
      give = 1.15;
    } else {
      vec3 made;
      float size;
      if (n < 5.5) {
        bool clay = n < 4.5;
        vec2 slate = vec2(0.0, 0.03 * hash21(vec2(floor(pat.x * 6.0), 1.0)));
        made = clay ? tiles(pat, vec2(0.27, 0.27), 1.0, cell) : tiles(pat + slate, vec2(0.17, 0.32), 0.12, cell);
        size = 0.25;
        g = textureGrad(uStuff, vec3((q + cell * vec2(3.1, 5.7)) / 0.8, clay ? 4.0 : 3.0).yxz, qx.yx / 0.8, qy.yx / 0.8);
        g.xy = g.yx;
        if (clay) {
          own *= mix(vec3(0.62, 0.66, 0.78), vec3(1.34, 1.16, 1.02), cell) * (0.74 + 0.5 * g.b);
          // Soot and moss gather below, single tiles are new.
          own = mix(own, own * vec3(1.35, 1.0, 0.8) + 0.02, step(0.9, fract(cell * 7.0)));
          own = mix(own, vec3(0.13, 0.17, 0.055) * (0.6 + 0.8 * g.b), 0.62 * smoothstep(0.55, 0.85, dirt.g * 0.8 + g.b * 0.25));
        } else {
          own = mix(own, vec3(dot(own, vec3(0.4))) * vec3(1.0, 1.02, 1.06), 0.3 + 0.4 * cell) * (0.6 + 0.7 * cell) * (0.6 + 0.75 * g.b);
          own = mix(own, vec3(0.1, 0.15, 0.045) * (0.6 + 0.8 * g.b), 0.6 * smoothstep(0.55, 0.85, dirt.g * 0.8 + g.b * 0.25));
        }
        own *= 1.0 - 0.35 * dirt.r;
      } else {
        bool brick = n > 6.5;
        made = brick ? blocks(pat, vec2(0.25, 0.085), 0.008, cell) : blocks(pat, vec2(0.84, 0.42), 0.022, cell);
        size = brick ? 0.085 : 0.42;
        g = textureGrad(uStuff, vec3((q + cell * vec2(3.1, 5.7)) / 1.2, 4.0), qx / 1.2, qy / 1.2);
        own *= (brick ? 0.68 + 0.6 * cell : 0.88 + 0.24 * cell) * (0.8 + 0.44 * g.b) * (1.0 - 0.18 * g.a);
        own *= mix(vec3(1.0), mix(vec3(0.94, 0.97, 1.05), vec3(1.07, 1.0, 0.9), fract(cell * 13.0)), 0.8);
        own = mix(own, own * vec3(0.52, 0.5, 0.46), dirt.r * 0.45 + smoothstep(0.9, 0.0, low + dirt.g * 0.6) * 0.5);
      }
      // Patterns smaller than a pixel fade into their average.
      float keep = 1.0 - smoothstep(size * 0.2, size * 0.62, blur);
      own *= mix(0.86, made.x, keep);
      more = made.yz * keep * keep;
      rough *= 0.8 + 0.3 * g.b;
      give = 0.9;
    }
    more += (g.xy - 0.5) * 2.0 * give;
    tilt = ways * more.x + rise * more.y;
    diffuseColor.rgb = own;
    finish0 = vec2(rough, metal);
  }
  #elif TOWN > 0
  else if (kind > 0.02 && kind < 0.22 && blur < 0.3) {
    float n = floor(kind * 32.0 + 0.5);
    vec3 made = vec3(1.0, 0.0, 0.0);
    float cell = 0.5;
    float size = 0.25;
    if (n < 1.5) {
      float cloud = noise2(pat * 0.7 + vSeed.x * 20.0);
      vec2 fine = pat * 38.0;
      made = vec3(0.92 + 0.13 * cloud + 0.05 * (noise2(fine) - 0.5), (vec2(noise2(fine + 7.0), noise2(fine + 31.0)) - 0.5) * 0.16);
      size = 0.05;
      made.x *= 0.8 + 0.2 * smoothstep(0.1, 1.3, vFrom.y + cloud * 0.6);
    } else if (n < 2.5) made = grain(pat, 0.6, cell);
    else if (n < 3.5) { bool plank = vMat.x > 0.85; size = plank ? 0.4 : 0.17; made = grain(pat.yx + vec2(0.0, plank ? 0.2 : 0.0), size, cell); made = made.xzy; }
    else if (n < 4.5) {
      made = tiles(pat, vec2(0.27, 0.27), 1.0, cell);
      diffuseColor.rgb *= mix(vec3(0.74, 0.74, 0.8), vec3(1.22, 1.14, 1.04), cell);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.27, 0.1), 0.45 * smoothstep(0.66, 0.84, noise2(pat * 0.9 + vSeed.y * 9.0)));
    } else if (n < 5.5) {
      made = tiles(pat + vec2(0.0, 0.03 * hash21(vec2(floor(pat.x * 6.0), 1.0))), vec2(0.17, 0.32), 0.12, cell);
      made.x *= 0.84 + 0.32 * noise2(pat * vec2(60.0, 3.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.4))) * vec3(1.0, 1.02, 1.06), 0.3 + 0.4 * cell) * (0.7 + 0.6 * cell);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.2, 0.06), 0.6 * smoothstep(0.58, 0.8, noise2(pat * 0.8 + vSeed.y * 9.0)));
    } else if (n < 6.5) { made = blocks(pat, vec2(0.84, 0.42), 0.022, cell); size = 0.42; made.x *= 0.88 + 0.2 * cell + 0.08 * noise2(pat * 14.0); }
    else { made = blocks(pat, vec2(0.25, 0.085), 0.008, cell); size = 0.085; made.x *= 0.7 + 0.55 * cell; }
    // Patterns smaller than a pixel fade into their average.
    float keep = 1.0 - smoothstep(size * 0.2, size * 0.62, blur);
    diffuseColor.rgb *= mix(0.86, made.x, keep);
    tilt = (along * made.y + upward * made.z) * keep * keep;
  }
  #endif
`
const shade = /* glsl */ `
  if (kind > 0.45 && kind < 0.55) { roughnessFactor = gloss; metalnessFactor = 0.0; }
  else {
    if (finish0.x >= 0.0) { roughnessFactor = finish0.x; metalnessFactor = finish0.y; }
    if (kind < 0.4) roughnessFactor *= 1.0 - 0.45 * uAir.w * smoothstep(0.1, 0.6, face.y);
  }
`
// Clear coat for the middle level: the sky and a hint of the houses along the street. Better levels see the street itself.
const finish = /* glsl */ `
  #if TOWN == 1
  if (kind < 0.02 && vMat.x < 0.3 && vMat.y < 0.5) {
    vec3 into = (vWorld - uEye) / seen;
    vec3 n = normalize(worldNormal);
    vec3 d = reflect(into, n);
    float k = 0.05 + 0.95 * pow(1.0 - max(dot(-into, n), 0.0), 5.0);
    vec3 sky = skyLight(d, 0.12);
    float side = abs(d.x) / max(abs(d.z), 0.2);
    float roofs = 0.3 * min(side, 1.6) + 0.12 * step(0.5, fract(d.z * 3.0 + vWorld.z * 0.12));
    sky = mix(sky, (uSkyLow * 0.22 + uSunColor * 0.02) + vec3(1.0, 0.6, 0.28) * uAir.z * 0.35 * step(0.6, fract(d.z * 11.0 + vWorld.z * 0.4)) * step(0.5, fract(d.y * 9.0)), smoothstep(roofs + 0.03, roofs - 0.03, d.y) * smoothstep(-0.05, 0.05, d.y));
    outgoingLight = mix(outgoingLight, sky * uSky.w, k * 0.8);
  }
  #elif TOWN > 1
  // A little more mirror than nature, so that gloss reads as gloss on a small screen
  float coat = kind > 0.45 && kind < 0.55 ? 0.13 * step(gloss, 0.1) : kind < 0.02 && vMat.y < 0.1 && vMat.x < 0.42 ? 0.085 * smoothstep(0.5, 0.2, roughnessFactor) : 0.0;
  if (coat > 0.0) outgoingLight += gleam(glide, 0.12) * uSky.w * coat * (0.4 + 0.6 * smoothstep(0.0, 0.9, vWorld.y));
  #endif
`
const relief = /* glsl */ `
  #if TOWN > 1
    normal = normalize(normal - (viewMatrix * vec4(tilt, 0.0)).xyz);
  #endif
`
// Leaves and cloth let the sun through.
const glow = /* glsl */ `
  if (kind > 0.2 && kind < 0.3 || kind > 0.7 && kind < 0.8) totalEmissiveRadiance += diffuseColor.rgb * uSunColor * 0.045 * max(0.0, 0.4 - dot(face, uSunDir));
  // Gold never looks dead, even under a dark sky.
  if (vMat.y > 0.85) totalEmissiveRadiance += diffuseColor.rgb * vec3(1.1, 1.02, 1.4) * (0.07 + 0.3 * uAir.z);
  totalEmissiveRadiance += behind * (1.0 - 0.75 * pow(1.0 - abs(dot(normalize(vWorld - uEye), face)), 4.0));
`
// swap: uSwap and uWay, see run-surface.js. rig: pieces of the model move on their own, see run-break.js. Patterns stay where they were before it broke.
export function townPaint(look, { calm, name = 'town', clear = 1, rig, swap } = {}) {
  const material = solid(look, { vertexColors: true, roughness: 1 }, { name, mats: true, head: (swap ? swapHead : '') + (rig ? riggedHead : '') + head, move: swap ? move + swapAt + `if (${swapGone}) transformed = vec3(0.0);` : rig ? move + rigged.replace('position, transformed', 'transformed, transformed') : move, headFragment: swap ? swapHead + headFragment : headFragment, color: swap ? swapCut + color : color, shade, relief, glow, finish, uniforms: { uCalm: { value: calm ? 1 : 0 }, uHazy: { value: clear }, ...rig?.uniforms, ...swap } })
  material.defines = { ...material.defines, TOWN: 2 }
  material.detail = (level) => {
    const next = level > 1 ? 2 : level
    if (material.defines.TOWN === next) return
    material.defines.TOWN = next
    material.needsUpdate = true
  }
  return material
}
// For simple models that only throw the shadow of a detailed one. The scene shows it only while shadows are drawn.
export function shadowOnly() {
  return new MeshDepthMaterial()
}
// The same model with its own colours per copy. The buffers of the model itself are shared.
export function dressed(geometry, count) {
  const g = new BufferGeometry()
  for (const [name, a] of Object.entries(geometry.attributes)) g.setAttribute(name, a)
  g.setIndex(geometry.index)
  g.boundingSphere = geometry.boundingSphere
  for (const [name, size] of [['_wall', 3], ['_accent', 3], ['_seed', 4]]) g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(count * size).fill(1), size))
  return g
}
