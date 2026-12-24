// One buffer for a room's whole model: every part carries its own paint per vertex (colour, roughness, metal,
// glow), so trim, furniture and machines are one draw call and one shader, on a phone too.
import * as THREE from "three"
import { attribute, clamp, float, fract, mix, smoothstep, step, texture, uniform, uv, vec3 } from "three/tsl"

import { decal } from "./decals.js"

/** Paint: [colour, roughness, metal, glow, blink]. blink: flashes per second of a glowing part, 0 steady. */
export const PAINT = {
  steel: [0x9aa3ab, 0.42, 0.85],
  dark: [0x2b3138, 0.5, 0.7],
  black: [0x14171a, 0.55, 0.3],
  rubber: [0x1b1d20, 0.9, 0],
  white: [0xdfe4e8, 0.45, 0.1],
  cream: [0xd8cdb8, 0.55, 0.05],
  grey: [0x7f8890, 0.55, 0.2],
  navy: [0x2f4560, 0.6, 0.15],
  teal: [0x2f7d82, 0.5, 0.15],
  green: [0x4c7a55, 0.55, 0.15],
  olive: [0x5d6448, 0.65, 0.15],
  red: [0xb23a2a, 0.5, 0.2],
  orange: [0xd8722a, 0.5, 0.2],
  yellow: [0xe0b02c, 0.5, 0.2],
  copper: [0xb87345, 0.38, 0.9],
  brass: [0xc9a356, 0.35, 0.9],
  wood: [0x8a5f3c, 0.7, 0],
  cloth: [0x6f7f92, 0.95, 0],
  sheet: [0xe6e9ea, 0.9, 0],
  blanket: [0xb0503a, 0.95, 0],
  leaf: [0x4f9a3c, 0.6, 0],
  leafDark: [0x2f6b34, 0.65, 0],
  soil: [0x3a2a1e, 1, 0],
  tomato: [0xd2341f, 0.35, 0],
  glass: [0x9fc4d6, 0.08, 0.1],
  ice: [0xcfe6f4, 0.12, 0],
  ledG: [0x3dff8a, 1, 0, 5, 0.7],
  ledR: [0xff4030, 1, 0, 5, 1.1],
  ledB: [0x58c8ff, 1, 0, 5, 0.4],
  ledA: [0xffb030, 1, 0, 5, 0.9],
  lit: [0xfff0d8, 1, 0, 3],
}

const _v = new THREE.Vector3()
const _n = new THREE.Vector3()
const _c = new THREE.Color()

export class Mesher {
  constructor(rnd = Math.random) {
    this.rnd = rnd
    this.pos = []
    this.nrm = []
    this.uvs = []
    this.tint = []
    this.srf = []
    this.idx = []
    this.m = new THREE.Matrix4()
    this.r = new THREE.Matrix3()
    this.lights = [] // what the parts give off, for the light bake: { at, color, power, range }
  }

  /** Model fn's parts in a local frame: feet at (x, y, z), front towards yaw, optionally pitched about x. */
  at(x, y, z, yaw, fn, pitch = 0, roll = 0) {
    const m = this.m
    const r = this.r
    this.m = m.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ")).setPosition(x, y, z))
    this.r = new THREE.Matrix3().setFromMatrix4(this.m)
    fn()
    this.m = m
    this.r = r
  }

  paint(p) {
    const [hex, rough, metal, glow = 0, blink = 0] = typeof p === "string" ? PAINT[p] : p
    _c.set(hex)
    return { r: _c.r, g: _c.g, b: _c.b, rough, metal, glow, blink }
  }

  vert(x, y, z, nx, ny, nz, u, v, p, wear = 0) {
    _v.set(x, y, z).applyMatrix4(this.m)
    _n.set(nx, ny, nz).applyMatrix3(this.r)
    this.pos.push(_v.x, _v.y, _v.z)
    this.nrm.push(_n.x, _n.y, _n.z)
    this.uvs.push(u, v)
    this.tint.push(p.r, p.g, p.b)
    this.srf.push(p.rough, p.metal, p.glow, p.glow ? p.blink : wear)
    return this.pos.length / 3 - 1
  }

  quad(a, b, c, d, n, p, uv, wear = 0) {
    const i = this.vert(...a, ...n, ...uv(a), p, wear)
    this.vert(...b, ...n, ...uv(b), p, wear)
    this.vert(...c, ...n, ...uv(c), p, wear)
    this.vert(...d, ...n, ...uv(d), p, wear)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  /** A box from corner to corner; bevel is the width of its chamfered edges in metres, which catch the light and wear first. */
  box(paint, x0, y0, z0, x1, y1, z1, bevel = 0.012) {
    const p = this.paint(paint)
    const lo = [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)]
    const hi = [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)]
    const b = Math.min(bevel, ...lo.map((v, i) => (hi[i] - v) * 0.3))
    const off = this.rnd() * 4
    const P = (sx, sy, sz, ix, iy, iz) => [sx > 0 ? hi[0] - ix : lo[0] + ix, sy > 0 ? hi[1] - iy : lo[1] + iy, sz > 0 ? hi[2] - iz : lo[2] + iz]
    const uv = (ax) => (q) => (ax === 0 ? [q[2] / 2 + off, q[1] / 2 + off] : ax === 1 ? [q[0] / 2 + off, q[2] / 2 + off] : [q[0] / 2 + off, q[1] / 2 + off])
    for (let ax = 0; ax < 3; ax++) {
      const [u, w] = [(ax + 1) % 3, (ax + 2) % 3]
      for (const s of [-1, 1]) {
        const n = [0, 0, 0]
        n[ax] = s
        const corner = (su, sw) => {
          const sg = [0, 0, 0]
          sg[ax] = s
          sg[u] = su
          sg[w] = sw
          const ins = [b, b, b]
          ins[ax] = 0
          return P(...sg, ...ins)
        }
        const f = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]
        if (s < 0) f.reverse()
        this.quad(...f, n, p, uv(ax))
      }
    }
    if (b < 0.002) return
    // chamfers: one per edge, where faces of axes a and c meet along axis e
    for (let e = 0; e < 3; e++) {
      const [a, c] = [(e + 1) % 3, (e + 2) % 3]
      for (const sa of [-1, 1])
        for (const sc of [-1, 1]) {
          const n = [0, 0, 0]
          n[a] = sa * Math.SQRT1_2
          n[c] = sc * Math.SQRT1_2
          const pt = (onA, se) => {
            const sg = [0, 0, 0]
            sg[a] = sa
            sg[c] = sc
            sg[e] = se
            const ins = [b, b, b]
            ins[onA ? a : c] = 0
            return P(...sg, ...ins)
          }
          const f = [pt(true, -1), pt(false, -1), pt(false, 1), pt(true, 1)]
          if (sa * sc < 0) f.reverse()
          this.quad(...f, n, p, uv(a), 1)
        }
    }
    const k = 1 / Math.sqrt(3)
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const t = [P(sx, sy, sz, 0, b, b), P(sx, sy, sz, b, 0, b), P(sx, sy, sz, b, b, 0)]
          if (sx * sy * sz < 0) t.reverse()
          const i = this.pos.length / 3
          for (const q of t) this.vert(...q, sx * k, sy * k, sz * k, q[0], q[1], p, 1)
          this.idx.push(i, i + 1, i + 2)
        }
  }

  /** Centre-bottom form: a w x h x d box standing at (x, y, z). */
  block(paint, x, y, z, w, h, d, bevel) {
    this.box(paint, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, bevel)
  }

  /** A turned shape about y: profile [[radius, y], ...] from bottom to top, hard where a point repeats. */
  lathe(paint, x, y, z, profile, seg = 14) {
    const p = this.paint(paint)
    const off = this.rnd() * 4
    for (let k = 0; k < profile.length - 1; k++) {
      const [r0, y0] = profile[k]
      const [r1, y1] = profile[k + 1]
      const l = Math.hypot(r1 - r0, y1 - y0)
      if (l < 1e-6) continue
      const nr = (y1 - y0) / l
      const ny = (r0 - r1) / l
      const base = this.pos.length / 3
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2
        const [s, c] = [Math.sin(a), Math.cos(a)]
        const u = (a * Math.max(r0, r1)) / 2 + off
        this.vert(x + s * r0, y + y0, z + c * r0, s * nr, ny, c * nr, u, y0 / 2 + off, p)
        this.vert(x + s * r1, y + y1, z + c * r1, s * nr, ny, c * nr, u, y1 / 2 + r1 / 2 + off, p)
      }
      for (let i = 0; i < seg; i++) {
        const q = base + i * 2
        this.idx.push(q, q + 2, q + 3, q, q + 3, q + 1)
      }
    }
  }

  /** A capped cylinder from (x, y, z), h long along an axis, edges chamfered. */
  cyl(paint, x, y, z, r, h, axis = "y", seg = 14, r1 = r) {
    const b = Math.min(0.012, r * 0.2, h * 0.2)
    const prof = [[0, 0], [r - b, 0], [r, b], [r1, h - b], [r1 - b, h], [0, h]]
    if (axis === "y") return this.lathe(paint, x, y, z, prof, seg)
    this.at(x, y, z, axis === "x" ? Math.PI / 2 : 0, () => this.lathe(paint, 0, 0, 0, prof, seg), Math.PI / 2)
  }

  /** A ring lying about y at height y. */
  ring(paint, x, y, z, r, t, seg = 18) {
    const prof = []
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2
      prof.push([r + Math.cos(a) * t, Math.sin(a) * t])
    }
    this.lathe(paint, x, y, z, prof, seg)
  }

  /** Any three.js geometry, painted; its position and normals only. */
  geo(paint, g, wear = 0) {
    const p = this.paint(paint)
    const a = g.attributes.position
    const n = g.attributes.normal
    const base = this.pos.length / 3
    for (let i = 0; i < a.count; i++) this.vert(a.getX(i), a.getY(i), a.getZ(i), n.getX(i), n.getY(i), n.getZ(i), (a.getX(i) + a.getZ(i)) / 2, a.getY(i) / 2, p, wear)
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i))
    else for (let i = 0; i < a.count; i++) this.idx.push(base + i)
    g.dispose()
  }

  /** A pipe or cable through points [[x, y, z], ...]; tight keeps its corners. */
  tube(paint, pts, r, { seg = 7, div = 5 * pts.length, tight = false } = {}) {
    const v = pts.map((q) => new THREE.Vector3(...q))
    this.geo(paint, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, false, tight ? "catmullrom" : "centripetal", tight ? 0.05 : 0.5), div, r, seg))
  }

  /** Light given off by a part, in the current frame, for the bake. */
  light(x, y, z, color, power, range = 4) {
    const v = new THREE.Vector3(x, y, z).applyMatrix4(this.m)
    this.lights.push({ at: [v.x, v.y, v.z], color, power, range })
  }

  /** A picture from the decal sheet, facing the current frame's front (see decals.js). */
  pic(name, x, y, z, w, h, glow = 0) {
    this.flat ??= new Mesher()
    this.flat.m = this.m
    this.flat.r = this.r
    decal(this.flat, name, x, y, z, w, h, glow)
  }

  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nrm, 3))
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uvs, 2))
    g.setAttribute("tint", new THREE.Float32BufferAttribute(this.tint, 3))
    g.setAttribute("srf", new THREE.Float32BufferAttribute(this.srf, 4))
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    return g
  }
}

export const kitTime = uniform(0)
let kit = null
/** The one material every Mesher part wears: grime in the flats, bare metal where the edges have worn. Shared by all rooms. */
export function kitMaterial(grime) {
  if (kit) return kit
  const m = new THREE.MeshStandardNodeMaterial({ envMapIntensity: 0.6 })
  const srf = attribute("srf", "vec4")
  const tint = attribute("tint", "vec3")
  const g = texture(grime, uv())
  const lit = step(0.001, srf.z)
  const wear = srf.w.mul(float(1).sub(lit)).mul(smoothstep(0.42, 0.62, g.g))
  m.colorNode = mix(tint.mul(g.r.mul(0.55).add(0.62)), vec3(0.55, 0.56, 0.58), wear).mul(float(1).sub(lit))
  m.roughnessNode = clamp(mix(srf.x, 0.35, wear).add(g.b.sub(0.5).mul(0.35)), 0.06, 1)
  m.metalnessNode = mix(srf.y, 0.9, wear)
  // a blinking lamp: on for the first 60% of its beat, each at its own offset
  const beat = step(fract(kitTime.mul(srf.w).add(uv().x)), 0.6)
  m.emissiveNode = tint.mul(srf.z).mul(mix(1, beat.mul(0.9).add(0.1), step(0.001, srf.w)))
  m.userData.shared = true
  kit = m
  return m
}
