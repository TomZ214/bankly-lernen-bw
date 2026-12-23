import { BufferAttribute, BufferGeometry, DataTexture, FloatType, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshDepthMaterial, NearestFilter, RGBAFormat } from 'three'
import { shorten } from './run-row'
import { solid } from './run-surface'

// Moving figures: people, animals and pieces of broken things. The processor works out all bones and writes them into one
// small picture, one row for each figure: 4 points with its colours and mood, then 3 points (rows of a matrix) per bone.
// So any number of figures with the same shape needs one draw call.
export const BONES = 20
const HEAD = 4
const WIDE = HEAD + BONES * 3
const posed = /* glsl */ `
uniform highp sampler2D uRig;
attribute float _row;
attribute vec4 _bone;
void posed(vec3 at, inout vec3 p, inout vec3 n) {
  int row0 = int(_row + 0.5);
  ivec2 b0 = ivec2(_bone.xy * 63.0 + 0.5) * 3 + ${HEAD};
  vec4 r0 = texelFetch(uRig, ivec2(b0.x, row0), 0), r1 = texelFetch(uRig, ivec2(b0.x + 1, row0), 0), r2 = texelFetch(uRig, ivec2(b0.x + 2, row0), 0);
  if (_bone.z > 0.02) {
    r0 = mix(r0, texelFetch(uRig, ivec2(b0.y, row0), 0), _bone.z);
    r1 = mix(r1, texelFetch(uRig, ivec2(b0.y + 1, row0), 0), _bone.z);
    r2 = mix(r2, texelFetch(uRig, ivec2(b0.y + 2, row0), 0), _bone.z);
  }
  vec4 q = vec4(at, 1.0);
  p = vec3(dot(r0, q), dot(r1, q), dot(r2, q));
  n = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n));
  n /= max(length(n), 0.0001);
}
`
// Goes to the start of "move" of any material: afterwards everything works with the moved point and its direction.
export const riggedHead = posed
export const rigged = /* glsl */ `
  vec3 turned0 = objectNormal;
  posed(position, transformed, turned0);
  transformedNormal = normalize((viewMatrix * vec4(turned0, 0.0)).xyz);
  vNormal = transformedNormal;
`

export class Rig {
  constructor(rows) {
    this.data = new Float32Array(WIDE * rows * 4)
    this.texture = new DataTexture(this.data, WIDE, rows, RGBAFormat, FloatType)
    this.texture.minFilter = this.texture.magFilter = NearestFilter
    this.free = Array.from({ length: rows }, (_, i) => rows - 1 - i)
    this.world = new Float32Array(BONES * 12)
    this.uniforms = { uRig: { value: this.texture } }
  }
  // A row for a new figure, or -1 if all are taken
  take() {
    return this.free.length ? this.free.pop() : -1
  }
  give(row) {
    this.data.fill(0, row * WIDE * 4, (row + 1) * WIDE * 4)
    this.free.push(row)
  }
  note(row, at, x, y, z, w) {
    const i = row * WIDE * 4 + at
    const { data } = this
    data[i] = x
    data[i + 1] = y
    data[i + 2] = z
    data[i + 3] = w
  }
  // The place of the whole figure. Bones without a parent hang on it.
  root(x, y, z, turn, size, pitch = 0, roll = 0) {
    const r = this.base ??= new Float32Array(12)
    turns(r, pitch, turn, roll, size, size, size)
    r[3] = x
    r[7] = y
    r[11] = z
  }
  // One bone: turned by x, y, z (first z, then x, then y) around its joint. "joints" are the places in the resting figure.
  // moved: shift in the space of the parent. upright: keeps the direction of the whole figure instead of its parent's.
  bone(row, joints, i, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, mx = 0, my = 0, mz = 0, upright = false) {
    turns(turn, x, y, z, sx, sy, sz)
    this.hang(row, joints, i, parent, mx, my, mz, upright)
  }
  // The same for joints that bend around one slanted line in the plane of the picture, like elbows
  bend(row, joints, i, parent, ax, ay, angle) {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    const k = 1 - c
    turn[0] = c + ax * ax * k
    turn[1] = turn[4] = ax * ay * k
    turn[2] = ay * s
    turn[5] = c + ay * ay * k
    turn[6] = -ax * s
    turn[8] = -ay * s
    turn[9] = ax * s
    turn[10] = c
    this.hang(row, joints, i, parent, 0, 0, 0, false)
  }
  hang(row, joints, i, parent, mx, my, mz, upright) {
    const w = this.world
    const j = joints[i]
    const o = i * 12
    let px = j[0] + mx
    let py = j[1] + my
    let pz = j[2] + mz
    let p = this.base
    let q = 0
    if (parent >= 0) {
      p = w
      q = parent * 12
      px -= joints[parent][0]
      py -= joints[parent][1]
      pz -= joints[parent][2]
    }
    const d = upright ? this.base : p
    const e = upright ? 0 : q
    for (let r = 0; r < 12; r += 4) {
      const a = d[e + r]
      const b = d[e + r + 1]
      const c = d[e + r + 2]
      w[o + r] = a * turn[0] + b * turn[4] + c * turn[8]
      w[o + r + 1] = a * turn[1] + b * turn[5] + c * turn[9]
      w[o + r + 2] = a * turn[2] + b * turn[6] + c * turn[10]
      w[o + r + 3] = p[q + r] * px + p[q + r + 1] * py + p[q + r + 2] * pz + p[q + r + 3]
    }
    this.send(row, i, j[0], j[1], j[2])
  }
  // Writes a bone into the picture so that it moves points of the resting figure.
  send(row, i, x, y, z) {
    const w = this.world
    const o = i * 12
    const { data } = this
    let at = (row * WIDE + HEAD + i * 3) * 4
    for (let r = o; r < o + 12; r += 4) {
      data[at++] = w[r]
      data[at++] = w[r + 1]
      data[at++] = w[r + 2]
      data[at++] = w[r + 3] - w[r] * x - w[r + 1] * y - w[r + 2] * z
    }
  }
  // A loose piece: its middle goes to x, y, z.
  loose(row, i, j, x, y, z, q, size) {
    const w = this.world
    const o = i * 12
    const [a, b, c, d] = [q.x, q.y, q.z, q.w]
    w[o] = (1 - 2 * (b * b + c * c)) * size
    w[o + 1] = 2 * (a * b - c * d) * size
    w[o + 2] = 2 * (a * c + b * d) * size
    w[o + 4] = 2 * (a * b + c * d) * size
    w[o + 5] = (1 - 2 * (a * a + c * c)) * size
    w[o + 6] = 2 * (b * c - a * d) * size
    w[o + 8] = 2 * (a * c - b * d) * size
    w[o + 9] = 2 * (b * c + a * d) * size
    w[o + 10] = (1 - 2 * (a * a + b * b)) * size
    w[o + 3] = x
    w[o + 7] = y
    w[o + 11] = z
    this.send(row, i, j[0], j[1], j[2])
  }
  upload() {
    this.texture.needsUpdate = true
  }
  dispose() {
    this.texture.dispose()
  }
}
const turn = new Float32Array(12)
// Matrix for "first z, then x, then y", with a size for each axis
function turns(m, x, y, z, sx, sy, sz) {
  const a = Math.cos(x)
  const b = Math.sin(x)
  const c = Math.cos(y)
  const d = Math.sin(y)
  const e = Math.cos(z)
  const f = Math.sin(z)
  m[0] = (c * e + d * f * b) * sx
  m[1] = (d * e * b - c * f) * sy
  m[2] = a * d * sz
  m[4] = a * f * sx
  m[5] = a * e * sy
  m[6] = -b * sz
  m[8] = (c * f * b - d * e) * sx
  m[9] = (d * f + c * e * b) * sy
  m[10] = a * c * sz
}

// Many figures with the same shape. show() lists the rows that are to be drawn in this picture.
export class Troupe {
  constructor(scene, geometry, count, material, shade) {
    const g = new BufferGeometry()
    for (const [name, a] of Object.entries(geometry.attributes)) g.setAttribute(name, a)
    g.setIndex(geometry.index)
    g.setAttribute('_row', new InstancedBufferAttribute(new Float32Array(count), 1))
    const mesh = (this.mesh = new InstancedMesh(g, material, count))
    const one = new Matrix4()
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, one)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.count = 0
    mesh.customDepthMaterial = shade
    shorten(mesh)
    this.rows = g.attributes._row
    this.n = 0
    scene.add(mesh)
  }
  begin() {
    this.n = 0
    this.mesh.casts = this.mesh.near = 0
    this.fresh = false
  }
  // Those that throw a shadow have to come first.
  add(row, casts = false) {
    const { array } = this.rows
    if (this.n >= array.length) return
    if (array[this.n] !== row) {
      array[this.n] = row
      this.fresh = true
    }
    this.n++
    // Only those near Fino have a shadow and a reflection.
    if (casts) this.mesh.casts = this.mesh.near = this.n
  }
  end() {
    const { mesh } = this
    mesh.count = this.n
    mesh.visible = this.n > 0
    if (this.fresh) this.rows.needsUpdate = true
  }
  dispose() {
    this.mesh.dispose()
    this.mesh.geometry.dispose()
  }
}

// Shadows of moving figures
export function rigShade(rig) {
  const m = new MeshDepthMaterial()
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, rig.uniforms)
    s.vertexShader = posed + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 turned0 = vec3(0.0, 1.0, 0.0);\nposed(position, transformed, turned0);')
  }
  m.customProgramCacheKey = () => 'rigshade'
  return m
}

// Skin of people and animals. Kinds in _mat.w: 0.25 fur, 0.375 balloon, 0.5 eye, 0.75 cloth, 1 lantern. _mat.z picks the
// colour of the cloth: 0.5 first, 1 second.
export function folkPaint(look, rig) {
  return solid(look, { vertexColors: true, roughness: 1 }, {
    name: 'folk',
    mats: true,
    head: riggedHead + 'varying vec4 vMood, vLid; varying vec3 vRest, vSide;\n',
    move: rigged + /* glsl */ `
      int row0 = int(_row + 0.5);
      vMood = texelFetch(uRig, ivec2(0, row0), 0);
      vec4 first = texelFetch(uRig, ivec2(1, row0), 0), second = texelFetch(uRig, ivec2(2, row0), 0);
      vLid = texelFetch(uRig, ivec2(3, row0), 0);
      vRest = position;
      vSide = normal;
      float kind0 = vMat.w;
      if (kind0 < 0.45 || kind0 > 0.55) {
        vColor.rgb *= vMat.z > 0.75 ? second.rgb : vMat.z > 0.25 ? first.rgb : vec3(1.0);
        // The pattern belongs to the first cloth, everything else is plain.
        vLid.w = vMat.z > 0.25 && vMat.z < 0.75 ? first.w : 0.0;
        if (kind0 > 0.2 && kind0 < 0.3) vColor.rgb *= second.w;
      }
      vMat.z = 0.0;`,
    headFragment: 'varying vec4 vMood, vLid; varying vec3 vRest, vSide;\n#ifdef RICH\nuniform highp sampler2DArray uStuff;\n#endif',
    color: /* glsl */ `
      vec2 gloss0 = vec2(0.8, 0.0);
      float kind = vMat.w, seen = length(vWorld - uEye);
      vec3 ray0 = (vWorld - uEye) / max(seen, 0.01);
      float close0 = smoothstep(16.0, 5.0, seen);
      // Height of folds, threads and tufts in metres
      float fold0 = 0.0;
      #ifdef RICH
        vec3 side0 = vSide * vSide + 0.001;
        side0 /= side0.x + side0.y + side0.z;
      #endif
      if (kind > 0.45 && kind < 0.55) {
        // Eye: white, iris, pupil and two highlights; the lid comes down over it.
        vec2 e = (diffuseColor.rg - 0.5) * 2.0;
        float s = diffuseColor.b > 0.5 ? 1.0 : -1.0;
        float px = fwidth(e.y) + 0.004;
        vec2 q = (e - vMood.xy) * vec2(1.0, 0.86);
        float r = length(q);
        vec3 iris = mix(vec3(0.05, 0.018, 0.012), vec3(0.34, 0.13, 0.04), smoothstep(0.1, -0.5, q.y));
        vec3 c = mix(iris, vec3(0.93, 0.92, 0.9), smoothstep(0.60 - px, 0.60 + px, r));
        c = mix(vec3(0.006, 0.004, 0.005), c, smoothstep(0.40 - px, 0.40 + px, r));
        c *= 0.62 + 0.38 * smoothstep(1.02, 0.55, e.y);
        float shine0 = smoothstep(0.20 + px, 0.20 - px, length(q - vec2(-0.20, 0.26))) + 0.6 * smoothstep(0.10 + px, 0.10 - px, length(q - vec2(0.22, -0.24)));
        float rim = mix(1.16, -1.05, vMood.z) - 0.20 * e.x * e.x + 0.10 * e.x * s;
        float low = mix(-1.3, -0.55, vMood.w) - 0.1 * e.x * e.x;
        float skin = max(smoothstep(rim - px, rim + px, e.y), smoothstep(low + px, low - px, e.y));
        float lash = smoothstep(0.17, 0.05, abs(e.y - rim + 0.04)) + smoothstep(0.90, 1.0, length(e));
        diffuseColor.rgb = mix(mix(c, vec3(1.6), min(shine0, 1.0)), vLid.rgb, skin);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.008, 0.01), min(lash, 1.0) * step(0.0, 1.25 - rim * 0.3));
        gloss0 = vec2(mix(0.08, 0.8, skin), min(shine0, 1.0) * (1.0 - skin));
      } else if (kind > 0.2 && kind < 0.3) {
        // Short fur: fine strands and soft patches
        vec2 round0 = vec2(atan(vRest.x, vRest.z + 0.001) * 0.2, vRest.y + abs(vRest.x) * 0.5);
        float hair = noise2(round0 * vec2(330.0, 62.0)) * 0.6 + noise2(round0 * vec2(170.0, 34.0) + 9.0) * 0.4;
        diffuseColor.rgb *= mix(1.0, 0.8 + 0.4 * hair, close0) * (0.93 + 0.14 * noise2(vRest.xy * 9.0 + vRest.z * 7.0));
        #ifdef RICH
          // Tufts: deep between them, paler at their tips
          float tuft = noise2(round0 * vec2(120.0, 26.0) + noise2(vRest.xy * 21.0) * 2.0);
          fold0 = (tuft * 0.006 + hair * 0.0022) * close0;
          diffuseColor.rgb *= mix(1.0, 0.68 + 0.56 * tuft, close0);
        #endif
      } else if (kind > 0.7 && kind < 0.8) {
        float p0 = vLid.w;
        vec2 w0 = vec2(vRest.x + vRest.z * 0.4, vRest.y);
        float small = smoothstep(34.0, 18.0, seen);
        if (p0 > 0.5 && p0 < 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.86, 0.78), 0.86 * smoothstep(0.42, 0.5, abs(fract(w0.y * 13.0) - 0.5) * 2.0 - 0.02) * small);
        else if (p0 > 1.5 && p0 < 2.5) { vec2 k0 = step(0.5, fract(w0 * 11.0)); diffuseColor.rgb *= mix(1.0, mix(1.35, 0.42, (k0.x + k0.y) * 0.5), small); }
        else if (p0 > 2.5) { vec2 k0 = fract(w0 * 10.0 + vec2(0.5 * step(0.5, fract(w0.y * 5.0)), 0.0)) - 0.5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.92, 0.85), smoothstep(0.24, 0.18, length(k0)) * small); }
        #ifdef RICH
          // Woven threads, and folds where the cloth hangs
          vec4 weave = texture(uStuff, vec3(vRest.zy / 0.2, 5.0)) * side0.x + texture(uStuff, vec3(vRest.xz / 0.2, 5.0)) * side0.y + texture(uStuff, vec3(vRest.xy / 0.2, 5.0)) * side0.z;
          float hang = noise2(vec2(atan(vRest.x, vRest.z + 0.001) * 3.4, vRest.y * 5.0 + 3.0));
          fold0 = hang * 0.016 + weave.b * 0.0018 * close0;
          diffuseColor.rgb *= mix(1.0, 0.7 + 0.6 * weave.b, close0) * (0.76 + 0.42 * hang);
        #else
          diffuseColor.rgb *= mix(1.0, 0.86 + 0.28 * noise2(vRest.xy * 240.0 + vRest.zz * 170.0), close0);
        #endif
      }`,
    shade: 'if (kind > 0.45 && kind < 0.55) { roughnessFactor = gloss0.x; }',
    relief: /* glsl */ `
      #ifdef RICH
        vec3 px0 = dFdx(vWorld), py0 = dFdy(vWorld), rx0 = cross(py0, worldNormal), ry0 = cross(worldNormal, px0);
        float area0 = dot(px0, rx0);
        vec3 bent0 = abs(area0) * worldNormal - sign(area0) * (dFdx(fold0) * rx0 + dFdy(fold0) * ry0);
        if (seen < 22.0 && dot(bent0, bent0) > 1e-20) normal = normalize((viewMatrix * vec4(mix(worldNormal, normalize(bent0), 0.75), 0.0)).xyz);
      #endif`,
    glow: /* glsl */ `
      // By night the lanterns and windows around them brighten everybody a little.
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.68, 0.4) * 0.09 * uAir.z;
      if (kind > 0.95) totalEmissiveRadiance += diffuseColor.rgb * (0.35 + 2.6 * uAir.z) * (0.75 + 0.25 * abs(dot(ray0, worldNormal)));
      else if (kind > 0.45 && kind < 0.55) totalEmissiveRadiance += vec3(0.5) * gloss0.y;
      else if (kind > 0.3 && kind < 0.45) totalEmissiveRadiance += diffuseColor.rgb * uSunColor * 0.07 * pow(max(dot(ray0, uSunDir) * 0.5 + 0.5, 0.0), 3.0);`,
    // Fur and cloth catch the light at their edge, most of all when the sun stands behind them.
    finish: /* glsl */ `
      if (kind > 0.2 && kind < 0.3 || kind > 0.7 && kind < 0.8) {
        float edge = 1.0 - max(dot(-ray0, worldNormal), 0.0);
        float fuzz = edge * edge * edge * (kind < 0.3 ? 1.0 : 0.5);
        outgoingLight += (diffuseColor.rgb * 0.8 + 0.06) * fuzz * (skyLight(normalize(worldNormal + vec3(0.0, 0.5, 0.0)), 1.0) * uSky.w * 0.7 + uSunColor * 0.16 * pow(max(dot(ray0, uSunDir), 0.0), 2.0));
      }`,
    uniforms: { ...rig.uniforms, uHazy: { value: 1 } },
  })
}
// A geometry whose points keep the small numbers of the file: less memory, less to upload
export function packed(lists, index) {
  const g = new BufferGeometry()
  for (const [name, [array, size, norm]] of Object.entries(lists)) g.setAttribute(name, new BufferAttribute(array, size, norm))
  g.setIndex(new BufferAttribute(index, 1))
  return g
}
