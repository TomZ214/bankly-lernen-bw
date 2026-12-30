import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

// One indexed mesh per landmark. The ordinary town shaders supply the stone,
// plaster, slate and wind. No texture, extra shader or per-frame construction.
const red = 0xb95943,
  ochre = 0xd98055,
  cream = 0xffedc4,
  gold = 0xffc241
const slate = 0x294965,
  copper = 0x216478,
  glass = 0x243650

function model(build) {
  const pos = [],
    rgb = [],
    mat = [],
    index = []
  const tint = new Color()
  function face(colour, kind, ...points) {
    const start = pos.length / 3
    tint.setHex(colour)
    for (const p of points) {
      pos.push(...p)
      rgb.push(tint.r, tint.g, tint.b)
      mat.push(colour === gold ? 0.32 : 0.82, colour === gold ? 1 : 0, 0, kind / 32)
    }
    for (let i = 1; i < points.length - 1; i++) index.push(start, start + i, start + i + 1)
  }
  function block(x, y, z, w, h, d, colour, kind = 0, top = 1) {
    const corners = (a, b) => [
      [x - a, y, z + b],
      [x + a, y, z + b],
      [x + a, y, z - b],
      [x - a, y, z - b],
    ]
    const base = corners(w / 2, d / 2)
    const cap = corners((w * top) / 2, (d * top) / 2).map(([a, , b]) => [a, y + h, b])
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      if (top) face(colour, kind, base[i], base[j], cap[j], cap[i])
      else face(colour, kind, base[i], base[j], cap[j])
    }
    if (top) face(colour, kind, ...cap)
    if (y > 0) face(colour, kind, ...base.reverse())
  }
  // Circular cross sections from the base to the finial, given as [height, radius].
  function tower(x, z, colour, kind, profile, n = 12) {
    const point = ([y, r], a) => [x + r * Math.sin(a), y, z + r * Math.cos(a)]
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        b = ((i + 1) * 2 * Math.PI) / n
      for (let j = 1; j < profile.length; j++) {
        const lo = profile[j - 1],
          hi = profile[j]
        if (hi[1]) face(colour, kind, point(lo, a), point(lo, b), point(hi, b), point(hi, a))
        else face(colour, kind, point(lo, a), point(lo, b), point(hi, a))
      }
    }
  }
  // Recesses and trim are flat surfaces on the facades facing the road.
  function panel(x, y, z, w, h, colour) {
    face(colour, 0, [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z])
  }
  function windows(count, x, y, z, frame, step = 2.4) {
    for (let i = 0; i < count; i++) {
      const a = x + (i - (count - 1) / 2) * step
      panel(a, y, z + 0.03, 1.55, 2.42, frame)
      panel(a, y + 0.2, z + 0.06, 1.1, 2.03, glass)
      panel(a, y + 1.6, z + 0.09, 1.1, 0.11, frame)
    }
  }
  build({ face, block, tower, panel, windows })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
  g.setAttribute('_mat', new Float32BufferAttribute(mat, 4))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// The two white towers of the Alte Brücke frame the existing town sign.
// The nearest stone is outside the kerbs and above Fino's jump.
function brueckentor({ face, block, tower, panel }) {
  for (const x of [-5.95, 5.95]) {
    tower(x, 0, red, 6, [
      [-0.9, 1.9],
      [0.45, 1.9],
      [0.66, 1.7],
      [3.3, 1.7],
      [3.6, 1.82],
      [3.9, 1.52],
    ])
    tower(x, 0, cream, 1, [
      [3.9, 1.52],
      [10.35, 1.52],
    ])
    tower(x, 0, red, 6, [
      [10.35, 1.52],
      [10.6, 1.76],
      [10.83, 1.76],
      [10.95, 1.58],
    ])
    tower(x, 0, slate, 4, [
      [10.95, 1.58],
      [11.1, 1.95],
      [11.55, 1.55],
      [12.25, 1.29],
      [12.82, 1.27],
      [13.31, 1.04],
      [13.92, 0.38],
      [14.5, 0.19],
      [15.48, 0.07],
    ])
    tower(
      x,
      0,
      gold,
      0,
      [
        [15.46, 0.07],
        [15.69, 0.29],
        [15.93, 0.11],
        [16.8, 0],
      ],
      8,
    )
    for (const y of [5.1, 8.3]) {
      panel(x, y, 1.54, 0.81, 1.56, red)
      panel(x, y + 0.14, 1.57, 0.48, 1.33, glass)
      block(x, y, 1.54, 1.05, 0.16, 0.25, ochre)
    }
    for (const y of [4.1, 7.3, 10.1])
      tower(x, 0, ochre, 0, [
        [y, 1.54],
        [y + 0.14, 1.54],
      ])
  }
  const arc = (i, dz) => {
    const t = (i / 17 - 0.5) * Math.PI
    return [4.65 * Math.sin(t), 4.12 + 3.26 * Math.cos(t), dz]
  }
  for (let i = 0; i < 17; i++) {
    const a = arc(i, 1),
      b = arc(i + 1, 1),
      c = arc(i + 1, -1),
      d = arc(i, -1)
    const stone = i === 8 ? cream : i % 2 ? red : ochre
    face(stone, 6, a, b, [b[0], 8.36, 1], [a[0], 8.36, 1])
    face(stone, 6, d, c, b, a)
    face(red, 6, c, d, [d[0], 8.36, -1], [c[0], 8.36, -1])
  }
  block(0, 8.35, 0, 9.5, 0.33, 2.55, cream)
  block(0, 8.68, 0, 9.5, 0.64, 2.58, red, 6)
  block(0, 9.32, 0, 9.55, 0.24, 2.8, slate)
  for (let i = -3; i <= 3; i++) block(i * 1.25, 9.56, 0, 0.76, 0.55, 2.35, red, 6)
  // Sandstone pediment and a small shield in the colours of Baden.
  face(cream, 0, [-2.2, 9.54, 1.42], [2.2, 9.54, 1.42], [0, 11.02, 1.42])
  face(gold, 0, [-0.69, 9.9, 1.48], [-0.69, 8.77, 1.48], [0, 8.15, 1.48], [0.69, 8.77, 1.48], [0.69, 9.9, 1.48])
  face(0xcd3033, 0, [-0.69, 9.9, 1.5], [-0.69, 9.42, 1.5], [0.42, 8.54, 1.5], [0.69, 8.8, 1.5], [0.69, 8.95, 1.5])
}

// Sandstone ruins above the Neckar. The stepped gables and broken round
// tower have a broad silhouette, including at the lowest render quality.
function heidelbergerSchloss({ block, tower, windows }) {
  block(0, -2.5, 0, 34, 9, 33, 0x538646, 0, 0.94)
  block(0, 6.45, 0, 31.8, 3, 18, 0x98543d, 6)
  block(0, 9.45, 0, 32.4, 0.62, 18.55, ochre, 6)
  block(1, 10, 0, 22, 10.5, 11, 0xc86b4f, 6)
  for (const y of [10.45, 13.8, 17.1]) {
    windows(9, 1, y, 5.5, 0xffb67d)
    block(1, y + 2.7, 0, 22.7, 0.28, 11.7, ochre)
  }
  for (const x of [-5, 6.9]) {
    for (let i = 0; i < 4; i++) block(x, 20.5 + i * 1.35, 4.6, 8 - i * 2, 1.35, 1.8, red, 6)
    windows(2, x, 20.65, 5.5, ochre)
  }
  block(-11, 10, -2, 7, 10, 9, 0xac4936, 6)
  block(-11, 20, -2, 7.8, 5.3, 9.8, 0x803837, 4, 0.08)
  tower(
    12.4,
    4,
    red,
    6,
    [
      [10, 4.1],
      [17.6, 4.1],
      [18, 4.45],
      [18.6, 4.45],
      [18.6, 0],
    ],
    16,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    block(12.4 + 3.6 * Math.sin(a), 18.6, 4 + 3.6 * Math.cos(a), 1.2, i > 3 ? 1.7 : 0.65, 1.2, red, 6)
  }
  for (const x of [-16, -12, 9, 14, 18]) {
    const y = Math.abs(x) === 16 ? 7 : 4
    tower(
      x,
      10,
      x % 2 ? 0x347159 : 0x558a42,
      0,
      [
        [y - 3, 1],
        [y, 3],
        [y + 2, 2.7],
        [y + 4, 0],
      ],
      7,
    )
  }
}

// On the Neckar the opposite bank stays in sight beyond the castle. A
// repeated low-detail riverbank can share one draw call for the whole view.
function neckarufer({ block, tower, windows }) {
  block(0, -2, 0, 48, 4.2, 22, 0x97604d, 6)
  block(0, 2.2, 0, 48, 0.45, 22.3, 0x9ec855)
  block(0, 2.65, -4, 48, 8, 13, 0x538854, 0, 0.72)
  for (const [x, h, c] of [
    [-19, 7, cream],
    [-12, 8, 0xffbb81],
    [1, 6, 0xf5c079],
    [8, 7.5, cream],
    [17, 10, 0xf9a275],
  ]) {
    block(x, 2.62, 5.5, 6.6, h, 5.5, c, 1)
    block(x, 2.62 + h, 5.5, 7.1, 3.8, 6.1, 0x9b4439, 4, 0.22)
    for (let j = 0; j < Math.floor(h / 3); j++) windows(2, x, 3 + j * 3, 8.25, c)
  }
  for (const x of [-21, -16, -7, -4, 5, 11, 19, 22]) {
    const h = 6 + (Math.abs(x) % 4)
    tower(
      x,
      9,
      x % 2 ? 0x417747 : 0x628f3c,
      0,
      [
        [2.6, 1],
        [h - 2, 2.8],
        [h, 2.3],
        [h + 1.6, 0],
      ],
      6,
    )
  }
}

// The red sandstone pyramid on Karlsruhe's Marktplatz.
function pyramide({ block, face }) {
  for (let i = 0; i < 3; i++) block(0, i * 0.32, 0, 10 - i * 0.6, 0.32, 10 - i * 0.6, i === 1 ? red : ochre, 6)
  block(0, 0.96, 0, 8.4, 9.1, 8.4, red, 6, 0)
  const plaque = (w, y, h, offset, colour) => {
    const z = 4.2 + offset - ((y - 0.96) * 4.2) / 9.1
    const end = z - (h * 4.2) / 9.1
    face(colour, 0, [-w, y, z], [w, y, z], [w, y + h, end], [-w, y + h, end])
  }
  plaque(1.34, 2, 2.3, 0.03, ochre)
  plaque(1.15, 2.17, 1.96, 0.06, 0x6a3b33)
  for (let i = 0; i < 4; i++) plaque(i === 3 ? 0.53 : 0.85, 2.6 + i * 0.36, 0.09, 0.09, 0xffc681)
}

// Karlsruhe Palace with its recessed central tower, two ochre wings,
// slate roofs, rows of pilasters and a flag using the existing cloth shader.
function karlsruherSchloss({ block, tower, windows, face }) {
  const yellow = 0xf3b24e
  for (const x of [-13.5, 13.5, 0]) {
    const mid = x === 0
    const w = mid ? 11 : 16,
      h = mid ? 14 : 10.1,
      z = mid ? 3 : 0
    block(x, -0.1, z, w, h + 0.1, 9, yellow, 1)
    block(x, 0, z, w + 0.5, 0.81, 9.45, cream)
    block(x, h, z, w + 0.8, 0.56, 9.65, cream)
    block(x, h + 0.56, z, w + 1, 3.8, 10, slate, 4, 0.72)
    block(x, h + 4.36, z, (w + 1) * 0.72, 0.26, 7.4, copper)
    for (let i = 0; i < (mid ? 4 : 3); i++) windows(mid ? 4 : 6, x, 1.12 + i * 3.18, z + 4.5, cream, 2.5)
    for (const side of [-1, 1]) {
      block(x + side * (w / 2 - 0.35), 0.8, z + 4.52, 0.68, h - 0.8, 0.53, cream)
      block(x + side * (w / 2 - 0.35), h + 0.55, z + 4.47, 0.62, 1.38, 0.7, cream)
    }
  }
  tower(
    0,
    -6,
    yellow,
    1,
    [
      [8, 4.35],
      [23, 4.35],
    ],
    8,
  )
  for (const y of [18.4, 22.7])
    tower(
      0,
      -6,
      cream,
      0,
      [
        [y, 4.42],
        [y + 0.48, 4.81],
      ],
      8,
    )
  for (let i = -2; i <= 2; i++) {
    const a = (i * Math.PI) / 4
    block(4.35 * Math.sin(a), 19.6, -6 + 4.35 * Math.cos(a), 1.2, 2.1, 0.32, glass)
  }
  tower(
    0,
    -6,
    slate,
    4,
    [
      [23, 4.9],
      [23.6, 4.8],
      [24.8, 3.7],
      [26.36, 2.9],
      [27.2, 1.3],
      [27.75, 0.32],
    ],
    8,
  )
  tower(
    0,
    -6,
    gold,
    0,
    [
      [27.75, 0.21],
      [33.5, 0.1],
      [34, 0],
    ],
    6,
  )
  for (let i = 0; i < 3; i++) {
    const y = 30.4 + i * 0.9
    face(i === 1 ? 0xe53928 : 0xffc326, 24, [0, y, -6], [5.3, y + 0.55, -6], [5.3, y + 1.45, -6], [0, y + 0.9, -6])
  }
}

let shapes
export function landmarks() {
  return (shapes ??= {
    brueckentor: model(brueckentor),
    heidelbergerSchloss: model(heidelbergerSchloss),
    neckarufer: model(neckarufer),
    pyramide: model(pyramide),
    karlsruherSchloss: model(karlsruherSchloss),
  })
}
