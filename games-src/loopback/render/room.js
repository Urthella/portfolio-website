// Turns a level into a lit, dressed scene. The station's shell keeps its textures; everything modelled on top of it
// (arch.js, props.js, kit.js) is one painted mesh; mechanisms get their own meshes and an update() that follows the
// simulation. Light comes from the bake (bake.js) and from the few lights all rooms share (lights.js).
import * as THREE from "three"
import { cameraPosition, cross, exp, float, materialColor, materialRoughness, mix, normalWorldGeometry, positionWorld, sin, smoothstep, texture, uniform, uv, vec2, vec3 } from "three/tsl"

import { lamp, models, MODELLED_MATS, walls, windowFrame } from "./arch.js"
import { bakeSteps, panoramaSteps } from "./bake.js"
import { boxesGeometry, mergeStatic, toBox } from "./boxes.js"
import { floorPicture } from "./floor.js"
import { holoMaterial, shaftMaterial } from "./holo.js"
import { dressKit, seeded } from "./kit.js"
import { bulkhead, doorFrame, lockAt, lockIn, lockLamps, lockZone, meshes } from "./lock.js"
import { kitMaterial, kitTime, Mesher } from "./mesher.js"
import { motes } from "./particles.js"
import { puddles } from "./post.js"
import { furniture } from "./props.js"
import { pack } from "./lights.js"
import { screenTexture, signTexture, surfaces } from "./textures.js"
import { THEMES } from "./themes.js"

const Q = { low: 0, medium: 1, high: 2, ultra: 3 }
const UP = new THREE.Vector3(0, 1, 0)

const glowMat = (color, intensity = 3) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 1 })
/** Floor tiles under the room's floor picture, with standing water: darker, mirror-smooth where the puddle mask says so. */
function wetFloor(tex, color, pic) {
  const m = new THREE.MeshStandardNodeMaterial({ map: tex.map, normalMap: tex.normalMap, roughnessMap: tex.roughnessMap, color, metalness: 0.1, normalScale: new THREE.Vector2(0.6, 0.6) })
  const wet = puddles(positionWorld.xz)
  const over = texture(pic.map, positionWorld.xz.sub(vec2(...pic.min)).div(vec2(...pic.size)))
  m.colorNode = mix(materialColor.rgb, over.rgb, over.a).mul(mix(1, 0.7, wet))
  m.roughnessNode = mix(materialRoughness, 0.05, wet)
  m.envMapIntensity = 0.8
  m.userData.pic = pic.map // disposed with the room
  return m
}

/** The lake through a window: depth by parallax, so what is far away stays put as you walk past; frost round the edge. */
function lakeMaterial(frost, uTime) {
  const m = new THREE.MeshBasicNodeMaterial()
  const v = positionWorld.sub(cameraPosition).normalize()
  const side = cross(vec3(0, 1, 0), normalWorldGeometry)
  const into = v.dot(normalWorldGeometry).negate().max(0.25)
  const at = (depth) => {
    const p = positionWorld.add(v.mul(float(depth).div(into)))
    return vec2(p.dot(side), p.y)
  }
  const far = at(9)
  const deep = mix(vec3(0.004, 0.03, 0.07), vec3(0.05, 0.3, 0.42), smoothstep(-5, 9, far.y))
  const shafts = sin(far.x.mul(0.9).add(far.y.mul(0.35)).add(uTime.mul(0.12))).mul(sin(far.x.mul(0.37).sub(uTime.mul(0.07)))).mul(0.5).add(0.5).mul(smoothstep(-3, 8, far.y))
  const ice = texture(frost, at(2.2).mul(0.22)).b
  const rim = vec2(uv().x.sub(0.5).abs(), uv().y.sub(0.5).abs())
  const edge = smoothstep(0.3, 0.52, rim.x.max(rim.y).add(texture(frost, uv().mul(0.9)).b.sub(0.75).mul(0.35)))
  m.colorNode = deep.add(vec3(0.1, 0.36, 0.42).mul(shafts.mul(0.55))).mul(ice.min(0.92).mul(0.6).add(0.5)).add(vec3(0.4, 0.55, 0.62).mul(edge.mul(0.55)))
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

// door state colours: green and red by default; blue and amber for players who cannot tell those apart
const PALETTES = {
  default: { ok: [0.5, 2.6, 1.2], bad: [1.6, 0.25, 0.2], open: 0x30ff7a, shut: 0xff3030 },
  safe: { ok: [0.4, 1.4, 2.8], bad: [2.2, 1.3, 0.1], open: 0x3aa8ff, shut: 0xffa31a },
}
let CUES = PALETTES.default
export const cues = () => CUES
export const setCues = (safe) => (CUES = safe ? PALETTES.safe : PALETTES.default)

const soften = (hex, k = 0.4) => {
  const c = new THREE.Color(hex).lerp(new THREE.Color(1, 1, 1), k)
  const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
  return [c.r / l, c.g / l, c.b / l]
}

/** Build it in one go. */
export function buildRoom(level, opts) {
  const steps = roomSteps(level, opts)
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}

/**
 * Build a room, pausing often, so the next one can come together behind a closed door. It touches nothing the room on
 * screen uses: enter() takes over the shared lights. shadows: 0 none, 1 only characters cast, 2 everything casts.
 */
export function* roomSteps(level, { quality, accent, shadows = 2, rig }) {
  const q = Q[quality] ?? 2
  const th = THEMES[level.theme]
  const S = surfaces(quality)
  radial ??= radialTexture()
  const group = new THREE.Group()
  const solids = level.solids.map(toBox)
  const B = level.bounds
  const tickers = []
  const rnd = seeded(level.id)
  const k = new Mesher(rnd)
  const [body, dress, soft, tank] = th.skin
  const dim = (hex, f) => new THREE.Color(hex).multiplyScalar(f).getHex()
  k.skin = {
    body, accent: dress, soft, tank, glow: th.glow, line: new THREE.Color(th.glow).lerp(new THREE.Color(th.wall), 0.45).getHex(),
    beam: level.theme === "spectro" ? 0xc77dff : 0x50ff70, deck: [th.metal, 0.5, 0.45], rib: [dim(th.metal, 0.8), 0.45, 0.5],
  }
  const at = { lock: lockAt(level), in: lockIn(level) }

  const std = (tex, color, extra = {}) =>
    new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normalMap, roughnessMap: tex.roughnessMap, color, envMapIntensity: 0.35, ...extra })
  const pic = floorPicture(level, th, rnd, q ? 1 : 0.6)
  yield
  const mats = {
    wall: std(S.panels, th.wall, { metalness: 0.1 }),
    floor: wetFloor(S.tiles, th.floor, pic),
    ceil: std(S.ceiling, th.ceil),
    metal: std(S.brushed, th.metal, { metalness: 0.6 }),
    grate: std(S.grating, th.metal, { metalness: 0.5 }),
    dark: std(S.brushed, 0x22272d, { metalness: 0.7 }),
    pit: std(S.panels, 0x2a3742, { metalness: 0.2 }),
  }

  // the shell, merged by material; the lock behind the way out models itself, and the south wall has a doorway you came in by
  const wayIn = level.id !== "p1"
  const byMat = {}
  for (const s of level.solids) {
    if (MODELLED_MATS.has(s[6]) || s[6] === "lock") continue
    const list = (byMat[s[6] ?? "wall"] ??= [])
    const [x0, y0, z0, x1, y1, z1] = s
    if (wayIn && s[6] === "wall" && z0 === B.z1 && x0 < -0.9 && x1 > 0.9)
      list.push(toBox([x0, y0, z0, -0.9, y1, z1]), toBox([0.9, y0, z0, x1, y1, z1]), toBox([-0.9, 2.6, z0, 0.9, y1, z1]))
    else list.push(toBox(s))
  }
  for (const [m, boxes] of Object.entries(byMat)) {
    const mesh = new THREE.Mesh(boxesGeometry(boxes), mats[m])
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
  /** A moving part modelled on its own: fn draws into a fresh Mesher; the meshes join parent. */
  const part = (parent, fn) => {
    const m = new Mesher(rnd)
    m.skin = k.skin
    fn(m)
    const made = meshes(m, S.grime.map)
    for (const x of made) x.castShadow = x.material === kitMaterial()
    parent.add(...made)
    return made[0]
  }

  // ---- lamps ----------------------------------------------------------------
  const lampColor = soften(th.lamp, 0.62)
  const bakeLamps = []
  const shaftMat = q >= 1 ? shaftMaterial(th.lamp, q >= 2 ? 0.03 : 0.022) : null
  if (shaftMat) tickers.push((t) => (shaftMat.uniforms.uTime.value = t))
  const dark = [0.04, 0.08, 0.3, 0.26, 0.16][level.chapter] // the further down, the more lamps have given up
  const nx = Math.max(2, Math.round((B.x1 - B.x0) / 4.2))
  const nz = Math.max(2, Math.round((B.z1 - B.z0) / 4.2))
  const hang = (x, y, z, H) => {
    if (solidAt(solids, [x, y - 0.3, z]) || solidAt(solids, [x - 0.7, y, z]) || solidAt(solids, [x + 0.7, y, z])) return
    const roll = rnd()
    const on = roll < dark * 0.5 ? 0 : roll < dark ? 0.3 : 1
    const flick = th.flicker && on === 0.3
    lamp(k, x, y, z, H, on, th.lamp, flick ? 2.7 : 0)
    if (!on) return
    bakeLamps.push({ at: [x, y - 0.12, z], color: lampColor, power: 4.6 * y * on, range: 6 + y, down: true })
    if (shaftMat && on === 1) {
      const hh = Math.min(y - 0.1, 3.8)
      add(new THREE.CylinderGeometry(0.4, 1.35, hh, 16, 1, true), shaftMat, x, y - 0.05 - hh / 2, z)
    }
  }
  const upper = level.solids.filter((s) => (s[6] === "grate" || s[6] === "metal") && s[1] > 2 && s[4] - s[1] < 0.6 && s[3] - s[0] > 3)
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = B.x0 + ((i + 0.5) * (B.x1 - B.x0)) / nx
      const z = B.z0 + ((j + 0.5) * (B.z1 - B.z0)) / nz
      const over = upper.find((s) => x > s[0] - 0.5 && x < s[3] + 0.5 && z > s[2] - 0.5 && z < s[5] + 0.5)
      if (over) {
        hang(x, over[1] - 0.12, z, over[1])
        hang(x, B.h - 0.55, z, B.h)
      } else hang(x, Math.min(B.h - 0.3, 5.4), z, B.h)
    }
  yield

  // ---- walls ----------------------------------------------------------------
  // the four outer walls, then both faces of every partition
  const sides = [
    { a: "x", fixed: B.z0, dir: 1, from: B.x0, to: B.x1 },
    { a: "x", fixed: B.z1, dir: -1, from: B.x0, to: B.x1 },
    { a: "z", fixed: B.x0, dir: 1, from: B.z0, to: B.z1 },
    { a: "z", fixed: B.x1, dir: -1, from: B.z0, to: B.z1 },
  ]
  const inner = new Map()
  for (const [x0, y0, z0, x1, y1, z1, mat] of level.solids) {
    if (mat !== "wall" || y1 < 2.4 || x0 < B.x0 - 0.1 || x1 > B.x1 + 0.1 || z0 < B.z0 - 0.1 || z1 > B.z1 + 0.1) continue
    const [a, lo, hi, n, f] = Math.abs(z1 - z0 - 0.4) < 0.05 ? ["x", x0, x1, z0, z1] : ["z", z0, z1, x0, x1]
    for (const [fixed, dir] of [[f, 1], [n, -1]]) {
      const id = `${a}${fixed.toFixed(2)}${dir}`
      const s = inner.get(id) ?? { a, fixed, dir, from: lo, to: hi, top: y1 }
      Object.assign(s, { from: Math.min(s.from, lo), to: Math.max(s.to, hi), top: Math.max(s.top, y1) })
      inner.set(id, s)
    }
  }
  const faces = [...sides, ...[...inner.values()].filter((s) => s.to - s.from > 0.8)]
  const wallBehind = (s, u, y) => {
    if (wayIn && s.fixed === B.z1 && Math.abs(u) < 1.12 && y < 2.86) return false // the door you came in by
    const p = s.a === "x" ? [u, y, s.fixed - s.dir * 0.1] : [s.fixed - s.dir * 0.1, y, u]
    return solidAt(solids, p)
  }

  // windows into the lake, between the ribs of the long walls; the observation deck has the big ones
  const big = level.theme === "observation" || level.theme === "gallery"
  const [ww, wh, wy] = big ? [2.3, 2, 2.35] : [1.9, 1.15, 1.95]
  const windows = []
  const lakeTime = uniform(0)
  const lake = lakeMaterial(S.frost.map, lakeTime)
  tickers.push((t) => (lakeTime.value = t))
  for (const s of sides.filter((s) => s.a === "z"))
    for (let u = s.from + 3; u < s.to - 1.6; u += big ? 3 : 6) {
      const spots = [-1, 0, 1].flatMap((e) => [-1, 1].map((f) => [u + (e * ww) / 2, wy + (f * wh) / 2]))
      if (!spots.every(([a, y]) => wallBehind(s, a, y) && !solidAt(solids, [s.fixed + s.dir * 0.3, y, a]))) continue
      windows.push({ s, u, y: wy, w: ww, h: wh })
      const yaw = s.dir > 0 ? Math.PI / 2 : -Math.PI / 2
      const pane = add(new THREE.PlaneGeometry(ww, wh), lake, s.fixed + s.dir * 0.035, wy, u)
      pane.rotation.y = yaw
      windowFrame(k, s.fixed, wy, u, yaw, ww, wh)
      k.light(s.fixed + s.dir * 0.35, wy, u, [0.45, 1.05, 1.5], big ? 3.4 : 1.8, 6)
    }
  walls(k, { B, sides: faces, wallBehind, blocked: (p) => solidAt(solids, p), windows, th })
  yield
  // pipes under the ceiling, clamped every few metres
  for (const s of sides.filter((s) => s.to - s.from > 6))
    for (const [r, dy, dw, paint] of [[0.085, 0.42, 0.34, "grey"], [0.055, 0.62, 0.5, dress]]) {
      const len = s.to - s.from
      const o = s.fixed + s.dir * dw
      const mid = s.a === "x" ? [s.from + len / 2, B.h - dy, o] : [o, B.h - dy, s.from + len / 2]
      if (solidAt(solids, mid)) continue
      if (s.a === "x") k.cyl(paint, s.from, B.h - dy, o, r, len, "x", 10)
      else k.cyl(paint, o, B.h - dy, s.from, r, len, "z", 10)
      for (let u = s.from + 1.5; u < s.to; u += 3) {
        if (s.a === "x") k.cyl("dark", u - 0.04, B.h - dy, o, r + 0.022, 0.08, "x", 10)
        else k.cyl("dark", o, B.h - dy, u - 0.04, r + 0.022, 0.08, "z", 10)
      }
    }

  // ---- furniture, machines, crates ---------------------------------------------
  models(k, level)
  yield
  furniture(k, level.props)
  yield
  dressKit(k, { level, th, B, q, group, tickers, sides: faces, wallBehind, solidAt, solids })
  yield

  // the sign above the way out
  const exitZone = level.exits?.[0]?.box ?? level.exit
  const fin = level.id === "fin"
  const ex = fin ? 0 : (exitZone[0] + exitZone[3]) / 2
  const ey = fin ? 3.6 : exitZone[1] + 3.12
  const ez = fin ? -10.64 : B.z0 + 0.17
  const tex = signTexture(th.sign[0], th.sign[1], { accent })
  k.box("dark", ex - 1.36, ey - 0.38, ez - 0.17, ex + 1.36, ey + 0.38, ez - 0.012, 0.03)
  add(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.6 }), ex, ey, ez)
  k.light(ex, ey, ez + 0.3, [1, 0.95, 0.9], 0.5, 3)
  if (!fin && !level.doors.some((d) => Math.abs(d.box[2] - (B.z0 - 0.35)) < 0.02)) k.at(ex, exitZone[1], B.z0, 0, () => doorFrame(k, 1.8, 2.6))

  // the door you came in by, sealed behind you; the lock's own door stands in for it while you walk in
  const back = new THREE.Group()
  if (wayIn) {
    k.at(0, 0, B.z1, Math.PI, () => doorFrame(k, 1.8, 2.6))
    k.box([0xff3030, 1, 0, 2], -0.6, 2.73, B.z1 - 0.135, 0.6, 2.77, B.z1 - 0.12, 0)
    back.position.set(0, 0, B.z1 + 0.25)
    part(back, (m) => bulkhead(m, 1.8, 2.6))
    group.add(back)
  }

  const pieces = setpieces(level, { add, k, group, tickers })

  // ---- mechanisms -------------------------------------------------------------
  const plateIndex = Object.fromEntries(level.plates.map((p, i) => [p.id, i]))
  const socketIndex = Object.fromEntries((level.sockets ?? []).map((s, i) => [s.id, i]))
  const glowCyan = new THREE.Color(0x7fe8ff)

  const plates = level.plates.map((p, i) => {
    const g = new THREE.Group()
    g.position.set(p.at[0], p.at[1], p.at[2])
    const need = p.need ?? 1
    const size = p.size ?? (need > 1 ? 1.8 : 1.2)
    k.at(...p.at, 0, () => {
      k.block("dark", 0, 0, 0, size, 0.04, size, 0.012)
      for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl("steel", a * (size / 2 - 0.075), 0.03, b * (size / 2 - 0.075), 0.022, 0.02, "y", 6)
    })
    const pad = new THREE.Group()
    pad.position.y = 0.05
    part(pad, (m) => {
      const w = size * 0.8
      m.block("grey", 0, -0.018, 0, w, 0.034, w, 0.014)
      for (const s of [-1, 1]) for (let n = 0; n < 4; n++) m.box("rubber", -w / 2 + 0.06, 0.014, s * (w / 2 - 0.05 - n * 0.045) - 0.014, w / 2 - 0.06, 0.019, s * (w / 2 - 0.05 - n * 0.045) + 0.014, 0)
    })
    g.add(pad)
    const ring = glowMat(th.glow, 0.6)
    for (const [w, d, x, z] of [[size, 0.04, 0, size / 2 - 0.02], [size, 0.04, 0, -size / 2 + 0.02], [0.04, size, size / 2 - 0.02, 0], [0.04, size, -size / 2 + 0.02, 0]])
      add(new THREE.BoxGeometry(w, 0.045, d), ring, x, 0.025, z, g)
    // a heavy plate shows its symbol once per body it needs, side by side, and lights one per body standing on it
    const syms = Array.from({ length: need }, (_, k) => {
      const mat = new THREE.MeshBasicMaterial({ map: symbol(SYMBOLS[i % 4]), transparent: true, color: new THREE.Color(0.4, 0.5, 0.55), depthWrite: false })
      const w = (size * 0.45) / Math.sqrt(need)
      const sym = add(new THREE.PlaneGeometry(w, w), mat, (k - (need - 1) / 2) * w * 1.15, 0.071, 0, pad)
      sym.rotation.x = -Math.PI / 2
      return { mat, lit: 0 }
    })
    group.add(g)
    return { pad, ring, syms, lit: 0 }
  })

  const doors = level.doors.map((d) => {
    const b = toBox(d.box)
    const w = b.max[0] - b.min[0]
    const dz = b.max[2] - b.min[2]
    const alongX = w > dz
    const H = b.max[1] - b.min[1]
    const slab = new THREE.Group()
    const len = alongX ? w : dz
    part(slab, (m) => m.at(0, -H / 2, 0, 0, () => {
      bulkhead(m, len, H, 0.16, dress, false)
      if (d.open?.length) for (const z of [0, Math.PI]) m.at(0, 1.5, 0, z, () => m.box("black", -len / 2 + 0.3, 0, 0.07, len / 2 - 0.3, 0.4, 0.105, 0.012))
    }))
    if (!alongX) slab.rotation.y = Math.PI / 2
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
        add(new THREE.PlaneGeometry(0.3, 0.3), mat, off, 1.7 - H / 2, side * 0.112, slab).rotation.y = side > 0 ? 0 : Math.PI
        pips.push({ mat, n })
      })
    }
    // a frame on both faces of the wall it stands in, and a bar on each header that says shut or open
    const bar = glowMat(0xff3030, 2.2)
    const outer = [B.z0 - 0.25, B.z1 + 0.25].some((z) => alongX && Math.abs(cz - z) < 0.02)
    const half = outer ? 0.25 : 0.2
    for (const side of [-1, 1]) {
      if (outer && side !== (cz < 0 ? 1 : -1)) continue // the other face is the lock's
      const yaw = alongX ? (side > 0 ? 0 : Math.PI) : (side * Math.PI) / 2
      k.at(alongX ? cx : cx + side * half, b.min[1], alongX ? cz + side * half : cz, yaw, () => doorFrame(k, len, H))
      const o = half + 0.128
      add(alongX ? new THREE.BoxGeometry(len * 0.7, 0.05, 0.02) : new THREE.BoxGeometry(0.02, 0.05, len * 0.7), bar, cx + (alongX ? 0 : side * o), b.max[1] + 0.15, cz + (alongX ? side * o : 0))
    }
    return { slab, base: b.min[1] + H / 2, H, pips, bar, was: 0, kick: 0 }
  })

  const lifts = level.lifts.map((l) => {
    const b = toBox(l.box)
    const w = b.max[0] - b.min[0]
    const d = b.max[2] - b.min[2]
    const h = b.max[1] - b.min[1]
    const g = new THREE.Group()
    part(g, (m) => {
      m.box("grey", -w / 2, -h / 2, -d / 2, w / 2, h / 2 - 0.02, d / 2, 0.02)
      for (let x = -w / 2 + 0.14; x < w / 2 - 0.1; x += 0.13) m.box("steel", x, h / 2 - 0.03, -d / 2 + 0.12, x + 0.085, h / 2, d / 2 - 0.12, 0.008)
      for (const s of [-1, 1]) for (let n = 0; n < Math.floor(w / 0.24); n++) m.box(n % 2 ? "black" : "yellow", -w / 2 + n * 0.24, -h / 2 + 0.05, s * (d / 2) - 0.004, -w / 2 + (n + 1) * 0.24, h / 2 - 0.06, s * (d / 2) + 0.004, 0)
      m.box("dark", -w * 0.42, -h / 2 - 0.3, -d * 0.42, w * 0.42, -h / 2, d * 0.42, 0.03)
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.cyl("steel", x * w * 0.36, -h / 2 - 0.36, z * d * 0.36, 0.06, 0.1, "y", 12)
    })
    const edge = glowMat(0xffb21f, 0.8)
    for (const [ew, ed, x, z] of [[w, 0.08, 0, d / 2 - 0.04], [w, 0.08, 0, -d / 2 + 0.04], [0.08, d, w / 2 - 0.04, 0], [0.08, d, -w / 2 + 0.04, 0]])
      add(new THREE.BoxGeometry(ew, 0.03, ed), edge, x, h / 2 + 0.005, z, g)
    const base = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2]
    g.position.set(...base)
    group.add(g)
    if (Math.max(w, d) <= 3 && l.to[1] > 0) {
      for (const sx of [-1, 1]) {
        const railH = l.to[1] + 1.2
        const [x, y0, z] = [base[0] + sx * (w / 2 + 0.08), b.max[1] - 0.6, base[2] - d / 2 - 0.08]
        k.block("dark", x, y0, z, 0.12, railH, 0.12, 0.012)
        k.box("steel", x - sx * 0.09, y0, z - 0.02, x - sx * 0.05, y0 + railH, z + 0.02, 0.005)
        for (let y = y0 + 0.3; y < y0 + railH; y += 0.6) k.block("yellow", x, y, z, 0.13, 0.05, 0.13, 0.005)
      }
    }
    return { g, base, to: l.to, edge, last: 0 }
  })

  // energy cells: an amber core in a caged canister; sockets are floor cups that light up when filled
  const CELL = 0xffa53a
  const cells = (level.cells ?? []).map(() => {
    const g = new THREE.Group()
    part(g, (m) => {
      for (const y of [0, 0.36]) {
        m.cyl("steel", 0, y, 0, 0.13, 0.06, "y", 18)
        m.ring("orange", 0, y + 0.03, 0, 0.128, 0.012, 18)
      }
      for (let n = 0; n < 4; n++) m.at(0, 0, 0, (n * Math.PI) / 2 + Math.PI / 4, () => m.box("steel", -0.014, 0.05, 0.1, 0.014, 0.37, 0.124, 0.004))
      m.tube("rubber", [[-0.07, 0.41, 0], [-0.06, 0.48, 0], [0.06, 0.48, 0], [0.07, 0.41, 0]], 0.012, { div: 12 })
    })
    const core = glowMat(CELL, 2.5)
    add(new THREE.CylinderGeometry(0.085, 0.085, 0.3, 16), core, 0, 0.21, 0, g)
    group.add(g)
    return { g, core, shown: null }
  })
  const sockets = (level.sockets ?? []).map((sk) => {
    const g = new THREE.Group()
    g.position.set(...sk.at)
    k.at(...sk.at, 0, () => {
      k.block("dark", 0, 0, 0, 0.8, 0.04, 0.8, 0.012)
      k.cyl("steel", 0, 0.03, 0, 0.25, 0.07, "y", 24, 0.21)
      for (let n = 0; n < 4; n++) k.at(0, 0, 0, (n * Math.PI) / 2, () => k.box("orange", -0.04, 0.03, 0.22, 0.04, 0.09, 0.32, 0.01))
    })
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

  // the crew's lights: a pale gold mote at chest height, breathing; gathered, it flares and rises away.
  // Their own group keeps them out of the static merge.
  const moteGroup = new THREE.Group()
  group.add(moteGroup)
  const moteGeo = new THREE.OctahedronGeometry(0.075, 0)
  const crewLights = (level.lights ?? []).map((l, i) => {
    const g = new THREE.Group()
    g.position.set(l.at[0], l.at[1] + 1.05, l.at[2])
    const coreMat = basic(2.8, 2.2, 1.3, { transparent: true })
    const core = add(moteGeo, coreMat, 0, 0, 0, g)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial, color: new THREE.Color(1.5, 1.05, 0.55), blending: THREE.AdditiveBlending, depthWrite: false }))
    g.add(halo)
    moteGroup.add(g)
    return { g, core, coreMat, halo, y: g.position.y, phase: i * 1.7, state: null, t: 0 }
  })
  // housings and one light per curtain
  const groups = [...new Set(level.lasers.map((l) => l.group ?? l.id))]
  const curtains = groups.map((gid) => {
    const beams = level.lasers.filter((l) => (l.group ?? l.id) === gid)
    const a = beams[0].from
    const b = beams[0].to
    for (const p of [a, b]) {
      const dir = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) ? "x" : "z"
      const yaw = dir === "x" ? (p === (a[0] < b[0] ? a : b) ? Math.PI / 2 : -Math.PI / 2) : p === (a[2] < b[2] ? a : b) ? 0 : Math.PI
      k.at(p[0], 0, p[2], yaw, () => {
        k.box("dark", -0.13, 0, -0.09, 0.13, 1.8, 0.05, 0.02)
        k.box("yellow", -0.135, 0.02, -0.085, 0.135, 0.14, 0.055, 0.008)
        for (const y of [0.3, 0.7, 1.1, 1.5]) {
          k.cyl("steel", 0, y, 0.04, 0.05, 0.05, "z", 14)
          k.cyl([0xff2a1a, 1, 0, 5], 0, y, 0.088, 0.028, 0.006, "z", 12)
        }
        for (const x of [-0.105, 0.09]) k.box([0xff2a1a, 1, 0, 2.6], x, 0.2, 0.05, x + 0.015, 1.68, 0.056, 0)
      })
    }
    const at = [(a[0] + b[0]) / 2, 1, (a[2] + b[2]) / 2]
    return { at, idx: level.lasers.map((l, i) => ((l.group ?? l.id) === gid ? i : -1)).filter((i) => i >= 0) }
  })

  const drones = level.drones.map((d) => {
    const g = new THREE.Group()
    part(g, (m) => {
      m.geo("dark", new THREE.SphereGeometry(0.22, 22, 14))
      m.geo("white", new THREE.SphereGeometry(0.235, 22, 8, 0, Math.PI * 2, 0, 1.15))
      m.ring("orange", 0, 0.095, 0, 0.215, 0.012, 24)
      m.cyl("dark", 0, 0, 0.14, 0.11, 0.09, "z", 20)
      m.ring("steel", 0, 0, 0, 0.35, 0.028, 28)
      for (let n = 0; n < 4; n++) m.at(0, 0, 0, (n * Math.PI) / 2 + Math.PI / 4, () => m.box("dark", -0.025, -0.018, 0.2, 0.025, 0.018, 0.34, 0.006))
      for (const x of [-1, 1]) m.tube("steel", [[x * 0.12, -0.18, 0], [x * 0.14, -0.3, 0.04], [x * 0.08, -0.36, 0.1]], 0.012, { div: 8 })
      m.cyl("steel", 0.06, 0.2, -0.08, 0.006, 0.2, "y", 6)
    })
    const rotor = new THREE.Group()
    part(rotor, (m) => {
      for (const x of [-1, 1]) m.box("black", x * 0.36 - 0.035, 0.02, -0.18, x * 0.36 + 0.035, 0.032, 0.18, 0.004)
    })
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
    const beam = add(new THREE.CylinderGeometry(0.012, 0.012, 1, 6, 1, true), basic(0.6, 2.4, 3), 0, 0, 0)
    beam.visible = false
    group.add(g)
    return { g, eyeMat, coneMat, coneLen, beam, rotor, last: null }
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
    k.at(...level.port, 0, () => {
      k.lathe("dark", 0, -0.02, 0, [[0, 0], [1.1, 0], [1.06, 0.028], [0, 0.028]], 48)
      for (let n = 0; n < 8; n++) k.at(0, 0, 0, (n / 8) * Math.PI * 2, () => {
        k.box("steel", -0.09, 0, 0.98, 0.09, 0.03, 1.2, 0.01)
        k.box([0x5ce1ff, 1, 0, 2], -0.05, 0.03, 1.06, 0.05, 0.033, 1.09, 0)
      })
      // the emitter overhead: a ring on three arms, cables down the back of each
      const top = B.h - 0.3
      k.ring("dark", 0, top, 0, 0.98, 0.09, 40)
      for (let n = 0; n < 3; n++) k.at(0, top, 0, (n / 3) * Math.PI * 2, () => {
        k.box("grey", -0.05, 0, 0.94, 0.05, 0.3, 1.06, 0.01)
        k.box("steel", -0.03, -0.02, 0.1, 0.03, 0.04, 0.95, 0.008)
      })
      k.cyl("dark", 0, top - 0.1, 0, 0.16, 0.4, "y", 20)
      k.cyl([0x5ce1ff, 1, 0, 3], 0, top - 0.115, 0, 0.11, 0.016, "y", 20)
    })
    const colGeo = new THREE.CylinderGeometry(0.86, 0.86, 3.2, 40, 1, true)
    colGeo.rotateX(Math.PI)
    const colMat = shaftMaterial(0x5ce1ff, 0.18)
    const col = add(colGeo, colMat, 0, 1.6, 0, g)
    group.add(g)
    port = { glyph, glyphMat, colMat }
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
    k.light(t.at[0], c.max[1] + 0.35, t.at[2], [0.45, 0.95, 1.15], 1.1, 3)
    return { mat, log: t.log }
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
      for (const [k, S] of P.syms.entries()) {
        S.lit += ((v.plateLoad[i] > k ? 1 : 0) - S.lit) * Math.min(1, dt * 12)
        S.mat.color.setRGB(0.4 + S.lit * 2.2, 0.5 + S.lit * 2.4, 0.55 + S.lit * 2.6)
      }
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
        // a missing condition also pulses, so the state never rests on colour alone
        pip.mat.color.setRGB(...(ok ? CUES.ok : CUES.bad)).multiplyScalar(ok ? 1 : 0.75 + 0.25 * Math.sin(t * 5))
      }
      D.bar.emissive.setHex(v.doors[i] > 0.01 ? CUES.open : CUES.shut)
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
    crewLights.forEach((M, i) => {
      const got = v.lights[i]
      if (M.state === null) M.state = got ? "gone" : "here" // gathered on an earlier visit: never shown
      if (M.state === "here" && got) [M.state, M.t] = ["rising", 0]
      M.g.visible = M.state !== "gone"
      if (!M.g.visible) return
      const bob = Math.sin(t * 1.6 + M.phase) * 0.06
      const k = M.state === "rising" ? Math.min(1, (M.t += dt) / 0.9) : 0
      M.g.position.y = M.y + bob + k * k * 1.6
      M.core.rotation.y = t * 0.9 + M.phase
      M.halo.scale.setScalar(0.75 + Math.sin(t * 2.3 + M.phase) * 0.08 + k * 1.4)
      M.halo.material.opacity = M.coreMat.opacity = 1 - k
      if (k === 1) M.state = "gone"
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
    curtains.forEach((c, i) => (rig.fx[i].intensity = c.idx.some((j) => v.lasers[j].on) ? 5 + Math.sin(t * 40) * 0.6 : 0))
    pieces?.(t, rig.fx[0])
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
      if (i === 0) {
        // one drone to a room, so one lamp for it
        rig.drone.color.setRGB(c[0] / 3, c[1] / 3, c[2] / 3)
        rig.drone.position.copy(D.g.position)
        rig.drone.target.position.set(0, -0.22, 1).applyEuler(D.g.rotation).add(D.g.position)
      }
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
      rig.port.color.setRGB(c[0] / 2.4, c[1] / 2.4, c[2] / 2.4)
      port.colMat.uniforms.uTime.value = t
    }
    for (const T of terminals) T.mat.emissiveIntensity = v.read?.has(T.log) ? 0.7 : 1.4 + Math.sin(t * 3) * 0.2
    dust?.tick(t)
  }

  for (const m of meshes(k, S.grime.map)) {
    m.castShadow = m.material === kitMaterial()
    group.add(m)
  }
  yield
  // casters cost a second draw each in the shadow pass; with character shadows only, the room just receives
  if (shadows < 2) group.traverse((o) => (o.castShadow = false))
  mergeStatic(group, new Set(lasers.flatMap((l) => [l.core, l.glow])))
  yield

  // ---- light -------------------------------------------------------------------------
  const sky = new THREE.Color(th.ambient[0])
  const zones = [{ min: [B.x0, 0, B.z0], max: [B.x1, B.h, B.z1] }, { ...lockZone(at.lock), ambient: DIM }]
  if (wayIn) zones.push({ ...lockZone(at.in), ambient: DIM })
  if (level.id === "c3b") zones.push({ min: [-8, -10, -12.6], max: [8, 0, -7.4] })
  const grid = yield* bakeSteps({
    zones,
    solids: [...solids, ...level.doors.map((d) => toBox(d.box))],
    lamps: [...bakeLamps, ...k.lights, ...lockLamps(at.lock), ...(wayIn ? lockLamps(at.in) : [])],
    ambient: [sky.r, sky.g, sky.b].map((c) => c * 1.4),
  })
  const packed = pack(grid)
  yield
  // reflections: the room as seen from its middle, at eye height
  const tint = Object.fromEntries(["wall", "floor", "ceil", "metal"].map((m) => [m, new THREE.Color(th[m]).toArray()]))
  const pano = yield* panoramaSteps(grid, {
    eye: [(B.x0 + B.x1) / 2, 1.6, (B.z0 + B.z1) / 2],
    solids: [...level.solids, ...level.doors.map((d) => [...d.box, "metal"])],
    lamps: [...bakeLamps, ...k.lights],
    paint: (m, up) => tint[m] ?? (up ? tint.floor : tint.metal),
  })

  /** The room goes on screen: the shared lights are its own from here on. */
  function enter() {
    rig.clear()
    rig.volume.fill(packed)
    const [cx, cz] = [(B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2]
    const { key } = rig
    key.color.set(th.key)
    key.intensity = th.keyPower / 48
    key.distance = B.h * 4
    key.angle = Math.min(1.25, Math.atan(Math.max(B.x1 - B.x0, B.z1 - B.z0) / 2 / B.h) + 0.2)
    key.position.set(cx, B.h - 0.3, cz + 2)
    key.target.position.set(cx, 0, cz - 1)
    curtains.forEach((c, i) => {
      rig.fx[i].color.set(0xff3a20)
      rig.fx[i].distance = 6
      rig.fx[i].position.set(...c.at)
    })
    if (level.port) {
      rig.port.position.set(level.port[0], level.port[1] + 0.7, level.port[2])
      rig.port.intensity = 3
      rig.port.distance = 5
    }
    if (drones.length) {
      rig.drone.intensity = 40
      rig.drone.distance = drones[0].coneLen + 2
      rig.drone.angle = (((level.drones[0].fov ?? 70) / 2) * Math.PI) / 180
    }
  }
  return { group, back, update, enter, theme: th, solids, at, pano }
}

const DIM = [0.05, 0.055, 0.06] // the lock's own ambient: the same in every room

const dist2 = (b, p) => {
  const x = (b.min[0] + b.max[0]) / 2 - p[0]
  const z = (b.min[2] + b.max[2]) / 2 - p[2]
  return x * x + z * z
}

/** One-off scenery per room: the canopy Defne wakes under, the well's water, the core. May return (t, light) => void, run every frame. */
function setpieces(level, { add, k, group, tickers }) {
  if (level.id === "p1") {
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide })
    // the canopy stands open, tilted back over the pod
    const hinge = new THREE.Group()
    hinge.position.set(0, 1.3, 2)
    hinge.rotation.x = -1.1
    group.add(hinge)
    const lid = add(new THREE.CylinderGeometry(0.8, 0.8, 1.0, 24, 1, true, -Math.PI / 2, Math.PI), glass, 0, 0, -0.5, hinge)
    lid.rotation.z = Math.PI / 2
    lid.rotation.order = "ZXY"
    k.light(0, 1.9, 1.5, [0.5, 0.85, 1.05], 1.6, 3.5)
  }
  if (level.id === "c3b") {
    // the lake breathing at the bottom of the well
    const water = new THREE.MeshStandardMaterial({ color: 0x0a2638, emissive: 0x1b6f9a, emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.3 })
    const w = add(new THREE.PlaneGeometry(17, 6), water, 0, -9.9, -10)
    w.rotation.x = -Math.PI / 2
    k.light(0, -8, -10, [0.4, 0.95, 1.4], 14, 12)
    return (t, light) => {
      water.emissiveIntensity = 0.5 + Math.sin(t * 0.8) * 0.15
      light.color.set(0x4fb0ff)
      light.distance = 14
      light.position.set(0, -6, -10)
      light.intensity = 22 + Math.sin(t * 1.3) * 5
    }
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
    k.lathe("dark", 0, 0, -14.1, [[0, 0], [1.9, 0], [1.8, 0.2], [1.62, 0.24], [1.6, 0.5], [0, 0.5]], 40)
    k.ring("steel", 0, 0.5, -14.1, 1.45, 0.05, 40)
    k.light(0, 2.8, -14.1, [0.95, 0.75, 1.6], 16, 14)
    k.light(0, 8.4, -14.1, [0.95, 0.75, 1.6], 14, 14)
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
    return (t, light) => {
      cage.rotation.y = t * 0.3
      cage.rotation.x = t * 0.17
      cage2.rotation.y = -t * 0.2
      seed.scale.setScalar(1 + Math.sin(t * 2.4) * 0.06)
      light.color.set(0xb49bff)
      light.distance = 16
      light.position.set(0, 2.8, -14.1)
      light.intensity = 40 + Math.sin(t * 2.4) * 10
    }
  }
}
