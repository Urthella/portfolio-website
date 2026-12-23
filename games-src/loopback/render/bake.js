// A room's light, worked out once when it is built: every lamp, screen and window throws light into a coarse 3D
// grid, furniture and walls cast it into shade, and a bounce fills the corners. Pure numbers, no three.js.

const DIMS = [52, 26, 84] // the grid the GPU texture holds; a room uses a corner of it
export const GRID = DIMS

/** Smallest cells that fit the room in the grid and keep it to about 30,000 of them. */
export function gridFor(zones) {
  const min = [0, 1, 2].map((i) => Math.min(...zones.map((z) => z.min[i])) - 0.3)
  const max = [0, 1, 2].map((i) => Math.max(...zones.map((z) => z.max[i])) + 0.3)
  const size = max.map((v, i) => v - min[i])
  const h = Math.max(0.4, ...size.map((s, i) => s / (DIMS[i] - 1)), Math.cbrt((size[0] * size[1] * size[2]) / 30000))
  return { min, h, n: size.map((s) => Math.ceil(s / h)) }
}

const inBox = (b, x, y, z) => x > b.min[0] && x < b.max[0] && y > b.min[1] && y < b.max[1] && z > b.min[2] && z < b.max[2]
const meet = (a, b) => [0, 1, 2].every((i) => a.min[i] < b.max[i] - 1e-3 && a.max[i] > b.min[i] + 1e-3)

/**
 * zones: the air, as boxes: the room, and each small space joined to it, lit on its own (with its own ambient, if it has one).
 * solids: { min, max } boxes. lamps: { at, color: [r, g, b], power (candela), range, down (shines downward only) }.
 * ambient: [r, g, b] irradiance everywhere. Returns the grid and two arrays of 4 floats a cell:
 * light: mean irradiance rgb; lean: the way it comes from, so irradiance on normal n = light * (1 + lean . n).
 */
export function bake(room) {
  const steps = bakeSteps(room)
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}

/** The same, pausing after each lamp and each stage, so it can be spread over frames. */
export function* bakeSteps({ zones, solids, lamps, ambient = [0, 0, 0], bounce = 0.7 }) {
  const { min, h, n } = gridFor(zones)
  const [nx, ny, nz] = n
  const N = nx * ny * nz
  const at = (i, j, k) => i + nx * (j + ny * k)
  const pos = (i, a) => min[a] + (i + 0.5) * h
  const zoneOf = new Int8Array(N).fill(-1) // -1: inside something solid, or outside
  const light = new Float32Array(N * 4)
  const lean = new Float32Array(N * 4)

  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const [x, y, z] = [pos(i, 0), pos(j, 1), pos(k, 2)]
        const zone = zones.findIndex((b) => inBox(b, x, y, z))
        if (zone >= 0 && !solids.some((b) => inBox(b, x, y, z))) zoneOf[at(i, j, k)] = zone
      }

  yield
  for (const [zi, zone] of zones.entries()) {
    const block = solids.filter((s) => meet(s, zone))
    const B = new Float64Array(block.flatMap((s) => [...s.min, ...s.max]))
    for (const l of lamps) {
      const [lx, ly, lz] = l.at
      if (!inBox({ min: zone.min.map((v) => v - 0.05), max: zone.max.map((v) => v + 0.05) }, lx, ly, lz)) continue
      const R = l.range
      const lum = 0.2126 * l.color[0] + 0.7152 * l.color[1] + 0.0722 * l.color[2]
      const lo = [0, 1, 2].map((a) => Math.max(0, Math.floor((l.at[a] - R - min[a]) / h)))
      const hi = [0, 1, 2].map((a) => Math.min(n[a] - 1, Math.ceil((l.at[a] + R - min[a]) / h)))
      for (let k = lo[2]; k <= hi[2]; k++)
        for (let j = lo[1]; j <= hi[1]; j++)
          for (let i = lo[0]; i <= hi[0]; i++) {
            const c = at(i, j, k)
            if (zoneOf[c] !== zi) continue
            const x = min[0] + (i + 0.5) * h
            const y = min[1] + (j + 0.5) * h
            const z = min[2] + (k + 0.5) * h
            const dx = lx - x
            const dy = ly - y
            const dz = lz - z
            const d2 = dx * dx + dy * dy + dz * dz
            if (d2 > R * R) continue
            const d = Math.sqrt(d2) || 1e-6
            let e = l.power / (d2 + 0.5) // a lamp has some size: no hot spot on what hangs beside it
            if (l.down) e *= Math.max(0, dy / d)
            const w = 1 - (d2 / (R * R)) ** 2
            e *= w * w
            if (e < 0.004) continue
            if (hidden(B, x, y, z, dx, dy, dz)) continue
            const o = c * 4
            light[o] += e * l.color[0] * 0.25
            light[o + 1] += e * l.color[1] * 0.25
            light[o + 2] += e * l.color[2] * 0.25
            const g = (e * lum * 0.5) / d
            lean[o] += dx * g
            lean[o + 1] += dy * g
            lean[o + 2] += dz * g
          }
      yield
    }
  }

  // the bounce: direct light blurred through the air, less of it where walls crowd in
  const soft = new Float32Array(N * 4)
  for (const zi of zones.keys()) {
    const part = blur(light, zoneOf, zi, n, Math.max(1, Math.round(1.6 / h)))
    for (let c = 0; c < N; c++) if (zoneOf[c] === zi) soft.set(part.subarray(c * 4, c * 4 + 4), c * 4)
    yield
  }
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const c = at(i, j, k)
        if (zoneOf[c] < 0) continue
        let open = 0
        for (const [a, b, d] of AROUND) {
          const [p, q, r] = [i + a, j + b, k + d]
          if (p >= 0 && q >= 0 && r >= 0 && p < nx && q < ny && r < nz && zoneOf[at(p, q, r)] >= 0) open++
        }
        open = 0.35 + 0.65 * (open / AROUND.length)
        const amb = zones[zoneOf[c]].ambient ?? ambient
        for (let a = 0; a < 3; a++) light[c * 4 + a] += (soft[c * 4 + a] * bounce + amb[a]) * open
      }

  yield
  // the way light leans, relative to how much there is
  for (let c = 0; c < N; c++) {
    const o = c * 4
    const lum = 0.2126 * light[o] + 0.7152 * light[o + 1] + 0.0722 * light[o + 2]
    for (let a = 0; a < 3; a++) lean[o + a] = lum > 1e-6 ? lean[o + a] / lum : 0
  }
  // cells inside walls take their neighbours' light, so a surface never samples the dark behind it
  for (let pass = 0; pass < 2; pass++) {
    const filled = []
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const c = at(i, j, k)
          if (zoneOf[c] >= 0) continue
          const sum = new Float64Array(7)
          for (const [a, b, d] of AROUND) {
            const [p, q, r] = [i + a, j + b, k + d]
            if (p < 0 || q < 0 || r < 0 || p >= nx || q >= ny || r >= nz) continue
            const m = at(p, q, r)
            if (zoneOf[m] < 0) continue
            for (let e = 0; e < 3; e++) {
              sum[e] += light[m * 4 + e]
              sum[e + 3] += lean[m * 4 + e]
            }
            sum[6]++
          }
          if (sum[6]) filled.push([c, sum])
        }
    for (const [c, s] of filled) {
      zoneOf[c] = 100
      for (let e = 0; e < 3; e++) {
        light[c * 4 + e] = s[e] / s[6]
        lean[c * 4 + e] = s[e + 3] / s[6]
      }
    }
  }
  return { min, h, n, light, lean }
}

const AROUND = [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((c) => [a, b, c]))).filter((v) => v.some(Boolean))

/** Is anything in the way of the segment from (x, y, z) along (dx, dy, dz)? B: 6 numbers a box. */
function hidden(B, x, y, z, dx, dy, dz) {
  const ix = 1 / (dx || 1e-9)
  const iy = 1 / (dy || 1e-9)
  const iz = 1 / (dz || 1e-9)
  for (let i = 0; i < B.length; i += 6) {
    let a = (B[i] - x) * ix
    let b = (B[i + 3] - x) * ix
    let t0 = a < b ? a : b
    let t1 = a < b ? b : a
    a = (B[i + 1] - y) * iy
    b = (B[i + 4] - y) * iy
    if (a < b) {
      if (a > t0) t0 = a
      if (b < t1) t1 = b
    } else {
      if (b > t0) t0 = b
      if (a < t1) t1 = a
    }
    if (t0 > t1) continue
    a = (B[i + 2] - z) * iz
    b = (B[i + 5] - z) * iz
    if (a < b) {
      if (a > t0) t0 = a
      if (b < t1) t1 = b
    } else {
      if (b > t0) t0 = b
      if (a < t1) t1 = a
    }
    if (t1 >= t0 && t1 > 0.02 && t0 < 0.96) return true // the last few centimetres are the lamp's own housing
  }
  return false
}

/** Box blur over one zone's air, one axis after another, twice. */
function blur(src, zoneOf, zi, [nx, ny, nz], r) {
  let a = Float32Array.from(src)
  const N = zoneOf.length
  const w = new Float32Array(N)
  for (let c = 0; c < N; c++)
    if (zoneOf[c] === zi) w[c] = 1
    else a[c * 4] = a[c * 4 + 1] = a[c * 4 + 2] = 0
  let weight = w
  for (let pass = 0; pass < 2; pass++)
    for (const [len, stride, lines] of [[nx, 1, lineStarts(nx, ny, nz, 0)], [ny, nx, lineStarts(nx, ny, nz, 1)], [nz, nx * ny, lineStarts(nx, ny, nz, 2)]]) {
      const out = new Float32Array(N * 4)
      const wo = new Float32Array(N)
      for (const s of lines) {
        const sum = [0, 0, 0, 0]
        const put = (i, sg) => {
          if (i < 0 || i >= len) return
          const c = s + i * stride
          sum[0] += sg * a[c * 4]
          sum[1] += sg * a[c * 4 + 1]
          sum[2] += sg * a[c * 4 + 2]
          sum[3] += sg * weight[c]
        }
        for (let i = 0; i < r; i++) put(i, 1)
        for (let i = 0; i < len; i++) {
          put(i + r, 1)
          const c = s + i * stride
          const k = 1 / (2 * r + 1)
          out[c * 4] = sum[0] * k
          out[c * 4 + 1] = sum[1] * k
          out[c * 4 + 2] = sum[2] * k
          wo[c] = sum[3] * k
          put(i - r, -1)
        }
      }
      a = out
      weight = wo
    }
  for (let c = 0; c < N; c++) for (let e = 0; e < 3; e++) a[c * 4 + e] /= Math.max(1e-4, weight[c])
  return a
}

function lineStarts(nx, ny, nz, axis) {
  const out = []
  if (axis === 0) for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) out.push(nx * (j + ny * k))
  if (axis === 1) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) out.push(i + nx * ny * k)
  if (axis === 2) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out.push(i + nx * j)
  return out
}

export const PANO = [256, 128]
/**
 * What a mirror ball at `eye` would show, as an equirect image (rgba floats, bottom row first): the walls in the room's
 * baked light, and a glow for every lamp in sight. The reflections of the whole room come from this, without drawing it.
 * grid: from bake; solids: [x0, y0, z0, x1, y1, z1, material]; paint(material, up): its colour [r, g, b], up: the floor side.
 */
export function* panoramaSteps(grid, { eye, solids, lamps, paint }) {
  const [W, H] = PANO
  const [w, h] = [W / 2, H / 2] // walls are traced at half size: only the lamps have edges
  const dir = (u, v) => {
    const [a, b] = [(u - 0.5) * 2 * Math.PI, (v - 0.5) * Math.PI]
    return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]
  }
  const walls = new Float32Array(w * h * 3)
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const d = dir((i + 0.5) / w, (j + 0.5) / h)
      let near = Infinity
      let hit = null
      let axis = 0
      for (const s of solids) {
        let t0 = 1e-3
        let t1 = near
        let ax = -1
        for (let a = 0; a < 3 && t0 < t1; a++) {
          const inv = 1 / (d[a] || 1e-9)
          const p = (s[a] - eye[a]) * inv
          const q = (s[a + 3] - eye[a]) * inv
          if (Math.min(p, q) > t0) [t0, ax] = [Math.min(p, q), a]
          t1 = Math.min(t1, Math.max(p, q))
        }
        if (ax >= 0 && t0 < t1) [near, hit, axis] = [t0, s, ax]
      }
      if (!hit) continue // open: the dark
      const n = [0, 0, 0]
      n[axis] = -Math.sign(d[axis])
      const [x, y, z] = [0, 1, 2].map((a) => Math.min(grid.n[a] - 1, Math.max(0, Math.floor((eye[a] + d[a] * near + n[a] * 0.3 - grid.min[a]) / grid.h))))
      const c = 4 * (x + grid.n[0] * (y + grid.n[1] * z))
      const toward = Math.max(0, 1 + n[axis] * grid.lean[c + axis]) / Math.PI
      paint(hit[6], n[1] > 0).forEach((k, a) => (walls[(j * w + i) * 3 + a] = k * grid.light[c + a] * toward))
    }
    if (j % 8 === 7) yield
  }

  const out = new Float32Array(W * H * 4).fill(1)
  const wall = (i, j, a) => walls[(Math.min(h - 1, Math.max(0, j)) * w + ((i + w) % w)) * 3 + a]
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const [x, y] = [(i + 0.5) / 2 - 0.5, (j + 0.5) / 2 - 0.5]
      const [fx, fy] = [x - Math.floor(x), y - Math.floor(y)]
      const [p, q] = [Math.floor(x), Math.floor(y)]
      for (let a = 0; a < 3; a++)
        out[(j * W + i) * 4 + a] = (wall(p, q, a) * (1 - fx) + wall(p + 1, q, a) * fx) * (1 - fy) + (wall(p, q + 1, a) * (1 - fx) + wall(p + 1, q + 1, a) * fx) * fy
    }
  yield

  const B = new Float64Array(solids.flatMap((s) => s.slice(0, 6)))
  for (const l of lamps) {
    const v = l.at.map((c, a) => c - eye[a])
    const d = Math.hypot(...v)
    if (d < 0.3 || d > 24 || hidden(B, ...eye, ...v)) continue
    const size = Math.min(0.3, Math.max(0.035, 0.28 / d))
    // dimmed: the bake has already lit every surface with this lamp, here it is only a highlight
    const e = (0.15 * (l.power / (d * d + 0.5)) * (l.down ? Math.max(0, v[1] / d) : 1)) / (2 * Math.PI * size * size)
    const [u, up] = [Math.atan2(v[2], v[0]) / (2 * Math.PI) + 0.5, Math.asin(v[1] / d)]
    const reach = 3 * size
    const rows = [up - reach, up + reach].map((b) => Math.round((b / Math.PI + 0.5) * H))
    for (let j = Math.max(0, rows[0]); j <= Math.min(H - 1, rows[1]); j++) {
      const half = Math.min(W / 2, Math.ceil(((reach / Math.max(0.05, Math.cos(((j + 0.5) / H - 0.5) * Math.PI))) / (2 * Math.PI)) * W))
      for (let k = -half; k < half; k++) {
        const i = (((Math.floor(u * W) + k) % W) + W) % W
        const r = dir((i + 0.5) / W, (j + 0.5) / H)
        const off = Math.acos(Math.min(1, (r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) / d))
        if (off > reach) continue
        const g = e * Math.exp((-off * off) / (2 * size * size))
        for (let a = 0; a < 3; a++) out[(j * W + i) * 4 + a] += g * l.color[a]
      }
    }
  }
  return out
}
