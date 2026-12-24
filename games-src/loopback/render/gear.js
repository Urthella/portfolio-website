// Defne's hard gear (helmet, neck ring, chest plate, pack, bearings, pads, boots, belt) welded onto
// the sculpted body as rigid parts of one skinned mesh. Each part rides one bone; a per-vertex material
// id lets one shader paint it all, so a whole character is a single draw (and a single shadow draw).
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

import { BONE_INDEX, bodyGeometry, cone, cut, ell, plates, sculpt } from "./body.js"
import { headParts } from "./head.js"

/** Material ids, read by suit.js. */
export const MAT = { fabric: 0, shell: 1, dark: 2, visor: 3, glow: 4, accent: 5, amber: 6, rubber: 7, lamp: 8, skin: 9, hair: 10, eye: 11, gauge: 12 }

/** The helmet and the hole its visor sits in: ellipsoids, centre and radii. suit.js paints the rim and the liner by them. */
export const HELMET = { c: [0, 1.657, 0], r: [0.148, 0.162, 0.162], open: { c: [0, 1.65, 0.15], r: [0.124, 0.092, 0.112] } }

const Z = new THREE.Vector3(0, 0, 1)

/** A box with rounded edges, w x h x d, centred. */
function rounded(w, h, d, r, seg = 3) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.9, bevelSegments: seg, curveSegments: seg + 1 })
  g.translate(0, 0, -(d - 2 * r) / 2)
  return g
}

/** A tube through points. */
const tube = (pts, r, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 6)

/** A capsule from a, len along dir. */
function capsule(a, dir, len, r, seg) {
  const d = new THREE.Vector3(...dir).normalize()
  const g = new THREE.CapsuleGeometry(r, len, 3, seg)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d))
  return g.translate(a[0] + (d.x * len) / 2, a[1] + (d.y * len) / 2, a[2] + (d.z * len) / 2)
}

/** The shell with its visor hole and a jaw guard. */
const helmet = (cell) =>
  sculpt(
    [
      ell("head", HELMET.c, HELMET.r, { k: 0 }),
      cone("head", [-0.07, 1.545, 0.085], [0.07, 1.545, 0.085], 0.034, 0.034, { k: 0.04 }),
      cut(ell("head", HELMET.c, HELMET.r.map((x) => x - 0.021), { k: 0 })),
      cut(ell("head", HELMET.open.c, HELMET.open.r, { k: 0.01 })),
    ],
    [[-0.19, 1.47, -0.2], [0.19, 1.86, 0.2]],
    cell,
    { mat: MAT.shell, soft: 0.012 },
  )

/** Where the suit is armoured, as shapes that pick patches of the body's surface. */
const ARMOUR = [
  ell("chest", [0, 1.375, 0.14], [0.14, 0.085, 0.11], { k: 0 }),
  ...[1, -1].flatMap((s) => [
    ell("chest", [s * 0.262, 1.445, 0], [0.085, 0.075, 0.092], { k: 0 }),
    ell("chest", [s * 0.365, 1.092, 0], [0.06, 0.07, 0.08], { k: 0 }),
    ell("chest", [s * 0.15, 0.79, 0.055], [0.085, 0.125, 0.085], { k: 0 }),
    ell("chest", [s * 0.105, 0.365, 0.075], [0.07, 0.1, 0.075], { k: 0 }),
  ]),
]

/** The pack's gauge: where it starts and how tall it is, in the rest pose. */
export const GAUGE = { y: 1.17, h: 0.29 }

/**
 * The parts, in character space (metres, rest pose, facing +Z, her left is +X).
 * q: 0..1 detail, scales segment counts. Returns [{ geo, bone, mat }].
 */
function parts(q, face) {
  const n = (lo, hi) => Math.round(lo + (hi - lo) * q)
  const P = []
  const add = (geo, bone, mat, { at = [0, 0, 0], rot = null, quat = null, scale = null } = {}) => {
    if (scale) geo.scale(...scale)
    if (quat) geo.applyQuaternion(quat)
    if (rot) geo.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)))
    geo.translate(...at)
    P.push({ geo, bone, mat })
    return geo
  }
  const along = (dir) => new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(...dir).normalize())

  /* helmet: ear pods, two lamps, an antenna; the visor is glass over a face (actors.js), or a solid one when far off or made of light */
  const [hx, hy, hz] = HELMET.c
  if (!face) add(new THREE.SphereGeometry(1, n(20, 36), n(12, 22), 0, Math.PI), "head", MAT.visor, { at: [hx, hy, hz], scale: HELMET.r.map((x) => x - 0.007) })
  for (const s of [1, -1]) {
    add(new THREE.CylinderGeometry(0.042, 0.046, 0.03, n(12, 24)), "head", MAT.dark, { at: [s * 0.146, 1.645, -0.01], rot: [0, 0, -s * Math.PI / 2] })
    add(new THREE.TorusGeometry(0.034, 0.0045, 6, n(12, 24)), "head", MAT.accent, { at: [s * 0.162, 1.645, -0.01], rot: [0, Math.PI / 2, 0] })
    add(rounded(0.03, 0.026, 0.06, 0.008, n(1, 3)), "head", MAT.dark, { at: [s * 0.141, 1.708, 0.034], rot: [0, s * 0.3, -s * 0.3] })
    add(new THREE.CircleGeometry(0.0095, n(8, 16)), "head", MAT.lamp, { at: [s * 0.1503, 1.708, 0.064], rot: [0, s * 0.3, 0] })
  }
  add(new THREE.CylinderGeometry(0.0025, 0.0045, 0.13, 5), "head", MAT.dark, { at: [-0.142, 1.74, -0.05], rot: [-0.25, 0, 0.12] })
  add(new THREE.SphereGeometry(0.0065, 8, 6), "head", MAT.amber, { at: [-0.15, 1.804, -0.066] })

  /* neck ring: the helmet's seat, on the chest */
  add(new THREE.TorusGeometry(0.1, 0.019, n(8, 12), n(24, 44)), "chest", MAT.dark, { at: [0, 1.502, 0], rot: [Math.PI / 2, 0, 0] })
  add(new THREE.TorusGeometry(0.104, 0.0055, 6, n(24, 44)), "chest", MAT.accent, { at: [0, 1.521, 0], rot: [Math.PI / 2, 0, 0] })

  /* chest: harness straps to the pack, a control box with two dials */
  for (const s of [1, -1]) add(tube([[s * 0.09, 1.44, -0.13], [s * 0.1, 1.515, -0.06], [s * 0.102, 1.51, 0.04], [s * 0.1, 1.44, 0.128], [s * 0.088, 1.33, 0.158], [s * 0.074, 1.22, 0.145]], 0.0105, n(14, 26)), "chest", MAT.dark)
  add(rounded(0.16, 0.07, 0.05, 0.014, n(1, 3)), "chest", MAT.dark, { at: [0, 1.215, 0.142] })
  add(new THREE.BoxGeometry(0.056, 0.03, 0.004), "chest", MAT.glow, { at: [0, 1.219, 0.168] })
  for (const x of [-0.054, 0.054]) add(new THREE.CylinderGeometry(0.013, 0.013, 0.018, n(8, 14)), "chest", MAT.accent, { at: [x, 1.217, 0.17], rot: [Math.PI / 2, 0, 0] })
  for (const [x, m] of [[-0.03, MAT.glow], [-0.012, MAT.glow], [0.006, MAT.amber]]) add(new THREE.BoxGeometry(0.011, 0.005, 0.005), "chest", m, { at: [x + 0.012, 1.392, 0.1555], rot: [-0.3, 0, 0] })

  /* pack: a dark frame, two white shells, tanks, vents, and down its spine a gauge of the time left in the loop */
  add(rounded(0.27, 0.42, 0.1, 0.03, n(1, 3)), "pack", MAT.dark, { at: [0, 1.3, -0.185] })
  add(rounded(0.29, 0.2, 0.135, 0.045, n(2, 4)), "pack", MAT.shell, { at: [0, 1.415, -0.212] })
  add(rounded(0.24, 0.145, 0.115, 0.035, n(2, 4)), "pack", MAT.shell, { at: [0, 1.205, -0.205] })
  add(rounded(0.056, 0.37, 0.024, 0.01, n(1, 3)), "pack", MAT.dark, { at: [0, 1.31, -0.276] })
  add(new THREE.BoxGeometry(0.018, GAUGE.h, 0.006), "pack", MAT.gauge, { at: [0, GAUGE.y + GAUGE.h / 2, -0.289] })
  for (const s of [1, -1]) {
    add(new THREE.CapsuleGeometry(0.04, 0.22, n(3, 6), n(10, 18)), "pack", MAT.dark, { at: [s * 0.168, 1.3, -0.2] })
    for (const y of [1.385, 1.225]) add(new THREE.CylinderGeometry(0.0425, 0.0425, 0.018, n(10, 18)), "pack", MAT.accent, { at: [s * 0.168, y, -0.2] })
    add(new THREE.CylinderGeometry(0.034, 0.04, 0.04, n(10, 18)), "pack", MAT.dark, { at: [s * 0.068, 1.085, -0.205] })
    add(new THREE.CircleGeometry(0.024, n(10, 18)), "pack", MAT.amber, { at: [s * 0.068, 1.0635, -0.205], rot: [Math.PI / 2, 0, 0] })
    add(new THREE.BoxGeometry(0.034, 0.007, 0.004), "pack", MAT.glow, { at: [s * 0.085, 1.455, -0.2805] })
  }
  add(new THREE.BoxGeometry(0.06, 0.022, 0.004), "pack", MAT.accent, { at: [0.08, 1.375, -0.2805] })
  add(new THREE.TorusGeometry(0.05, 0.009, 6, n(10, 18), Math.PI), "pack", MAT.accent, { at: [0, 1.512, -0.215] })

  /* arms: joint rings, gloves with fingers; on her left forearm, the wrist display she checks */
  for (const s of [1, -1]) {
    const S = s > 0 ? "L" : "R"
    const fore = [s * 0.08, -0.22, 0.02]
    add(new THREE.TorusGeometry(0.06, 0.009, n(6, 10), n(16, 28)), `forearm${S}`, MAT.dark, { at: [s * 0.342, 1.018, 0.0165], quat: along(fore) })
    add(new THREE.TorusGeometry(0.061, 0.0035, 5, n(16, 28)), `forearm${S}`, MAT.accent, { at: [s * 0.3385, 1.028, 0.0155], quat: along(fore) })
    for (let i = 0; i < 4; i++) {
      const z = 0.053 - i * 0.0192
      const l = [0.03, 0.034, 0.032, 0.025][i]
      const from = [s * 0.391, 0.882 + (i === 3 ? 0.006 : 0), z]
      const d1 = [s * 0.12, -1, 0.06 - i * 0.03]
      add(capsule(from, d1, l, 0.0108, n(6, 9)), `hand${S}`, MAT.fabric)
      const k = l / Math.hypot(...d1)
      add(capsule(from.map((c, j) => c + d1[j] * k), [-s * 0.5, -0.86, 0.02], l * 0.85, 0.0098, n(6, 9)), `hand${S}`, MAT.fabric)
    }
    add(capsule([s * 0.374, 0.935, 0.058], [0, -0.7, 0.62], 0.03, 0.0122, n(6, 9)), `hand${S}`, MAT.fabric)
    add(capsule([s * 0.374, 0.9125, 0.0778], [-s * 0.15, -0.95, 0.2], 0.022, 0.0108, n(6, 9)), `hand${S}`, MAT.fabric)
  }
  const wq = along([0.08, -0.22, 0.02])
  add(rounded(0.052, 0.024, 0.08, 0.008, n(1, 3)), "forearmL", MAT.dark, { at: [0.322, 1.085, 0.052], quat: wq })
  add(new THREE.BoxGeometry(0.038, 0.004, 0.054), "forearmL", MAT.glow, { at: [0.3235, 1.0835, 0.0665], quat: wq })

  /* legs: knee pads, boot cuffs, toe caps, rubber soles */
  for (const s of [1, -1]) {
    const S = s > 0 ? "L" : "R"
    add(rounded(0.078, 0.088, 0.036, 0.016, n(2, 3)), `shin${S}`, MAT.dark, { at: [s * 0.105, 0.525, 0.07], rot: [-0.08, 0, 0] })
    add(rounded(0.05, 0.054, 0.02, 0.009, n(1, 3)), `shin${S}`, MAT.shell, { at: [s * 0.105, 0.527, 0.088], rot: [-0.08, 0, 0] })
    add(new THREE.TorusGeometry(0.071, 0.0105, n(6, 10), n(18, 32)), `shin${S}`, MAT.dark, { at: [s * 0.1, 0.272, -0.008], rot: [Math.PI / 2, 0, 0] })
    add(new THREE.SphereGeometry(1, n(12, 20), n(8, 12), 0, Math.PI * 2, 0, Math.PI / 2), `foot${S}`, MAT.shell, { at: [s * 0.1, 0.034, 0.125], scale: [0.061, 0.05, 0.07] })
    add(rounded(0.132, 0.03, 0.31, 0.012, n(1, 3)), `foot${S}`, MAT.rubber, { at: [s * 0.1, 0.0155, 0.042] })
    add(rounded(0.1, 0.05, 0.05, 0.014, n(1, 3)), `foot${S}`, MAT.rubber, { at: [s * 0.1, 0.045, -0.075] })
  }

  /* hips: a belt with a buckle and three pouches */
  add(new THREE.TorusGeometry(0.146, 0.0135, n(6, 10), n(28, 48)), "hips", MAT.dark, { at: [0, 1.005, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.87, 1] })
  add(rounded(0.052, 0.036, 0.018, 0.006, n(1, 3)), "hips", MAT.shell, { at: [0, 1.005, 0.13] })
  for (const s of [1, -1]) add(rounded(0.066, 0.08, 0.04, 0.012, n(1, 3)), "hips", MAT.dark, { at: [s * 0.158, 0.95, 0.03], rot: [0, s * 1.25, 0] })
  add(rounded(0.09, 0.06, 0.036, 0.012, n(1, 3)), "hips", MAT.dark, { at: [0.03, 0.975, -0.14] })
  return P
}

/** A part as the body's attribute layout: rigid on one bone, no crevice darkening, its material id. */
export function asSkinned({ geo, bone, mat }) {
  let g = geo
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k)
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()])
  const count = g.attributes.position.count
  const si = new Uint16Array(count * 4)
  const sw = new Float32Array(count * 4)
  const b = BONE_INDEX[bone]
  for (let i = 0; i < count; i++) {
    si[i * 4] = b
    sw[i * 4] = 1
  }
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4))
  g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4))
  g.setAttribute("ao", new THREE.BufferAttribute(new Float32Array(count).fill(1), 1))
  g.setAttribute("mat", new THREE.BufferAttribute(new Float32Array(count).fill(mat), 1))
  return g
}

const cache = new Map()
/**
 * Body, armour and gear in one skinned geometry. cell: the body's mesh resolution; gear detail follows it.
 * face: a head inside the helmet, to be seen through glass; without it the visor is solid.
 */
export function characterGeometry(cell = 0.011, face = false) {
  const key = `${cell}${face}`
  if (cache.has(key)) return cache.get(key)
  const q = THREE.MathUtils.clamp((0.02 - cell) / 0.009, 0, 1)
  const head = face ? headParts(MAT, { cell: cell * 0.45 }) : { sculpted: [], rigid: [] }
  const g = mergeGeometries([
    bodyGeometry(cell),
    plates(ARMOUR, 0.012, cell * 0.8, MAT.shell),
    helmet(face ? Math.min(cell * 0.75, 0.01) : cell * 0.9), // hers has an open visor with an edge to keep
    ...head.sculpted,
    ...[...parts(q, face), ...head.rigid].map(asSkinned),
  ])
  g.computeBoundingSphere()
  cache.set(key, g)
  return g
}
