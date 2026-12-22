// Turns a level into a lit, dressed scene. Static boxes merge per material; mechanisms get their
// own meshes and an update() that follows the simulation.
import * as THREE from "three"
import { materialColor, materialRoughness, mix, positionWorld } from "three/tsl"

import { boxesGeometry, mergeStatic, toBox } from "./boxes.js"
import { holoMaterial, shaftMaterial } from "./holo.js"
import { dressKit } from "./kit.js"
import { motes } from "./particles.js"
import { puddles } from "./post.js"
import { screenTexture, signTexture, surfaces } from "./textures.js"
import { THEMES } from "./themes.js"

const Q = { low: 0, medium: 1, high: 2, ultra: 3 }
const UP = new THREE.Vector3(0, 1, 0)

const glowMat = (color, intensity = 3) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 1 })
/** Floor tiles with standing water: darker, mirror-smooth where the puddle mask says so. */
function wetFloor(tex, color) {
  const m = new THREE.MeshStandardNodeMaterial({ map: tex.map, normalMap: tex.normalMap, roughnessMap: tex.roughnessMap, color, metalness: 0.2, normalScale: new THREE.Vector2(0.6, 0.6) })
  const wet = puddles(positionWorld.xz)
  m.colorNode = materialColor.mul(mix(1, 0.5, wet))
  m.roughnessNode = mix(materialRoughness, 0.04, wet)
  m.envMapIntensity = 1
  return m
}
const basic = (r, g, b, extra = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(r, g, b), ...extra })

/** Is point p inside any of the boxes? */
const solidAt = (boxes, p) => boxes.some((b) => p[0] > b.min[0] && p[0] < b.max[0] && p[1] > b.min[1] && p[1] < b.max[1] && p[2] > b.min[2] && p[2] < b.max[2])

/** Tiny symbol textures shared by plates and the door panels that wait on them. */
const SYMBOLS = ["circle", "triangle", "square", "diamond"]
const symbolTex = new Map()
function symbol(kind) {
  if (symbolTex.has(kind)) return symbolTex.get(kind)
  const c = document.createElement("canvas")
  c.width = c.height = 128
  const g = c.getContext("2d")
  g.strokeStyle = "#fff"
  g.lineWidth = 12
  g.beginPath()
  if (kind === "circle") g.arc(64, 64, 38, 0, Math.PI * 2)
  if (kind === "square") g.rect(28, 28, 72, 72)
  const hex = [0, 1, 2, 3, 4, 5].map((k) => [64 + Math.sin((k * Math.PI) / 3) * 42, 64 + Math.cos((k * Math.PI) / 3) * 42])
  const poly = { triangle: [[64, 22], [106, 98], [22, 98]], diamond: [[64, 18], [110, 64], [64, 110], [18, 64]], hex }[kind]
  if (poly) {
    poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.closePath()
  }
  g.stroke()
  const t = new THREE.CanvasTexture(c)
  symbolTex.set(kind, t)
  return t
}

function glyphTexture() {
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const g = c.getContext("2d")
  g.translate(128, 128)
  g.strokeStyle = "#fff"
  for (let r = 0; r < 3; r++) {
    g.lineWidth = 3 - r
    g.globalAlpha = 0.9 - r * 0.25
    const rad = 110 - r * 26
    for (let i = 0; i < 24; i++) {
      if ((i + r) % 3 === 0) continue
      g.beginPath()
      g.arc(0, 0, rad, (i / 24) * Math.PI * 2, ((i + 0.7) / 24) * Math.PI * 2)
      g.stroke()
    }
  }
  const t = new THREE.CanvasTexture(c)
  return t
}

function radialTexture() {
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grd.addColorStop(0, "rgba(255,255,255,1)")
  grd.addColorStop(0.35, "rgba(255,255,255,0.35)")
  grd.addColorStop(1, "rgba(255,255,255,0)")
  g.fillStyle = grd
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}
let radial = null

export function buildRoom(level, { quality, accent }) {
  const q = Q[quality] ?? 2
  const th = THEMES[level.theme]
  const S = surfaces(quality)
  radial ??= radialTexture()
  const group = new THREE.Group()
  const solids = level.solids.map(toBox)
  const B = level.bounds
  const lights = []
  const tickers = []

  const std = (tex, color, extra = {}) =>
    new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normalMap, roughnessMap: tex.roughnessMap, color, envMapIntensity: 0.35, ...extra })
  const mats = {
    wall: std(S.panels, th.wall, { metalness: 0.15 }),
    floor: wetFloor(S.tiles, th.floor),
    ceil: std(S.ceiling, th.ceil),
    metal: std(S.brushed, th.metal, { metalness: 0.65 }),
    rail: std(S.brushed, 0xb8c0c8, { metalness: 0.85 }),
    crate: std(S.crate, 0xb8642c, { metalness: 0.35 }),
    console: std(S.brushed, 0x2c3238, { metalness: 0.6 }),
    grate: std(S.grating, th.metal, { metalness: 0.6 }),
    pod: std(S.brushed, 0xd8dee4, { metalness: 0.4 }),
    hazard: std(S.hazard, 0xffffff, { metalness: 0.2 }),
    dark: std(S.brushed, 0x22272d, { metalness: 0.7 }),
    planter: std(S.brushed, 0x3a4046, { metalness: 0.5 }),
    pit: std(S.panels, 0x161d24, { metalness: 0.3 }),
  }

  // static geometry, merged by material
  const byMat = {}
  for (const s of level.solids) (byMat[s[6] ?? "wall"] ??= []).push(toBox(s))
  for (const [m, boxes] of Object.entries(byMat)) {
    const mesh = new THREE.Mesh(boxesGeometry(boxes), mats[m] ?? mats.wall)
    mesh.receiveShadow = true
    mesh.castShadow = m !== "floor" && m !== "ceil"
    group.add(mesh)
  }

  const add = (geo, mat, x, y, z, parent = group) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }

  // ---- dressing -------------------------------------------------------------
  const lampMat = glowMat(th.lamp, 3.2)
  const lamps = []
  const shaftMat = q >= 1 ? shaftMaterial(th.lamp, q >= 2 ? 0.035 : 0.028) : null
  if (shaftMat) tickers.push((t) => (shaftMat.uniforms.uTime.value = t))
  const step = 4
  for (let x = B.x0 + step / 2; x < B.x1; x += step)
    for (let z = B.z0 + step / 2; z < B.z1; z += step) {
      const y = B.h - 0.05
      if (solidAt(solids, [x, y - 0.3, z])) continue
      const lamp = add(new THREE.BoxGeometry(1.1, 0.06, 0.24), lampMat, x, y, z)
      lamp.userData.base = [x, y, z]
      lamps.push(lamp)
      add(new THREE.BoxGeometry(1.3, 0.08, 0.4), mats.dark, x, y + 0.03, z)
      if (q >= 1) {
        const hh = Math.min(B.h - 0.2, 4.2)
        add(new THREE.CylinderGeometry(0.45, 1.5, hh, 20, 1, true), shaftMat, x, y - hh / 2, z)
      }
    }
  const flicker = th.flicker ? lamps[1 % lamps.length] : undefined
  if (flicker) tickers.push((t) => (flicker.material = Math.sin(t * 13) + Math.sin(t * 7.7) > 1.2 ? mats.dark : lampMat))

  // practical lights at a few lamps, the key light with shadows, sky fill
  const nPractical = [1, 3, 4, 6][q]
  lamps
    .filter((_, i) => i % Math.max(1, Math.round(lamps.length / nPractical)) === 0)
    .slice(0, nPractical)
    .forEach((l) => {
      const p = new THREE.PointLight(th.lamp, 9, 9, 2)
      p.position.set(l.userData.base[0], l.userData.base[1] - 0.4, l.userData.base[2])
      group.add(p)
      lights.push(p)
    })
  const cx = (B.x0 + B.x1) / 2
  const cz = (B.z0 + B.z1) / 2
  const key = new THREE.SpotLight(th.key, th.keyPower / 14, B.h * 4, Math.min(1.25, Math.atan(Math.max(B.x1 - B.x0, B.z1 - B.z0) / 2 / B.h) + 0.2), 0.7, 1.6)
  key.position.set(cx, B.h - 0.3, cz + 2)
  key.target.position.set(cx, 0, cz - 1)
  if (q >= 1) {
    key.castShadow = true
    key.shadow.mapSize.setScalar(q >= 2 ? 2048 : 1024)
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.03
    key.shadow.camera.near = 0.5
    key.shadow.camera.far = B.h * 4
  }
  group.add(key, key.target)
  const hemi = new THREE.HemisphereLight(th.ambient[0], th.ambient[1], th.ambient[2])
  group.add(hemi)

  // walls: ribs, a glowing skirting line, pipes under the ceiling
  const ribMat = mats.metal
  const trimMat = glowMat(th.glow, 1.6)
  const sides = [
    { a: "x", fixed: B.z0, dir: 1, from: B.x0, to: B.x1 },
    { a: "x", fixed: B.z1, dir: -1, from: B.x0, to: B.x1 },
    { a: "z", fixed: B.x0, dir: 1, from: B.z0, to: B.z1 },
    { a: "z", fixed: B.x1, dir: -1, from: B.z0, to: B.z1 },
  ]
  const wallBehind = (s, u, y) => {
    const p = s.a === "x" ? [u, y, s.fixed - s.dir * 0.1] : [s.fixed - s.dir * 0.1, y, u]
    return solidAt(solids, p)
  }
  for (const s of sides) {
    for (let u = s.from + 1.5; u < s.to - 0.5; u += 3) {
      if (!wallBehind(s, u, 1.3) || !wallBehind(s, u, B.h - 0.5)) continue
      const geo = s.a === "x" ? new THREE.BoxGeometry(0.24, B.h, 0.07) : new THREE.BoxGeometry(0.07, B.h, 0.24)
      const off = s.dir * 0.035
      add(geo, ribMat, s.a === "x" ? u : s.fixed + off, B.h / 2, s.a === "x" ? s.fixed + off : u).receiveShadow = true
    }
    // skirting light, split around gaps
    let start = null
    for (let u = s.from; u <= s.to + 0.001; u += 0.25) {
      const ok = u < s.to && wallBehind(s, u, 0.3)
      if (ok && start === null) start = u
      if ((!ok || u >= s.to) && start !== null) {
        const len = u - start
        if (len > 0.3) {
          const geo = s.a === "x" ? new THREE.BoxGeometry(len, 0.025, 0.02) : new THREE.BoxGeometry(0.02, 0.025, len)
          const mid = start + len / 2
          add(geo, trimMat, s.a === "x" ? mid : s.fixed + s.dir * 0.012, 0.14, s.a === "x" ? s.fixed + s.dir * 0.012 : mid)
        }
        start = null
      }
    }
  }
  const pipeMat = mats.rail
  for (const s of sides.filter((s) => s.to - s.from > 6)) {
    for (const [r, dy, dw] of [[0.09, 0.28, 0.32], [0.06, 0.5, 0.5]]) {
      const len = s.to - s.from
      const geo = new THREE.CylinderGeometry(r, r, len, 10)
      geo.rotateZ(Math.PI / 2)
      if (s.a === "z") geo.rotateY(Math.PI / 2)
      const mid = (s.from + s.to) / 2
      const pos = s.a === "x" ? [mid, B.h - dy, s.fixed + s.dir * dw] : [s.fixed + s.dir * dw, B.h - dy, mid]
      if (solidAt(solids, pos)) continue
      add(geo, pipeMat, ...pos).castShadow = true
    }
  }

  // signage above the way out
  const exitZone = level.exits?.[0]?.box ?? level.exit
  if (exitZone) {
    const ex = level.id === "fin" ? 0 : (exitZone[0] + exitZone[3]) / 2
    const ey = level.id === "fin" ? 3.6 : exitZone[1] + 3.05
    const ez = level.id === "fin" ? -10.77 : B.z0 + 0.03
    const tex = signTexture(th.sign[0], th.sign[1], { accent })
    const sign = add(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.6 }), ex, ey, ez)
    sign.userData.sign = true
    if (level.id !== "fin") {
      const alcoveLight = new THREE.PointLight(0xdfe9ff, 10, 6, 2)
      alcoveLight.position.set(ex, exitZone[1] + 2.4, (exitZone[2] + exitZone[5]) / 2)
      group.add(alcoveLight)
      lights.push(alcoveLight)
      add(new THREE.BoxGeometry(2.2, 2.4, 0.04), glowMat(0xdfe9ff, 1.4), ex, exitZone[1] + 1.4, exitZone[2] - 0.15)
    }
  }

  // windows into the lake: frosted panels lit from outside, between the ribs
  const iceMat = new THREE.MeshStandardMaterial({ map: S.frost.map, emissiveMap: S.frost.map, emissive: 0x3d6f9c, emissiveIntensity: 0.35, color: 0x0b1620, roughness: 0.15, metalness: 0.1 })
  const frameMat = mats.dark
  for (const s of sides.filter((s) => s.a === "z")) {
    for (let u = s.from + 3; u < s.to - 2; u += 6) {
      if (!wallBehind(s, u - 0.8, 1.2) || !wallBehind(s, u + 0.8, 2.6) || !wallBehind(s, u, 2)) continue
      const x = s.fixed + s.dir * 0.03
      if (solidAt(solids, [s.fixed + s.dir * 0.4, 1.9, u])) continue
      const win = add(new THREE.PlaneGeometry(1.5, 1.1), iceMat, x, 1.95, u)
      win.rotation.y = s.dir > 0 ? Math.PI / 2 : -Math.PI / 2
      add(new THREE.BoxGeometry(0.08, 1.3, 1.7), frameMat, s.fixed + s.dir * 0.02, 1.95, u).receiveShadow = true
      win.position.x = s.fixed + s.dir * 0.065
    }
  }

  dressKit({ level, th, B, q, group, mats, glowMat, tickers, sides, wallBehind, solidAt, solids })

  // the door you came in by, sealed behind you
  if (level.id !== "p1") {
    const back = new THREE.Group()
    back.position.set(0, 1.3, B.z1 - 0.06)
    group.add(back)
    add(new THREE.BoxGeometry(1.8, 2.6, 0.1), std(S.brushed, 0x50575f, { metalness: 0.75 }), 0, 0, 0, back)
    for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.14, 2.6, 0.12), mats.hazard, sx * 0.83, 0, 0, back)
    add(new THREE.BoxGeometry(2.1, 0.06, 0.04), glowMat(0xff3030, 1.6), 0, 1.4, -0.03, back)
  }

  setpieces(level, { add, group, mats, lights, tickers, glowMat, S })

  // ---- mechanisms -------------------------------------------------------------
  const plateIndex = Object.fromEntries(level.plates.map((p, i) => [p.id, i]))
  const socketIndex = Object.fromEntries((level.sockets ?? []).map((s, i) => [s.id, i]))
  const glowCyan = new THREE.Color(0x7fe8ff)

  const plates = level.plates.map((p, i) => {
    const g = new THREE.Group()
    g.position.set(p.at[0], p.at[1], p.at[2])
    const size = p.size ?? 1.2
    add(new THREE.BoxGeometry(size, 0.04, size), mats.dark, 0, 0.02, 0, g).receiveShadow = true
    const pad = add(new THREE.BoxGeometry(size * 0.78, 0.035, size * 0.78), mats.metal, 0, 0.05, 0, g)
    const ring = glowMat(th.glow, 0.6)
    for (const [w, d, x, z] of [[size, 0.04, 0, size / 2 - 0.02], [size, 0.04, 0, -size / 2 + 0.02], [0.04, size, size / 2 - 0.02, 0], [0.04, size, -size / 2 + 0.02, 0]])
      add(new THREE.BoxGeometry(w, 0.045, d), ring, x, 0.025, z, g)
    const symMat = new THREE.MeshBasicMaterial({ map: symbol(SYMBOLS[i % 4]), transparent: true, color: new THREE.Color(0.4, 0.5, 0.55), depthWrite: false })
    const sym = add(new THREE.PlaneGeometry(size * 0.45, size * 0.45), symMat, 0, 0.071, 0, pad)
    sym.rotation.x = -Math.PI / 2
    group.add(g)
    return { pad, ring, symMat, lit: 0 }
  })

  const doorMat = std(S.brushed, 0x50575f, { metalness: 0.75 })
  const doors = level.doors.map((d) => {
    const b = toBox(d.box)
    const w = b.max[0] - b.min[0]
    const dz = b.max[2] - b.min[2]
    const alongX = w > dz
    const H = b.max[1] - b.min[1]
    const slab = new THREE.Group()
    const len = alongX ? w : dz
    const geo = alongX ? new THREE.BoxGeometry(w, H, 0.16) : new THREE.BoxGeometry(0.16, H, dz)
    add(geo, doorMat, 0, 0, 0, slab).castShadow = true
    for (const s of [-1, 1]) {
      const strip = alongX ? new THREE.BoxGeometry(0.14, H, 0.18) : new THREE.BoxGeometry(0.18, H, 0.14)
      add(strip, mats.hazard, alongX ? s * (len / 2 - 0.07) : 0, 0, alongX ? 0 : s * (len / 2 - 0.07), slab)
    }
    const cx = (b.min[0] + b.max[0]) / 2
    const cz = (b.min[2] + b.max[2]) / 2
    slab.position.set(cx, b.min[1] + H / 2, cz)
    group.add(slab)
    // the door's face shows which plates and sockets it waits for, at eye level (an exit sign covers the space above)
    const need = (d.open ?? [])
      .map((id) => ({ inv: id[0] === "!", i: plateIndex[id.replace("!", "")], s: socketIndex[id.replace("!", "")] }))
      .filter((n) => n.i !== undefined || n.s !== undefined)
    const pips = []
    for (const side of [-1, 1]) {
      need.forEach((n, k) => {
        const mat = new THREE.MeshBasicMaterial({ map: symbol(n.s !== undefined ? "hex" : SYMBOLS[n.i % 4]), transparent: true, depthWrite: false, color: new THREE.Color(1, 0.25, 0.2) })
        const off = (k - (need.length - 1) / 2) * 0.42
        const m = add(new THREE.PlaneGeometry(0.3, 0.3), mat, alongX ? off : side * 0.092, 1.7 - H / 2, alongX ? side * 0.092 : off, slab)
        m.rotation.y = alongX ? (side > 0 ? 0 : Math.PI) : side > 0 ? Math.PI / 2 : -Math.PI / 2
        pips.push({ mat, n })
      })
    }
    const bar = glowMat(0xff3030, 2.2)
    for (const side of [-1, 1]) add(alongX ? new THREE.BoxGeometry(len, 0.05, 0.03) : new THREE.BoxGeometry(0.03, 0.05, len), bar, cx + (alongX ? 0 : side * 0.27), b.max[1] + 0.08, cz + (alongX ? side * 0.27 : 0))
    return { slab, base: b.min[1] + H / 2, H, pips, bar, was: 0, kick: 0 }
  })

  const lifts = level.lifts.map((l) => {
    const b = toBox(l.box)
    const w = b.max[0] - b.min[0]
    const d = b.max[2] - b.min[2]
    const h = b.max[1] - b.min[1]
    const g = new THREE.Group()
    add(new THREE.BoxGeometry(w, h, d), mats.grate, 0, 0, 0, g).receiveShadow = true
    const edge = glowMat(0xffb21f, 0.8)
    for (const [ew, ed, x, z] of [[w, 0.08, 0, d / 2 - 0.04], [w, 0.08, 0, -d / 2 + 0.04], [0.08, d, w / 2 - 0.04, 0], [0.08, d, -w / 2 + 0.04, 0]])
      add(new THREE.BoxGeometry(ew, 0.03, ed), edge, x, h / 2 + 0.005, z, g)
    add(new THREE.BoxGeometry(w * 0.9, 0.3, d * 0.9), mats.dark, 0, -h / 2 - 0.15, 0, g).castShadow = true
    const base = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2]
    g.position.set(...base)
    group.add(g)
    if (Math.max(w, d) <= 3 && l.to[1] > 0) {
      for (const sx of [-1, 1]) {
        const railH = l.to[1] + 1.2
        add(new THREE.BoxGeometry(0.1, railH, 0.1), mats.rail, base[0] + sx * (w / 2 + 0.08), b.max[1] + railH / 2 - 0.6, base[2] - d / 2 - 0.08).castShadow = true
      }
    }
    return { g, base, to: l.to, edge, last: 0 }
  })

  // energy cells: an amber core in a caged canister; sockets are floor cups that light up when filled
  const CELL = 0xffa53a
  const cageMat = mats.rail
  const cells = (level.cells ?? []).map(() => {
    const g = new THREE.Group()
    for (const y of [0.03, 0.39]) add(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20), cageMat, 0, y, 0, g).castShadow = true
    const core = glowMat(CELL, 2.5)
    add(new THREE.CylinderGeometry(0.085, 0.085, 0.3, 16), core, 0, 0.21, 0, g)
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4
      add(new THREE.BoxGeometry(0.025, 0.3, 0.025), cageMat, Math.sin(a) * 0.11, 0.21, Math.cos(a) * 0.11, g)
    }
    const handle = add(new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), cageMat, 0, 0.42, 0, g)
    handle.rotation.y = Math.PI / 2
    group.add(g)
    return { g, core, shown: null }
  })
  const sockets = (level.sockets ?? []).map((sk) => {
    const g = new THREE.Group()
    g.position.set(...sk.at)
    add(new THREE.BoxGeometry(0.8, 0.04, 0.8), mats.dark, 0, 0.02, 0, g).receiveShadow = true
    add(new THREE.CylinderGeometry(0.2, 0.24, 0.1, 24), mats.metal, 0, 0.05, 0, g).castShadow = true
    const ring = glowMat(CELL, 0.6)
    const r = add(new THREE.TorusGeometry(0.2, 0.018, 8, 32), ring, 0, 0.1, 0, g)
    r.rotation.x = Math.PI / 2
    const symMat = new THREE.MeshBasicMaterial({ map: symbol("hex"), transparent: true, color: new THREE.Color(1, 0.4, 0.15), depthWrite: false })
    const sym = add(new THREE.PlaneGeometry(0.62, 0.62), symMat, 0, 0.042, 0, g)
    sym.rotation.x = -Math.PI / 2
    group.add(g)
    return { ring, symMat, lit: 0 }
  })

  const laserCore = basic(6, 0.35, 0.25)
  const laserGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.12, 0.08), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
  const flareMat = new THREE.SpriteMaterial({ map: radial, color: new THREE.Color(3, 0.5, 0.35), blending: THREE.AdditiveBlending, depthWrite: false })
  const lasers = level.lasers.map((l) => {
    const core = add(new THREE.CylinderGeometry(0.009, 0.009, 1, 6, 1, true), laserCore, 0, 0, 0)
    const glow = add(new THREE.CylinderGeometry(0.045, 0.045, 1, 8, 1, true), laserGlow, 0, 0, 0)
    const flare = new THREE.Sprite(flareMat)
    flare.scale.setScalar(0.35)
    group.add(flare)
    return { core, glow, flare, from: new THREE.Vector3(...l.from), to: new THREE.Vector3(...l.to) }
  })
  // housings and one light per curtain
  const groups = [...new Set(level.lasers.map((l) => l.group ?? l.id))]
  const curtains = groups.map((gid) => {
    const beams = level.lasers.filter((l) => (l.group ?? l.id) === gid)
    const a = beams[0].from
    const b = beams[0].to
    for (const p of [a, b]) {
      const dir = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) ? "x" : "z"
      const geo = dir === "x" ? new THREE.BoxGeometry(0.14, 1.6, 0.22) : new THREE.BoxGeometry(0.22, 1.6, 0.14)
      add(geo, mats.dark, p[0], 0.95, p[2]).castShadow = true
      add(dir === "x" ? new THREE.BoxGeometry(0.15, 1.45, 0.05) : new THREE.BoxGeometry(0.05, 1.45, 0.15), glowMat(0xff2a1a, 2.5), p[0], 0.95, p[2])
    }
    const light = new THREE.PointLight(0xff2a1a, 6, 7, 2)
    light.position.set((a[0] + b[0]) / 2, 1, (a[2] + b[2]) / 2)
    group.add(light)
    lights.push(light)
    return { light, idx: level.lasers.map((l, i) => ((l.group ?? l.id) === gid ? i : -1)).filter((i) => i >= 0) }
  })

  const drones = level.drones.map((d) => {
    const g = new THREE.Group()
    const body = add(new THREE.SphereGeometry(0.24, 24, 16), mats.dark, 0, 0, 0, g)
    body.castShadow = true
    add(new THREE.TorusGeometry(0.34, 0.03, 8, 32), mats.metal, 0, 0, 0, g).rotation.x = Math.PI / 2
    const rotor = new THREE.Group()
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.06, 0.04, 0.36), mats.metal, s * 0.36, 0, 0, rotor)
    g.add(rotor)
    g.rotation.order = "YXZ" // yaw, then lean
    const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.8, 0.4) })
    add(new THREE.SphereGeometry(0.075, 16, 12), eyeMat, 0, 0, 0.2, g)
    const coneLen = d.range ?? 9
    const r = Math.tan((((d.fov ?? 70) / 2) * Math.PI) / 180) * coneLen
    const cg = new THREE.ConeGeometry(r, coneLen, 32, 1, true)
    cg.rotateX(-Math.PI / 2)
    cg.translate(0, 0, coneLen / 2)
    const coneMat = shaftMaterial(0xffa030, 0.09)
    const cone = add(cg, coneMat, 0, 0, 0.1, g)
    cone.rotation.x = 0.22
    const spot = new THREE.SpotLight(0xffa030, 40, coneLen + 2, (((d.fov ?? 70) / 2) * Math.PI) / 180, 0.6, 1.5)
    spot.position.set(0, 0, 0.2)
    spot.target.position.set(0, -coneLen * 0.25, coneLen)
    g.add(spot, spot.target)
    const beam = add(new THREE.CylinderGeometry(0.012, 0.012, 1, 6, 1, true), basic(0.6, 2.4, 3), 0, 0, 0)
    beam.visible = false
    group.add(g)
    return { g, eyeMat, coneMat, spot, beam, rotor, last: null }
  })

  // the port: a ring on the floor, glyphs turning, a column of light
  let port = null
  if (level.port) {
    const g = new THREE.Group()
    g.position.set(...level.port)
    const ringMat = glowMat(0x5ce1ff, 2.5)
    const ring = add(new THREE.RingGeometry(0.78, 0.92, 64), ringMat, 0, 0.012, 0, g)
    ring.rotation.x = -Math.PI / 2
    const glyphMat = new THREE.MeshBasicMaterial({ map: glyphTexture(), transparent: true, color: new THREE.Color(0.4, 1.2, 1.6), blending: THREE.AdditiveBlending, depthWrite: false })
    const glyph = add(new THREE.PlaneGeometry(1.7, 1.7), glyphMat, 0, 0.015, 0, g)
    glyph.rotation.x = -Math.PI / 2
    add(new THREE.CylinderGeometry(1.0, 1.05, 0.04, 48), mats.dark, 0, 0.0, 0, g).receiveShadow = true
    const colGeo = new THREE.CylinderGeometry(0.86, 0.86, 3.2, 40, 1, true)
    colGeo.rotateX(Math.PI)
    const colMat = shaftMaterial(0x5ce1ff, 0.18)
    const col = add(colGeo, colMat, 0, 1.6, 0, g)
    const halo = add(new THREE.TorusGeometry(0.9, 0.05, 8, 48), ringMat, 0, B.h - 0.25, 0, g)
    halo.rotation.x = Math.PI / 2
    const light = new THREE.PointLight(0x5ce1ff, 8, 6, 2)
    light.position.set(0, 0.6, 0)
    g.add(light)
    lights.push(light)
    group.add(g)
    port = { g, ringMat, glyph, glyphMat, colMat, col, light }
  }

  const terminals = level.terminals.map((t) => {
    // the console sits behind the reading spot; find its facing from the nearest console solid
    const c = level.solids.filter((s) => s[6] === "console").map(toBox).sort((a, b) => dist2(a, t.at) - dist2(b, t.at))[0]
    const ccx = (c.min[0] + c.max[0]) / 2
    const ccz = (c.min[2] + c.max[2]) / 2
    const face = Math.atan2(t.at[0] - ccx, t.at[2] - ccz)
    const tex = screenTexture(`AYZ-${level.id.toUpperCase()} · LOG`, level.id.length)
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.6, color: 0x000000 })
    const screen = add(new THREE.PlaneGeometry(0.62, 0.4), mat, ccx, c.max[1] + 0.22, ccz)
    screen.rotation.order = "YXZ"
    screen.rotation.y = face
    screen.rotation.x = -0.45
    const light = new THREE.PointLight(0x7fe8ff, 2.5, 3, 2)
    light.position.set(t.at[0], c.max[1] + 0.4, t.at[2])
    group.add(light)
    return { mat, light, log: t.log }
  })

  // dust in the air, rising slowly through the lamp light
  let dust = null
  if (q >= 1) {
    dust = motes([0, 250, 450, 700][q], { min: [B.x0, 0, B.z0], max: [B.x1, B.h, B.z1] }, { size: 0.035, color: th.lamp, opacity: 0.5, fall: -0.04, sway: 0.2 })
    group.add(dust)
  }

  // ---- per frame ----------------------------------------------------------------------
  const tmp = new THREE.Vector3()
  const color = new THREE.Color()
  function update(v, dt, t) {
    for (const f of tickers) f(t)
    level.plates.forEach((p, i) => {
      const P = plates[i]
      P.lit += ((v.plates[i] ? 1 : 0) - P.lit) * Math.min(1, dt * 12)
      P.pad.position.y = 0.05 - P.lit * 0.018
      P.ring.emissive.copy(color.set(th.glow).lerp(glowCyan, P.lit))
      P.ring.emissiveIntensity = 0.6 + P.lit * 4
      P.symMat.color.setRGB(0.4 + P.lit * 2.2, 0.5 + P.lit * 2.4, 0.55 + P.lit * 2.6)
    })
    level.doors.forEach((d, i) => {
      const D = doors[i]
      // the locks let go with a jolt, then the slab eases up; eased stays above the sim's box once she fits under (o > 0.5)
      const o = v.doors[i]
      if (o > 0 && D.was === 0) D.kick = 1
      D.was = o
      D.kick = Math.max(0, D.kick - dt * 3.5)
      D.slab.position.y = D.base + o * o * (3 - 2 * o) * D.H + Math.sin(t * 95) * 0.012 * D.kick
      for (const pip of D.pips) {
        const on = pip.n.s !== undefined ? v.sockets[pip.n.s] : v.plates[pip.n.i]
        const ok = pip.n.inv ? !on : on
        pip.mat.color.setRGB(ok ? 0.5 : 1.6, ok ? 2.6 : 0.25, ok ? 1.2 : 0.2)
      }
      D.bar.emissive.setHex(v.doors[i] > 0.01 ? 0x30ff7a : 0xff3030)
    })
    cells.forEach((C, i) => {
      const c = v.cells[i]
      const want = tmp.set(c.p[0], c.p[1] + (c.in ? 0.08 : 0), c.p[2])
      // glide the last few centimetres into a hand or a socket; jump on a loop restart
      if (!C.shown || C.shown.distanceTo(want) > 2.5) C.shown = want.clone()
      else C.shown.lerp(want, 1 - Math.exp(-dt * 20))
      C.g.position.copy(C.shown)
      C.g.rotation.y = c.yaw
      C.core.emissiveIntensity = c.in ? 6 : 2.2 + Math.sin(t * 3 + i) * 0.6
    })
    sockets.forEach((K, i) => {
      K.lit += ((v.sockets[i] ? 1 : 0) - K.lit) * Math.min(1, dt * 10)
      K.ring.emissiveIntensity = 0.5 + Math.sin(t * 2.5 + i) * 0.25 * (1 - K.lit) + K.lit * 5
      K.symMat.color.setRGB(1 + K.lit * 1.6, 0.4 + K.lit * 1.4, 0.15 + K.lit * 0.5)
    })
    level.lifts.forEach((l, i) => {
      const L = lifts[i]
      const u = v.lifts[i]
      L.g.position.set(L.base[0] + L.to[0] * u, L.base[1] + L.to[1] * u, L.base[2] + L.to[2] * u)
      const moving = Math.abs(u - L.last) > 1e-5
      L.edge.emissiveIntensity += ((moving ? 3 : 0.8) - L.edge.emissiveIntensity) * Math.min(1, dt * 8)
      L.last = u
    })
    level.lasers.forEach((l, i) => {
      const L = lasers[i]
      const s = v.lasers[i]
      const on = s.on
      L.core.visible = L.glow.visible = on
      if (!on) {
        L.flare.visible = false
        return
      }
      tmp.set(...s.end)
      const len = tmp.distanceTo(L.from)
      const dir = tmp.clone().sub(L.from).normalize()
      for (const m of [L.core, L.glow]) {
        m.position.copy(L.from).addScaledVector(dir, len / 2)
        m.scale.set(1, Math.max(0.001, len), 1)
        m.quaternion.setFromUnitVectors(UP, dir)
      }
      const clipped = tmp.distanceTo(L.to) > 0.05
      L.flare.visible = clipped
      if (clipped) {
        L.flare.position.copy(tmp)
        L.flare.scale.setScalar(0.3 + Math.random() * 0.12)
      }
    })
    for (const c of curtains) {
      const on = c.idx.some((i) => v.lasers[i].on)
      c.light.intensity = on ? 5 + Math.sin(t * 40) * 0.6 : 0
    }
    level.drones.forEach((d, i) => {
      const D = drones[i]
      const s = v.drones[i]
      D.g.position.set(s.pos[0], s.pos[1] + Math.sin(t * 2.2 + i) * 0.06, s.pos[2])
      D.g.rotation.y = s.yaw
      // lean into its motion: nose down going forward, banked into a sideways drift
      const vx = D.last && dt > 0 ? (s.pos[0] - D.last[0]) / dt : 0
      const vz = D.last && dt > 0 ? (s.pos[2] - D.last[1]) / dt : 0
      D.last = [s.pos[0], s.pos[2]]
      const fwd = vx * Math.sin(s.yaw) + vz * Math.cos(s.yaw)
      const side = vx * Math.cos(s.yaw) - vz * Math.sin(s.yaw)
      const k = Math.min(1, dt * 5)
      D.g.rotation.x += (THREE.MathUtils.clamp(fwd * 0.09, -0.3, 0.3) - D.g.rotation.x) * k
      D.g.rotation.z += (THREE.MathUtils.clamp(-side * 0.09, -0.3, 0.3) - D.g.rotation.z) * k
      D.rotor.rotation.y += dt * (s.state === "alert" ? 22 : 12)
      const c = s.state === "alert" ? [3.2, 0.3, 0.2] : s.state === "scan" ? [0.5, 2.2, 3] : [3, 1.6, 0.35]
      D.eyeMat.color.setRGB(...c)
      D.coneMat.uniforms.uColor.value.setRGB(c[0] / 3, c[1] / 3, c[2] / 3)
      D.coneMat.uniforms.uStrength.value = s.state === "alert" ? 0.2 : 0.1
      D.spot.color.setRGB(c[0] / 3, c[1] / 3, c[2] / 3)
      D.beam.visible = !!s.target
      if (s.target) {
        tmp.set(s.target[0], s.target[1] + 1.1, s.target[2])
        const from = D.g.position
        const len = tmp.distanceTo(from)
        const dir = tmp.clone().sub(from).normalize()
        D.beam.position.copy(from).addScaledVector(dir, len / 2)
        D.beam.scale.set(1, len, 1)
        D.beam.quaternion.setFromUnitVectors(UP, dir)
        D.beam.material.color.setRGB(...c)
      }
    })
    if (port) {
      const st = v.port
      port.glyph.rotation.z += dt * (st === "recording" ? 1.6 : 0.25)
      const c = st === "recording" ? [2.4, 0.5, 0.25] : st === "ready" ? [0.4, 1.6, 2.2] : [0.25, 0.7, 0.9]
      port.glyphMat.color.setRGB(...c)
      port.colMat.uniforms.uColor.value.setRGB(c[0] / 2, c[1] / 2, c[2] / 2)
      port.colMat.uniforms.uStrength.value = st === "recording" ? 0.32 : st === "ready" ? 0.22 : 0.1
      port.light.color.setRGB(c[0] / 2.4, c[1] / 2.4, c[2] / 2.4)
      port.colMat.uniforms.uTime.value = t
    }
    for (const T of terminals) T.mat.emissiveIntensity = v.read?.has(T.log) ? 0.7 : 1.4 + Math.sin(t * 3) * 0.2
    dust?.tick(t)
  }

  mergeStatic(group, new Set([flicker, ...lasers.flatMap((l) => [l.core, l.glow])]))
  return { group, update, theme: th, solids, lights, lamps }
}

const dist2 = (b, p) => {
  const x = (b.min[0] + b.max[0]) / 2 - p[0]
  const z = (b.min[2] + b.max[2]) / 2 - p[2]
  return x * x + z * z
}

/** One-off scenery per room: the pod Defne wakes in, the plants, the well's water, the core. */
function setpieces(level, { add, group, mats, lights, tickers, glowMat }) {
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide })
  if (level.id === "p1") {
    // the canopy stands open, tilted back over the pod
    const lid = add(new THREE.CylinderGeometry(0.8, 0.8, 1.0, 24, 1, true, -Math.PI / 2, Math.PI), glass, 0, 1.3, 1.5)
    lid.rotation.z = Math.PI / 2
    lid.rotation.order = "ZXY"
    const hinge = new THREE.Group()
    hinge.position.set(0, 1.3, 2)
    group.add(hinge)
    lid.position.set(0, 0, -0.5)
    hinge.add(lid)
    hinge.rotation.x = -1.1
    add(new THREE.BoxGeometry(1.5, 0.04, 0.9), glowMat(0x7fd4ff, 0.7), 0, 1.32, 1.5)
    const l = new THREE.PointLight(0x7fd4ff, 1.2, 3, 2)
    l.position.set(0, 1.8, 1.5)
    group.add(l)
    lights.push(l)
  }
  if (level.id === "c1c") {
    // plant rows under purple grow lights
    const leaf = new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.7 })
    const fruit = new THREE.MeshStandardMaterial({ color: 0xc8321e, roughness: 0.4 })
    const leafGeo = new THREE.IcosahedronGeometry(0.22, 0)
    const fruitGeo = new THREE.SphereGeometry(0.055, 8, 6)
    for (const s of level.solids.filter((x) => x[6] === "planter")) {
      const [x0, , z0, x1, y1, z1] = s
      const n = Math.floor((z1 - z0) / 0.45)
      const leaves = new THREE.InstancedMesh(leafGeo, leaf, n * 2)
      const fruits = new THREE.InstancedMesh(fruitGeo, fruit, n * 3)
      const m = new THREE.Matrix4()
      const q = new THREE.Quaternion()
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < 2; k++) {
          const sc = 0.8 + Math.random() * 0.6
          q.setFromEuler(new THREE.Euler(Math.random(), Math.random() * 6, Math.random()))
          m.compose(new THREE.Vector3(x0 + 0.2 + k * 0.4, y1 + 0.18, z0 + 0.25 + i * 0.45), q, new THREE.Vector3(sc, sc * 1.3, sc))
          leaves.setMatrixAt(i * 2 + k, m)
        }
        for (let k = 0; k < 3; k++) {
          m.makeTranslation(x0 + 0.15 + Math.random() * 0.5, y1 + 0.15 + Math.random() * 0.25, z0 + 0.2 + i * 0.45 + Math.random() * 0.2)
          fruits.setMatrixAt(i * 3 + k, m)
        }
      }
      leaves.castShadow = true
      group.add(leaves, fruits)
      add(new THREE.BoxGeometry(x1 - x0, 0.05, z1 - z0), glowMat(0xb36bff, 3), (x0 + x1) / 2, y1 + 1.1, (z0 + z1) / 2)
      const g = new THREE.PointLight(0xb36bff, 8, 5, 2)
      g.position.set((x0 + x1) / 2, y1 + 0.9, (z0 + z1) / 2)
      group.add(g)
      lights.push(g)
    }
  }
  if (level.id === "c3b") {
    // the lake breathing at the bottom of the well
    const water = new THREE.MeshStandardMaterial({ color: 0x0a2638, emissive: 0x1b6f9a, emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.3 })
    // hazard edges, so the drop reads from any angle
    for (const z of [-7.15, -13.15]) add(new THREE.BoxGeometry(16, 0.012, 0.3), mats.hazard, 0, 0.006, z).receiveShadow = true
    const w = add(new THREE.PlaneGeometry(17, 6), water, 0, -9.9, -10)
    w.rotation.x = -Math.PI / 2
    const l = new THREE.PointLight(0x4fb0ff, 30, 14, 2)
    l.position.set(0, -8, -10)
    group.add(l)
    lights.push(l)
    tickers.push((t) => {
      water.emissiveIntensity = 0.5 + Math.sin(t * 0.8) * 0.15
      l.intensity = 26 + Math.sin(t * 1.3) * 5
    })
  }
  if (level.id === "fin") {
    // the lattice core: a cage of light around a burning seed
    const core = new THREE.Group()
    core.position.set(0, 2.8, -14.1)
    group.add(core)
    const seed = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.4, 5) }))
    core.add(seed)
    const cage = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.4, 1)), new THREE.LineBasicMaterial({ color: new THREE.Color(1.6, 1.1, 2.6) }))
    core.add(cage)
    const cage2 = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.OctahedronGeometry(2.1, 0)), new THREE.LineBasicMaterial({ color: new THREE.Color(0.9, 0.7, 1.6) }))
    core.add(cage2)
    const beam = add(new THREE.CylinderGeometry(0.25, 0.25, 6, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.9, 2.2), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 3, -14.1)
    beam.renderOrder = 2
    const l = new THREE.PointLight(0xb49bff, 60, 16, 2)
    l.position.set(0, 2.8, -14.1)
    group.add(l)
    lights.push(l)
    add(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 32), mats.dark, 0, 0.25, -14.1).receiveShadow = true
    // above the chamber roof, the 41 held in the lattice: three slow rings around the beam, each on a thread of light
    const upper = add(new THREE.CylinderGeometry(0.35, 0.35, 5.6, 16, 1, true), beam.material, 0, 9.2, -14.1)
    upper.renderOrder = 2
    const crewMat = holoMaterial([0.6, 0.45, 1.3], 0.5) // the same light as Defne's echoes
    const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 12, 8).translate(0, 0.78, 0), crewMat, 41)
    const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.16, 0.8, 4, 10).translate(0, 0.08, 0), crewMat, 41)
    const crew = Array.from({ length: 41 }, (_, i) => {
      const ring = i < 12 ? 0 : i < 26 ? 1 : 2
      const n = [12, 14, 15][ring]
      const k = i - [0, 12, 26][ring]
      return { r: 4.4 + ring * 1.5, y: 7.2 + ring * 1.5, a: (k / n) * Math.PI * 2 + ring, dir: ring % 2 ? -1 : 1, tilt: 0.25 + (i % 5) * 0.08 }
    })
    const threads = new THREE.BufferGeometry()
    threads.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(41 * 6), 3))
    const threadLines = new THREE.LineSegments(threads, new THREE.LineBasicMaterial({ color: new THREE.Color(0.5, 0.4, 1), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }))
    threadLines.frustumCulled = false
    group.add(heads, bodies, threadLines)
    const m4 = new THREE.Matrix4()
    const q4 = new THREE.Quaternion()
    const e4 = new THREE.Euler()
    const one = new THREE.Vector3(1, 1, 1)
    const at = new THREE.Vector3()
    tickers.push((t) => {
      crewMat.uniforms.uTime.value = t
      const pos = threads.attributes.position.array
      crew.forEach((c, i) => {
        const a = c.a + t * 0.04 * c.dir
        at.set(Math.sin(a) * c.r, c.y + Math.sin(t * 0.6 + i) * 0.15, -14.1 + Math.cos(a) * c.r)
        q4.setFromEuler(e4.set(-c.tilt, a + Math.PI, 0, "YXZ")) // facing the beam, leaning back into it
        m4.compose(at, q4, one)
        heads.setMatrixAt(i, m4)
        bodies.setMatrixAt(i, m4)
        pos.set([at.x, at.y + 0.4, at.z, 0, c.y + 0.6, -14.1], i * 6)
      })
      heads.instanceMatrix.needsUpdate = bodies.instanceMatrix.needsUpdate = true
      threads.attributes.position.needsUpdate = true
    })
    tickers.push((t) => {
      cage.rotation.y = t * 0.3
      cage.rotation.x = t * 0.17
      cage2.rotation.y = -t * 0.2
      seed.scale.setScalar(1 + Math.sin(t * 2.4) * 0.06)
      l.intensity = 55 + Math.sin(t * 2.4) * 10
    })
  }
}
