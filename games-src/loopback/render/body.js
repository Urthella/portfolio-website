// Defne's body, sculpted in code: a signed distance field of rounded cones and ellipsoids, blended
// smoothly, polygonised with surface nets, then skinned to a skeleton by distance. One seamless
// mesh, built once at load and shared by Defne, her projection, her echoes and the crew loops.
import * as THREE from "three"

/* ---------- the skeleton, in character space: metres, Y up, facing +Z, A-pose ---------- */
const side = (name, x, rest) => [[`${name}L`, ...rest(x)], [`${name}R`, ...rest(-x)]]
export const BONES = [
  ["hips", null, 0, 0.95, 0],
  ["spine", "hips", 0, 1.04, 0],
  ["chest", "spine", 0, 1.26, 0],
  ["neck", "chest", 0, 1.48, 0],
  ["head", "neck", 0, 1.6, 0],
  ...side("clav", 1, (s) => ["chest", s * 0.06, 1.44, 0]),
  ...side("upperArm", 1, (s) => [s > 0 ? "clavL" : "clavR", s * 0.2, 1.43, 0]),
  ...side("forearm", 1, (s) => [s > 0 ? "upperArmL" : "upperArmR", s * 0.28, 1.19, 0]),
  ...side("hand", 1, (s) => [s > 0 ? "forearmL" : "forearmR", s * 0.36, 0.97, 0.02]),
  ...side("thigh", 1, (s) => ["hips", s * 0.1, 0.94, 0]),
  ...side("shin", 1, (s) => [s > 0 ? "thighL" : "thighR", s * 0.105, 0.515, 0.01]),
  ...side("foot", 1, (s) => [s > 0 ? "shinL" : "shinR", s * 0.1, 0.09, 0]),
].map(([name, parent, x, y, z]) => ({ name, parent, rest: [x, y, z] }))
export const BONE_INDEX = Object.fromEntries(BONES.map((b, i) => [b.name, i]))

/* ---------- primitives ---------- */
// cone: from a to b, radius ra to rb; ell: centre and radii. k: blend radius into what is already there.
const cone = (bone, a, b, ra, rb, { k = 0.04, sz = 1 } = {}) => ({ type: 0, bone, a, b, ra, rb, k, sz })
const ell = (bone, c, r, { k = 0.04 } = {}) => ({ type: 1, bone, c, r, k })

function primitives() {
  const P = [
    ell("hips", [0, 0.95, 0], [0.17, 0.12, 0.13], { k: 0 }),
    cone("spine", [0, 1.0, 0], [0, 1.2, 0], 0.15, 0.16, { k: 0.05, sz: 0.82 }),
    ell("chest", [0, 1.32, 0], [0.195, 0.17, 0.14], { k: 0.05 }),
    cone("chest", [-0.13, 1.43, -0.01], [0.13, 1.43, -0.01], 0.09, 0.09, { k: 0.05 }),
    cone("neck", [0, 1.47, 0], [0, 1.53, 0], 0.095, 0.085, { k: 0.03 }),
    cone("neck", [0, 1.5, 0], [0, 1.62, 0], 0.06, 0.06, { k: 0.02 }),
  ]
  for (const s of [1, -1]) {
    const S = s > 0 ? "L" : "R"
    P.push(
      ell(`upperArm${S}`, [s * 0.2, 1.43, 0], [0.085, 0.085, 0.085], { k: 0.045 }),
      cone(`upperArm${S}`, [s * 0.2, 1.43, 0], [s * 0.28, 1.19, 0], 0.07, 0.06, { k: 0.03 }),
      cone(`forearm${S}`, [s * 0.28, 1.19, 0], [s * 0.36, 0.97, 0.02], 0.058, 0.05, { k: 0.03 }),
      cone(`forearm${S}`, [s * 0.353, 0.99, 0.02], [s * 0.364, 0.955, 0.02], 0.058, 0.057, { k: 0.01 }),
      ell(`hand${S}`, [s * 0.385, 0.895, 0.025], [0.042, 0.068, 0.034], { k: 0.02 }),
      cone(`hand${S}`, [s * 0.375, 0.94, 0.055], [s * 0.385, 0.895, 0.075], 0.019, 0.017, { k: 0.012 }),
      cone(`thigh${S}`, [s * 0.1, 0.95, 0], [s * 0.105, 0.52, 0.01], 0.09, 0.07, { k: 0.04 }),
      cone(`shin${S}`, [s * 0.105, 0.51, 0.01], [s * 0.1, 0.14, 0], 0.066, 0.058, { k: 0.03 }),
      ell(`shin${S}`, [s * 0.105, 0.51, 0.055], [0.058, 0.066, 0.03], { k: 0.015 }),
      cone(`foot${S}`, [s * 0.1, 0.16, -0.005], [s * 0.1, 0.07, 0], 0.068, 0.072, { k: 0.02 }),
      cone(`foot${S}`, [s * 0.1, 0.055, -0.03], [s * 0.1, 0.05, 0.13], 0.055, 0.05, { k: 0.02 }),
      ell(`foot${S}`, [s * 0.1, 0.03, 0.045], [0.066, 0.032, 0.135], { k: 0.01 }),
    )
  }
  return P
}

/* ---------- distance functions ---------- */
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
function sdCone(p, q) {
  // a round cone along a-b (iq), with an optional squash of the z axis about the axis
  const ax = q.a[0]
  const ay = q.a[1]
  const az = q.a[2]
  const bx = q.b[0] - ax
  const by = q.b[1] - ay
  const bz = q.b[2] - az
  const l2 = bx * bx + by * by + bz * bz
  let px = p[0] - ax
  const py = p[1] - ay
  let pz = p[2] - az
  if (q.sz !== 1) pz /= q.sz
  const t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / l2))
  px -= bx * t
  const ry = py - by * t
  pz -= bz * t
  return Math.sqrt(px * px + ry * ry + pz * pz) - (q.ra + (q.rb - q.ra) * t)
}
function sdEll(p, q) {
  const x = (p[0] - q.c[0]) / q.r[0]
  const y = (p[1] - q.c[1]) / q.r[1]
  const z = (p[2] - q.c[2]) / q.r[2]
  const k0 = Math.sqrt(x * x + y * y + z * z)
  const k1 = Math.sqrt((x * x) / (q.r[0] * q.r[0]) + (y * y) / (q.r[1] * q.r[1]) + (z * z) / (q.r[2] * q.r[2]))
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(...q.r)
}
const sdPrim = (p, q) => (q.type === 0 ? sdCone(p, q) : sdEll(p, q))
const smin = (a, b, k) => {
  if (k <= 0) return Math.min(a, b)
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

/**
 * The union of prims, each blended in with its own k. With a box, space is cut into blocks that each
 * keep only the prims within reach, so a sample looks at a handful of shapes instead of all of them.
 */
const bs = 0.09 // field cell size, metres

export function makeField(prims, box = null) {
  for (const q of prims) {
    if (q.type === 0) {
      q.bc = q.a.map((v, i) => (v + q.b[i]) / 2)
      q.br = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]) / 2 + Math.max(q.ra, q.rb)
    } else {
      q.bc = q.c
      q.br = Math.max(...q.r)
    }
  }
  const union = (p, list) => {
    let d = 1e9
    for (const q of list) d = smin(d, sdPrim(p, q), q.k)
    return d
  }
  if (!box) return (p) => union(p, prims)
  const [mn, mx] = box
  const dims = [0, 1, 2].map((i) => Math.ceil((mx[i] - mn[i]) / bs))
  const reach = 0.12 // farther than this from every shape, a sample is simply "outside"
  const rb = (bs * Math.sqrt(3)) / 2
  const lists = []
  for (let k = 0; k < dims[2]; k++)
    for (let j = 0; j < dims[1]; j++)
      for (let i = 0; i < dims[0]; i++) {
        const c = [mn[0] + (i + 0.5) * bs, mn[1] + (j + 0.5) * bs, mn[2] + (k + 0.5) * bs]
        lists.push(prims.filter((q) => Math.hypot(c[0] - q.bc[0], c[1] - q.bc[1], c[2] - q.bc[2]) - q.br - rb < reach))
      }
  const cell = (v, i) => Math.max(0, Math.min(dims[i] - 1, Math.floor((v - mn[i]) / bs)))
  return (p) => {
    const list = lists[cell(p[0], 0) + dims[0] * (cell(p[1], 1) + dims[1] * cell(p[2], 2))]
    return list.length ? union(p, list) : reach
  }
}

/* ---------- surface nets ---------- */
/**
 * Polygonise f < 0 inside box [min, max] with cell size h. Vertices are pulled onto the surface along
 * the gradient; normals are the gradient. Returns { positions, normals, indices }.
 */
export function surfaceNets(f, min, max, h) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1
  const ny = Math.ceil((max[1] - min[1]) / h) + 1
  const nz = Math.ceil((max[2] - min[2]) / h) + 1
  const at = (i, j, k) => i + nx * (j + ny * k)
  const v = new Float32Array(nx * ny * nz)
  const p = [0, 0, 0]
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        p[0] = min[0] + i * h
        p[1] = min[1] + j * h
        p[2] = min[2] + k * h
        v[at(i, j, k)] = f(p)
      }

  const cellVert = new Int32Array(nx * ny * nz).fill(-1)
  const pos = []
  const corner = (c, n) => [c & 1, (c >> 1) & 1, (c >> 2) & 1][n]
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const val = []
        let inside = 0
        for (let c = 0; c < 8; c++) {
          const d = v[at(i + corner(c, 0), j + corner(c, 1), k + corner(c, 2))]
          val.push(d)
          if (d < 0) inside++
        }
        if (inside === 0 || inside === 8) continue
        let sx = 0
        let sy = 0
        let sz = 0
        let n = 0
        for (const [a, b] of EDGES) {
          if (val[a] < 0 === val[b] < 0) continue
          const t = val[a] / (val[a] - val[b])
          sx += corner(a, 0) + (corner(b, 0) - corner(a, 0)) * t
          sy += corner(a, 1) + (corner(b, 1) - corner(a, 1)) * t
          sz += corner(a, 2) + (corner(b, 2) - corner(a, 2)) * t
          n++
        }
        cellVert[at(i, j, k)] = pos.length / 3
        pos.push(min[0] + (i + sx / n) * h, min[1] + (j + sy / n) * h, min[2] + (k + sz / n) * h)
      }

  // one quad per grid edge that crosses the surface, joining the four cells around it
  const idx = []
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) idx.push(a, c, b, a, d, c)
    else idx.push(a, b, c, a, c, d)
  }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const inside = v[at(i, j, k)] < 0
        if (inside !== v[at(i + 1, j, k)] < 0) quad(cellVert[at(i, j - 1, k - 1)], cellVert[at(i, j, k - 1)], cellVert[at(i, j, k)], cellVert[at(i, j - 1, k)], !inside)
        if (inside !== v[at(i, j + 1, k)] < 0) quad(cellVert[at(i - 1, j, k - 1)], cellVert[at(i - 1, j, k)], cellVert[at(i, j, k)], cellVert[at(i, j, k - 1)], !inside)
        if (inside !== v[at(i, j, k + 1)] < 0) quad(cellVert[at(i - 1, j - 1, k)], cellVert[at(i, j - 1, k)], cellVert[at(i, j, k)], cellVert[at(i - 1, j, k)], !inside)
      }

  // settle every vertex onto the surface, and take the gradient as its normal
  const e = h * 0.5
  const nor = new Float32Array(pos.length)
  const q = [0, 0, 0]
  const grad = (x, y, z) => {
    const g = [
      f([x + e, y, z]) - f([x - e, y, z]),
      f([x, y + e, z]) - f([x, y - e, z]),
      f([x, y, z + e]) - f([x, y, z - e]),
    ]
    const l = Math.hypot(...g) || 1
    return g.map((c) => c / l)
  }
  for (let i = 0; i < pos.length; i += 3) {
    for (let it = 0; it < 2; it++) {
      q[0] = pos[i]
      q[1] = pos[i + 1]
      q[2] = pos[i + 2]
      const d = f(q)
      const g = grad(...q)
      const step = Math.max(-h, Math.min(h, d))
      pos[i] -= g[0] * step
      pos[i + 1] -= g[1] * step
      pos[i + 2] -= g[2] * step
    }
    const g = grad(pos[i], pos[i + 1], pos[i + 2])
    nor[i] = g[0]
    nor[i + 1] = g[1]
    nor[i + 2] = g[2]
  }
  return { positions: new Float32Array(pos), normals: nor, indices: idx }
}

/* ---------- the body ---------- */
const cache = new Map()
/** The shared skinned body geometry: position, normal, skinIndex, skinWeight, and ao (crevices darken). */
export function bodyGeometry(cell = 0.011) {
  if (cache.has(cell)) return cache.get(cell)
  const prims = primitives()
  const box = [[-0.5, -0.02, -0.24], [0.5, 1.66, 0.27]]
  const f = makeField(prims, box)
  const { positions, normals, indices } = surfaceNets(f, ...box, cell)
  const n = positions.length / 3
  const skinIndex = new Uint16Array(n * 4)
  const skinWeight = new Float32Array(n * 4)
  const ao = new Float32Array(n)
  const p = [0, 0, 0]
  const o = [0, 0, 0]
  const perBone = new Float32Array(BONES.length)
  for (let i = 0; i < n; i++) {
    p[0] = positions[i * 3]
    p[1] = positions[i * 3 + 1]
    p[2] = positions[i * 3 + 2]
    perBone.fill(1e9)
    let best = 1e9
    for (const q of prims) {
      const d = sdPrim(p, q)
      const b = BONE_INDEX[q.bone]
      if (d < perBone[b]) perBone[b] = d
      if (d < best) best = d
    }
    // how much of the space just outside this point is filled by other parts of the body
    let occ = 0
    for (const d of [0.03, 0.07]) {
      for (let c = 0; c < 3; c++) o[c] = p[c] + normals[i * 3 + c] * d
      occ += Math.max(0, d - f(o)) / d
    }
    ao[i] = Math.max(0.25, 1 - occ * 0.6)
    // weights fall off with how much further a bone's shape is than the nearest one
    const ws = []
    for (let b = 0; b < BONES.length; b++) if (perBone[b] < best + 0.08) ws.push([b, Math.exp(-(perBone[b] - best) / 0.018)])
    ws.sort((a, b) => b[1] - a[1])
    const top = ws.slice(0, 4)
    const sum = top.reduce((s, w) => s + w[1], 0)
    top.forEach(([b, w], k) => {
      skinIndex[i * 4 + k] = b
      skinWeight[i * 4 + k] = w / sum
    })
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.BufferAttribute(positions, 3))
  g.setAttribute("normal", new THREE.BufferAttribute(normals, 3))
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndex, 4))
  g.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4))
  g.setAttribute("ao", new THREE.BufferAttribute(ao, 1))
  g.setIndex(indices)
  g.computeBoundingSphere()
  cache.set(cell, g)
  return g
}
