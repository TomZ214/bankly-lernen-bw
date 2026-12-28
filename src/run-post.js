import {
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NearestFilter,
  NeutralToneMapping,
  NoToneMapping,
  PerspectiveCamera,
  RGFormat,
  Scene,
  UnsignedIntType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three'
import { Air, spread } from './run-light-air'
import { dirt, Eye } from './run-light-eye'
import { Light } from './run-light'
import { Still } from './run-light-still'
import { pass, Screen, tex, View } from './run-light-view'

// Things that fly past so fast that the best level draws them on top of the calm picture. See mark().
export const QUICK = 3

// Picture after the 3D scene: light in the air, glow, light shafts, depth of field, speed blur, colours.
export class Post {
  constructor(renderer, look, sun, glass) {
    Object.assign(this, { renderer, look, sun, glass })
    this.level = 2
    this.screen = new Screen(renderer)
    this.view = new View(look)
    this.air = new Air(this.view)
    this.light = new Light(this.view)
    this.still = new Still(this.view)
    this.eye = new Eye()
    this.quick = new PerspectiveCamera()
    this.quick.matrixAutoUpdate = this.quick.matrixWorldAutoUpdate = false
    this.quick.layers.set(QUICK)
    this.sunAt = new Vector3()
    // Set by the scene every frame
    this.fx = { rush: 0, shock: 0, focus: 0, distance: 6, flare: false, rain: 0, fox: new Vector3(), gold: new Vector4() }
    this.down = pass(
      `uniform sampler2D map; uniform vec2 px; uniform float first;
      vec3 at(vec2 o) { vec3 c = texture2D(map, uv0 + o * px).rgb; if (isnan(c.r + c.g + c.b)) return vec3(0.0); c = min(c, vec3(24.0)); if (first > 0.5) { float l = max(c.r, max(c.g, c.b)); float soft = clamp(l - 0.75, 0.0, 1.0); c *= max(soft * soft * 0.5, l - 1.15) / max(l, 0.001); c /= 1.0 + max(c.r, max(c.g, c.b)) * 0.12; } return c; }
      void main() {
        vec3 c = at(vec2(0.0)) * 0.125;
        c += (at(vec2(-2, 2)) + at(vec2(2, 2)) + at(vec2(-2, -2)) + at(vec2(2, -2))) * 0.03125;
        c += (at(vec2(0, 2)) + at(vec2(-2, 0)) + at(vec2(2, 0)) + at(vec2(0, -2))) * 0.0625;
        c += (at(vec2(-1, 1)) + at(vec2(1, 1)) + at(vec2(-1, -1)) + at(vec2(1, -1))) * 0.125;
        gl_FragColor = vec4(c, 1.0);
      }`,
      { map: tex(), px: { value: new Vector2() }, first: { value: 0 } },
    )
    this.up = pass(
      `uniform sampler2D map; uniform sampler2D wide; uniform vec2 px; uniform float spread;
      vec3 at(vec2 o) { return texture2D(wide, uv0 + o * px).rgb; }
      void main() {
        vec3 c = at(vec2(0.0)) * 4.0 + (at(vec2(-1, 0)) + at(vec2(1, 0)) + at(vec2(0, -1)) + at(vec2(0, 1))) * 2.0 + at(vec2(-1, -1)) + at(vec2(1, -1)) + at(vec2(-1, 1)) + at(vec2(1, 1));
        gl_FragColor = vec4(mix(texture2D(map, uv0).rgb, c / 16.0, spread), 1.0);
      }`,
      { map: tex(), wide: tex(), px: { value: new Vector2() }, spread: { value: 0.6 } },
    )
    // Light shafts: whatever is bright in the sky is smeared away from the sun.
    this.mask = pass(
      `uniform sampler2D map; uniform sampler2D depth; uniform vec2 sun; uniform float aspect;
      void main() {
        float sky = step(0.99995, texture2D(depth, uv0).r);
        vec3 c = max(min(texture2D(map, uv0).rgb, vec3(6.0)) - 0.7, 0.0) * sky;
        vec2 d = (uv0 - sun) * vec2(aspect, 1.0);
        gl_FragColor = vec4(c * smoothstep(0.75, 0.0, length(d)), 1.0);
      }`,
      { map: tex(), depth: tex(), sun: { value: new Vector2() }, aspect: { value: 1 } },
    )
    this.shaft = pass(
      `uniform sampler2D map; uniform vec2 sun; uniform float reach;
      float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      void main() {
        vec2 dir = (sun - uv0) * reach;
        vec3 sum = vec3(0.0); float w = 1.0, all = 0.0, j = grain(gl_FragCoord.xy);
        for (int i = 0; i < 10; i++) { vec2 at = uv0 + dir * ((float(i) + j) / 10.0); sum += texture2D(map, at).rgb * w; all += w; w *= 0.93; }
        gl_FragColor = vec4(sum / all, 1.0);
      }`,
      { map: tex(), sun: { value: new Vector2() }, reach: { value: 0.5 } },
    )
    // Soft shadows in corners and under things, calculated from the depth at half size
    this.corners = pass(
      `uniform sampler2D depth; uniform vec2 px, range, view; uniform float taps;
      float zAt(vec2 uv) { float d = texture2D(depth, uv).r; return range.x * range.y / (range.y - d * (range.y - range.x)); }
      vec3 at(vec2 uv) { float z = zAt(uv); return vec3((uv * 2.0 - 1.0) * view * z, -z); }
      void main() {
        // Exactly in the middle of a pixel of the large picture, otherwise the depth jumps between two rows
        vec2 uv0 = (floor(uv0 / px) + 0.5) * px;
        vec3 p = at(uv0);
        if (-p.z > 60.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
        vec3 r = at(uv0 + vec2(px.x, 0.0)) - p, l = p - at(uv0 - vec2(px.x, 0.0)), u = at(uv0 + vec2(0.0, px.y)) - p, d = p - at(uv0 - vec2(0.0, px.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
        float j = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
        float size = 0.55 / -p.z / view.y * 0.5, dark = 0.0;
        for (int i = 0; i < 12; i++) {
          if (float(i) >= taps) break;
          float a = (float(i) + j) * 2.39996, w = sqrt((float(i) + 0.5) / taps) * min(size, 0.14);
          vec3 v = at(uv0 + vec2(cos(a) * view.y / view.x, sin(a)) * w) - p;
          float q = dot(v, v);
          dark += max(dot(v, n) - 0.025 + p.z * 0.004, 0.0) / (q + 0.02) * smoothstep(0.9, 0.1, q);
        }
        gl_FragColor = vec4(clamp(1.0 - dark / taps * 1.7, 0.0, 1.0), min(-p.z / 60.0, 1.0), 0.0, 1.0);
      }`,
      { depth: tex(), px: { value: new Vector2() }, range: { value: new Vector2(0.1, 420) }, view: { value: new Vector2() }, taps: { value: 6 } },
    )
    // Smooths the grain of the corner shadows without crossing edges
    this.soft = pass(
      `uniform sampler2D map; uniform vec2 px;
      void main() {
        vec2 mid = texture2D(map, uv0).rg; float sum = mid.r, all = 1.0;
        for (int i = 0; i < 9; i++) {
          if (i == 4) continue;
          vec2 a = texture2D(map, uv0 + (vec2(float(i % 3), float(i / 3)) - 1.0) * px * 1.5).rg;
          float w = max(0.0, 1.0 - abs(a.g - mid.g) * 90.0);
          sum += a.r * w; all += w;
        }
        gl_FragColor = vec4(sum / all, mid.g, 0.0, 1.0);
      }`,
      { map: tex(), px: { value: new Vector2() } },
    )
    this.last = pass(
      `uniform sampler2D map, bloom, rays, depth, corners, air0, eye, dust; uniform vec2 half0, airSize; uniform float hasCorners, sharp, flare, wide, rain; uniform vec3 deep, lofty;
      uniform vec2 px, sun; uniform vec3 tint, sunColor; uniform vec4 grade; uniform vec4 fx; uniform vec2 lens; uniform vec2 range; uniform float time, hasRays, exposure;
      float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      float zAt(vec2 uv) { float d = texture2D(depth, uv).r; return range.x * range.y / (range.y - d * (range.y - range.x)); }
      // Khronos PBR neutral: keeps the colours of the app instead of washing them out
      vec3 tone(vec3 c) {
        #ifdef EYE
          // Lights roll off early and softly, so that white and yellow things keep their shape in the sun.
          float start = 0.6, soft = 0.2;
        #else
          float start = 0.8 - 0.04, soft = 0.15;
        #endif
        float x = min(c.r, min(c.g, c.b)), offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
        // Taken away from every channel alike, a bluish grey in the shade becomes pure ultramarine and loses its stones.
        // So dark tones are made darker as a whole and keep their colour.
        float even = 0.85 * smoothstep(0.08, 0.02, x);
        c = c * (1.0 - even * offset / max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0001)) - offset * (1.0 - even);
        float peak = max(c.r, max(c.g, c.b)); if (peak < start) return c;
        float d = 1.0 - start; float to = 1.0 - d * d / (peak + d - start); c *= to / peak;
        float g = 1.0 - 1.0 / (soft * (peak - to) + 1.0); return mix(c, vec3(to), g);
      }
      vec3 look(vec2 uv) {
        vec3 c = texture2D(map, uv).rgb;
        if (fx.y > 0.01) { vec2 o = (uv - 0.5) * fx.y * 0.012; c.r = texture2D(map, uv + o).r; c.b = texture2D(map, uv - o).b; }
        return c;
      }
      #ifdef EDGES
      // Smooths steps that the chip cannot see because they are painted by a shader: stones of the road, fur, leaves.
      // It looks along an edge for its two ends and moves the pixel a little to the other side (after FXAA by T. Lottes).
      float bright(vec3 c) { float l = dot(c, vec3(0.3, 0.59, 0.11)); return sqrt(max(l, 0.0) / (1.0 + max(l, 0.0))); }
      float brightAt(vec2 uv) { return bright(textureLod(map, uv, 0.0).rgb); }
      vec3 smoothed(vec2 uv, vec3 c, float e, float w, float n, float s) {
        float m = bright(c), lo = min(m, min(min(e, w), min(n, s))), hi = max(m, max(max(e, w), max(n, s)));
        if (hi - lo < max(0.03, hi * 0.09)) return c;
        float ne = brightAt(uv + px), sw = brightAt(uv - px), nw = brightAt(uv + vec2(-px.x, px.y)), se = brightAt(uv + vec2(px.x, -px.y));
        bool lying = abs(n + s - 2.0 * m) * 2.0 + abs(ne + se - 2.0 * e) + abs(nw + sw - 2.0 * w) >= abs(e + w - 2.0 * m) * 2.0 + abs(ne + nw - 2.0 * n) + abs(se + sw - 2.0 * s);
        float a = lying ? s : w, b = lying ? n : e;
        vec2 across = lying ? vec2(0.0, px.y) : vec2(px.x, 0.0), along = lying ? vec2(px.x, 0.0) : vec2(0.0, px.y);
        bool under = abs(a - m) > abs(b - m);
        if (under) across = -across;
        float mean = (m + (under ? a : b)) * 0.5, enough = max(abs(a - m), abs(b - m)) * 0.25;
        vec2 at = uv + across * 0.5;
        float go = 1.0, p = 0.0, q = 0.0, endP = 0.0, endQ = 0.0;
        for (int i = 0; i < EDGES; i++) {
          if (p == 0.0) { endP = brightAt(at + along * go) - mean; if (abs(endP) >= enough) p = go; }
          if (q == 0.0) { endQ = brightAt(at - along * go) - mean; if (abs(endQ) >= enough) q = go; }
          if (p * q > 0.0) break;
          go += i < 3 ? 1.0 : 2.0;
        }
        if (p == 0.0) p = go;
        if (q == 0.0) q = go;
        float k = ((p < q ? endP : endQ) < 0.0) != (m < mean) ? 0.5 - min(p, q) / (p + q) : 0.0;
        float lone = smoothstep(0.0, 1.0, clamp(abs(((n + s + e + w) * 2.0 + ne + nw + se + sw) / 12.0 - m) / (hi - lo), 0.0, 1.0));
        // A narrow stroke on a sign should keep its contrast. Only touch
        // isolated pixels lightly on Medium, which has no multisample resolve.
        return look(uv + across * max(k, lone * lone * (EDGES == 3 ? 0.32 : 0.55)));
      }
      #endif
      // Four soft samples, weighted by distance, so that shadows do not bleed over edges
      float shade(vec2 uv) {
        float z = min(zAt(uv) / 60.0, 1.0), sum = 0.0001, all = 0.0001;
        for (int i = 0; i < 4; i++) {
          vec2 a = texture2D(corners, uv + (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * half0).rg;
          float w = 1.0 / (0.004 + abs(a.g - z));
          sum += a.r * w; all += w;
        }
        return mix(sum / all, 1.0, smoothstep(0.55, 1.0, z));
      }
      #ifdef AIR
      ${spread}
      #endif
      #ifdef FINE
      // Rain drops on the glass, only near the edges: each cell holds one that lands, clings, slides down and dries.
      vec3 drops(vec2 uv) {
        vec3 sum = vec3(0.0);
        for (int k = 0; k < 2; k++) {
          float n = k == 0 ? 6.0 : 11.0;
          vec2 p = uv * vec2(wide, 1.0) * n + float(k) * 7.3, id = floor(p), q = fract(p) - 0.5;
          float r = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453), t = time * (0.09 + 0.06 * r) + r * 17.0, age = fract(t);
          float s = fract(sin(dot(id + floor(t) * 3.1, vec2(269.5, 183.3))) * 43758.5453);
          float size = (0.07 + 0.13 * fract(s * 7.7)) * smoothstep(0.0, 0.03, age) * smoothstep(1.0, 0.7, age) * step(s, 0.2);
          if (size < 0.004) continue;
          vec2 o = q - (vec2(fract(s * 13.7), fract(s * 31.3)) - 0.5) * 0.55 + vec2(sin(age * 9.0 + r * 6.0) * 0.02, age * age * 0.3 * fract(s * 5.0));
          o.y *= 0.82;
          float d = length(o) / size;
          if (d < 1.0) sum = vec3(o / size, 1.0) * smoothstep(1.0, 0.88, d);
        }
        return sum;
      }
      #endif
      // Reflections inside the lens when the sun is in the picture
      vec3 ghosts(vec2 uv) {
        vec2 axis = vec2(0.5) - sun, k = vec2(wide, 1.0); vec3 g = vec3(0.0);
        for (int i = 0; i < 5; i++) {
          float f = float(i), size = 0.02 + 0.035 * fract(f * 0.618 + 0.2);
          float d = length((uv - sun - axis * (0.55 + f * 0.42)) * k) / size;
          g += mix(vec3(1.0, 0.75, 0.45), vec3(0.45, 0.8, 1.0), fract(f * 0.37)) * (smoothstep(1.0, 0.86, d) * 0.4 + smoothstep(0.16, 0.0, abs(d - 0.93)) * 0.5) * (0.4 + 0.6 * fract(f * 0.71));
        }
        return g * 0.035;
      }
      void main() {
        vec2 mid = uv0 - vec2(0.5, 0.56);
        #ifdef FINE
          vec3 drop = vec3(0.0);
          vec2 uv1 = uv0;
          if (rain > 0.02) {
            drop = drops(uv0) * smoothstep(0.33, 0.45, max(abs(mid.x), mid.y)) * smoothstep(0.02, 0.4, rain);
            // A drop is a tiny lens that shows a wide view upside down.
            uv1 = abs(uv0 - drop.xy * vec2(0.07 / wide, 0.07));
            uv1 = 1.0 - abs(1.0 - uv1);
          }
          #define uv0 uv1
        #endif
        vec3 c = look(uv0);
        if (sharp > 0.0) {
          #ifdef FINE
            vec2 px1 = px * (1.0 + drop.z * 2.0); float crisp = mix(sharp, -0.8, drop.z);
          #else
            vec2 px1 = px; float crisp = sharp;
          #endif
          vec3 a = look(uv0 + vec2(px1.x, 0.0)), b = look(uv0 - vec2(px1.x, 0.0)), d = look(uv0 + vec2(0.0, px1.y)), e = look(uv0 - vec2(0.0, px1.y));
          vec3 lo = min(c, min(min(a, b), min(d, e))), hi = max(c, max(max(a, b), max(d, e)));
          vec3 fine = clamp(c + (c - (a + b + d + e) * 0.25) * crisp, lo * 0.9, hi * 1.1);
          #ifdef EDGES
            vec3 even = smoothed(uv0, c, bright(a), bright(b), bright(d), bright(e));
            c = even == c ? fine : even;
          #else
            c = fine;
          #endif
        }
        vec3 dusk = hasCorners > 0.5 ? mix(vec3(0.52, 0.5, 0.6), vec3(1.0), shade(uv0)) : vec3(1.0), haze = vec3(0.0);
        c *= dusk;
        #ifdef AIR
          haze = spread0(air0, airSize, uv0, zAt(uv0));
          c = max(c + haze, 0.0);
        #endif
        float j = grain(gl_FragCoord.xy + fract(time) * 61.0);
        // Speed blur towards the edges
        if (fx.x > 0.01) {
          float far = smoothstep(0.12, 0.62, length(mid)) * fx.x;
          if (far > 0.01) {
            vec3 own = texture2D(map, uv0).rgb, s = own;
            // Pixels on the edge of a roof are half sky, so the neighbours decide what is sky.
            float close = zAt(uv0);
            for (int i = 0; i < 4; i++) close = min(close, zAt(uv0 + (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0) * px * 1.6));
            // The sky is too far away to rush past: it only takes on what stands in front of it. Smeared like the rest, the
            // moon becomes an egg and the stars dashes.
            if (close > 300.0) {
              for (int i = 0; i < 8; i++) { vec2 at = uv0 - mid * far * 0.02 * (float(i) + j); s += zAt(at) > 300.0 ? own : texture2D(map, at).rgb; }
            } else {
              for (int i = 1; i < 9; i++) s += texture2D(map, uv0 - mid * far * 0.16 * (float(i) + j - 0.5) / 8.0).rgb;
            }
            // The samples come straight from the scene and still need the shade and the air of the other steps. The blur
            // fades in, else its border would show as an ellipse.
            c = mix(c, max(s / 9.0 * dusk + haze, 0.0), smoothstep(0.01, 0.06, far));
          }
        }
        // Depth of field for the calm views
        if (lens.x > 0.01) {
          float z = zAt(uv0); float r = clamp((z - lens.y - 1.4) / 14.0, 0.0, 1.0) * lens.x;
          if (r > 0.02) {
            vec3 s = c; float all = 1.0; float a = j * 6.283;
            for (int i = 1; i <= LENS_STEPS; i++) {
              a += 2.39996;
              float d = sqrt(float(i) / float(LENS_STEPS)) * r * 13.0;
              vec2 at = uv0 + vec2(cos(a), sin(a)) * d * px * lens.x * 1.4;
              float w = smoothstep(lens.y + 0.4, lens.y + 1.6, zAt(at));
              vec3 t = min(texture2D(map, at).rgb, vec3(5.0));
              w *= 1.0 + dot(t, vec3(0.2));
              s += t * w; all += w;
            }
            c = s / all;
          }
        }
        vec3 b = texture2D(bloom, uv0).rgb;
        c += b * grade.z;
        if (hasRays > 0.5) c += texture2D(rays, uv0).rgb * grade.w;
        if (flare > 0.01) c += ghosts(uv0) * sunColor * flare;
        #ifdef FINE
          // Dust on the glass shines up where a lot of light falls in.
          c += b * texture2D(dust, uv0 * vec2(wide, 1.0) * 0.8).r * grade.z * 1.5;
          c += smoothstep(0.35, 0.9, dot(drop.xy, vec2(-0.45, 0.8))) * drop.z * (b + 0.25) * 0.6;
        #endif
        c *= exposure * tint;
        #ifdef EYE
          c *= texture2D(eye, vec2(0.5)).b;
        #endif
        c = tone(c);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        // Strong colours in the light, calm ones in the shade: otherwise the blue of the sky would drown the street.
        c = max(mix(vec3(l), c, mix(min(grade.y, 0.74), grade.y, smoothstep(0.05, 0.36, l))), 0.0);
        // Each town has its own film: colour of the shadows and of the lights
        c *= mix(deep, lofty, smoothstep(0.02, 0.85, l));
        // The line for more contrast would cut off dark channels at zero, so a gentler one takes over down there. Not in
        // brighter things: the night sky may be pure blue.
        vec3 low = c * 0.4 * smoothstep(0.08, 0.025, l);
        c = min(max(mix(low, mix(vec3(0.42), c, 1.0 + (grade.x - 1.0) * 0.6), smoothstep(0.0, 0.06, c)), low), 1.0);
        c = mix(c, c * c * (3.0 - 2.0 * c), clamp(grade.x - 1.0, 0.0, 1.0) * 2.0);
        #ifdef EYE
          c *= 1.0 - smoothstep(0.42, 1.05, length(mid * vec2(0.9, 1.0))) * 0.26;
        #else
          c *= 1.0 - smoothstep(0.42, 1.05, length(mid * vec2(0.9, 1.0))) * 0.42;
        #endif
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (j - 0.5) / 160.0;
      }`,
      {
        map: tex(), bloom: tex(), rays: tex(), depth: tex(), corners: tex(), air0: tex(), eye: tex(), dust: tex(), airSize: { value: new Vector2() }, rain: { value: 0 }, deep: { value: look.now.deep }, lofty: { value: look.now.lofty }, half0: { value: new Vector2() }, hasCorners: { value: 0 }, sharp: { value: 0 }, flare: { value: 0 }, wide: { value: 1 }, px: { value: new Vector2() }, sun: { value: new Vector2() }, tint: { value: look.now.tint }, sunColor: { value: new Vector3() },
        grade: { value: new Vector4() }, fx: { value: new Vector4() }, lens: { value: new Vector2() }, range: { value: new Vector2(0.1, 420) }, time: { value: 0 }, hasRays: { value: 0 }, exposure: { value: 1 },
      },
    )
  }
  // 0 draws straight to the screen, 1 adds glow and colours, 2 light in the air, light shafts and the eye that gets used
  // to the dark, 3 indirect light, calm edges, depth of field and a real lens.
  quality(level) {
    this.level = level
    this.last.defines = level > 2 ? { FINE: 1, EYE: 1, LENS_STEPS: 45 }
      : level > 1 ? { AIR: 1, EYE: 1, EDGES: 8, LENS_STEPS: 45 }
      : { EDGES: 3, LENS_STEPS: 12 }
    this.last.needsUpdate = true
    if (level > 2) this.dust ??= dirt()
    this.last.uniforms.dust.value = this.dust || null
  }
  resize(w, h) {
    this.free()
    const { level, renderer } = this
    renderer.toneMapping = level ? NoToneMapping : NeutralToneMapping
    this.view.fresh = true
    if (!level) return
    const gl = renderer.getContext()
    const target = (x, y, more) => new WebGLRenderTarget(Math.max(2, Math.round(x)), Math.max(2, Math.round(y)), { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, ...more })
    const near = { minFilter: NearestFilter, magFilter: NearestFilter }
    // Medium smooths edges in the final pass instead of keeping a multisample
    // HDR image and resolving both colour and depth every frame.
    if (level > 1) this.most ??= Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || []))
    this.main = target(w, h, { depthBuffer: true, samples: level > 1 ? Math.min(this.most, 4) : 0 })
    this.main.depthTexture = new DepthTexture(this.main.width, this.main.height, UnsignedIntType)
    const steps = level > 2 ? 7 : level > 1 ? 5 : 4
    const glow = (_, i) => {
      const scale = (level === 1 ? 3 : 2) * 2 ** i
      return target(w / scale, h / scale)
    }
    this.chain = Array.from({ length: steps }, glow)
    this.wide = Array.from({ length: steps - 1 }, glow)
    this.dim = level === 2 ? target(w / 2, h / 2, { format: RGFormat }) : null
    this.dimmer = level === 2 ? target(w / 2, h / 2, { format: RGFormat }) : null
    this.beams = level > 1 ? [target(w / 4, h / 4), target(w / 4, h / 4)] : []
    if (level < 2) return
    this.glass.resize(this.main.width, this.main.height, this.main.depthTexture)
    this.eye.resize()
    this.air.resize(target, near, w, h, level)
    if (level < 3) return
    this.lit = target(w, h)
    this.light.resize(target, near, w, h)
    this.still.resize(target, this.main.width, this.main.height, this.main.depthTexture)
  }
  free() {
    this.main?.depthTexture.dispose()
    for (const t of [this.main, ...(this.chain || []), ...(this.wide || []), ...(this.beams || []), this.dim, this.dimmer, this.lit]) t?.dispose()
    this.main = this.dim = this.dimmer = this.lit = null
    this.chain = this.wide = this.beams = null
    for (const p of [this.air, this.light, this.still, this.eye, this.glass]) p.free()
  }
  // Rain, leaves and sparks: "things" are drawn at the end on the best level. All others see them as before.
  mark(camera, things) {
    this.flying = things
    for (const t of things) t.layers.set(QUICK)
    camera.layers.enable(QUICK)
  }
  // For run-warm.js: every pass that this level uses, as a scene of its own, and where it draws to
  passes() {
    if (!this.level) return []
    const more = this.level > 2 ? [...this.light.all, ...this.still.all] : this.level > 1 ? [this.corners, this.soft] : []
    if (this.level > 1) more.push(this.mask, this.shaft, ...this.air.all, this.eye.look, this.glass.copy)
    const glass = this.glass.to ? [[this.glass.scene, this.glass.to]] : []
    return glass.concat([...[this.down, this.up, ...more].map((m) => [m, this.chain[0]]), [this.last, null]].map(([m, to]) => [this.sheet(m), to]))
  }
  sheet(material) {
    const mesh = new Mesh(this.screen.quad.geometry, material)
    mesh.frustumCulled = false
    return new Scene().add(mesh)
  }
  draw(material, to) {
    this.screen.draw(material, to)
  }
  // The picture of the best level: scene, indirect light, air, calm edges, then everything that flies past
  best(scene, camera) {
    const { renderer, main, view, light, air, still, screen, lit, fx, quick } = this
    camera.layers.disable(QUICK)
    // The grain of the soft shadows changes with every picture, so that time can smooth it.
    this.look.u.uShBlur.value.w = ((view.count % 32) * 0.618034) % 1
    renderer.setRenderTarget(main)
    renderer.render(scene, camera)
    camera.layers.enable(QUICK)
    light.look(screen, main)
    light.draw(screen)
    air.draw(screen, main, this.sun)
    light.blend(screen, main, air.now, lit)
    // The smear lasts as long as the shutter of a film camera is open, no matter how many pictures a second there are.
    const now = this.look.u.uTime.value
    const step = Math.max(0.004, now - (this.last0 ?? now))
    this.last0 = now
    still.draw(screen, lit, main.depthTexture, light.now, light.before, fx.rush * Math.min(1, 0.009 / step))
    if (this.flying?.some((t) => t.visible)) {
      quick.matrixWorld.copy(camera.matrixWorld)
      quick.matrixWorldInverse.copy(camera.matrixWorldInverse)
      quick.projectionMatrix.copy(camera.projectionMatrix)
      quick.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
      const { shadowMap } = renderer
      const { autoUpdate } = shadowMap
      shadowMap.autoUpdate = renderer.autoClear = scene.matrixWorldAutoUpdate = false
      renderer.setRenderTarget(still.clean)
      renderer.render(scene, quick)
      renderer.autoClear = scene.matrixWorldAutoUpdate = true
      shadowMap.autoUpdate = autoUpdate
    }
    return still.clean
  }
  render(scene, camera) {
    const { renderer, look, fx, level, view, air } = this
    if (!level) {
      renderer.toneMappingExposure = look.now.exposure
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      return
    }
    const best = level > 2
    if (level > 1) view.begin(camera, fx.fox, this.main.width, this.main.height, best)
    air.vault.copy(fx.gold)
    let shown = this.main
    if (best) shown = this.best(scene, camera)
    else {
      renderer.setRenderTarget(this.main)
      renderer.render(scene, camera)
      if (level > 1) air.draw(this.screen, this.main, this.sun)
    }
    if (level > 1) shown = this.glass.draw(this.screen, shown, camera, view.u.uVShift.value)
    if (level > 1) this.eye.draw(this.screen, shown, look.u.uTime.value, view.cut)
    if (this.dim) {
      const u = this.corners.uniforms
      const up = Math.tan((camera.fov * Math.PI) / 360)
      u.depth.value = this.main.depthTexture
      u.px.value.set(1 / this.main.width, 1 / this.main.height)
      u.range.value.set(camera.near, camera.far)
      u.view.value.set(up * camera.aspect, up)
      u.taps.value = 7
      this.draw(this.corners, this.dimmer)
      this.soft.uniforms.map.value = this.dimmer.texture
      this.soft.uniforms.px.value.set(1 / this.dim.width, 1 / this.dim.height)
      this.draw(this.soft, this.dim)
    }
    let from = shown
    this.chain.forEach((to, i) => {
      const { map, px, first } = this.down.uniforms
      map.value = from.texture
      px.value.set(1 / from.width, 1 / from.height)
      first.value = i ? 0 : 1
      this.draw(this.down, to)
      from = to
    })
    for (let i = this.chain.length - 2; i >= 0; i--) {
      const u = this.up.uniforms
      u.map.value = this.chain[i].texture
      u.wide.value = from.texture
      u.px.value.set(1 / from.width, 1 / from.height)
      this.draw(this.up, this.wide[i])
      from = this.wide[i]
    }
    const sun = this.sunAt.copy(look.now.dir).multiplyScalar(200).add(camera.position).project(camera)
    const inView = sun.z < 1 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(sun.x), Math.abs(sun.y)) - 0.9) / 0.8) : 0
    const u = this.last.uniforms
    u.sun.value.set(sun.x / 2 + 0.5, sun.y / 2 + 0.5)
    const beams = this.beams.length > 0 && inView > 0.01
    if (beams) {
      const [a, b] = this.beams
      this.mask.uniforms.map.value = shown.texture
      this.mask.uniforms.depth.value = this.main.depthTexture
      this.mask.uniforms.sun.value.copy(u.sun.value)
      this.mask.uniforms.aspect.value = camera.aspect
      this.draw(this.mask, a)
      const s = this.shaft.uniforms
      s.sun.value.copy(u.sun.value)
      s.map.value = a.texture
      s.reach.value = 0.85
      this.draw(this.shaft, b)
      s.map.value = b.texture
      s.reach.value = 0.22
      this.draw(this.shaft, a)
      u.rays.value = a.texture
    }
    u.hasRays.value = beams ? 1 : 0
    u.hasCorners.value = this.dim ? 1 : 0
    if (this.dim) {
      u.corners.value = this.dim.texture
      u.half0.value.set(1 / this.dim.width, 1 / this.dim.height)
    }
    if (level > 1) {
      u.eye.value = this.eye.now.texture
      u.air0.value = air.now.texture
      u.airSize.value.set(air.now.width, air.now.height)
    }
    u.rain.value = fx.rain
    // On Medium recover fine texture contrast using the four taps above.
    // Smoothed silhouettes keep their antialiasing.
    u.sharp.value = best ? 0.42 : level === 1 ? 0.36 : 0.18
    u.flare.value = beams && fx.flare ? inView * (1 - look.now.night * 0.7) : 0
    u.sunColor.value.set(look.now.sun.r, look.now.sun.g, look.now.sun.b).multiplyScalar(look.now.power * 0.5)
    u.wide.value = camera.aspect
    u.map.value = shown.texture
    u.depth.value = this.main.depthTexture
    u.bloom.value = from.texture
    u.px.value.set(1 / this.main.width, 1 / this.main.height)
    u.grade.value.set(look.now.contrast, look.now.colour, 0.55 + look.now.night * 0.35, inView * 0.3)
    u.fx.value.set(best ? 0 : fx.rush, fx.shock, 0, 0)
    u.lens.value.set(best ? fx.focus : 0, fx.distance)
    u.range.value.set(camera.near, camera.far)
    u.time.value = look.u.uTime.value
    u.exposure.value = look.now.exposure
    this.draw(this.last, null)
    if (level > 1) view.end(camera)
  }
  dispose() {
    this.free()
    this.dust?.dispose()
    for (const p of [this.air, this.light, this.still, this.eye, this.glass, this.screen]) p.dispose()
    for (const m of [this.down, this.up, this.mask, this.shaft, this.corners, this.soft, this.last]) m.dispose()
  }
}
