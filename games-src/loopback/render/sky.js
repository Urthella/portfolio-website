// Above the station: a frozen lake under an aurora. The title screen and the release ending live here.
import * as THREE from "three"
import { blendOverlay, color, dot, exp, abs, float, floor, Fn, fract, max, mix, normalize, positionLocal, pow, reflector, sin, smoothstep, step, uniform, uv, vec2, vec3 } from "three/tsl"

import { motes } from "./particles.js"
import { surfaces } from "./textures.js"

const hash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)))
const noise = Fn(([p]) => {
  const i = floor(p)
  const f = fract(p)
  const u = f.mul(f).mul(f.mul(-2).add(3))
  return mix(mix(hash(i), hash(i.add(vec2(1, 0))), u.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), u.x), u.y)
})
const fbm = Fn(([p0]) => {
  let p = p0
  let s = float(0)
  for (let i = 0, a = 0.5; i < 5; i++, a *= 0.5) {
    s = s.add(noise(p).mul(a))
    p = p.mul(2.03)
  }
  return s
})

/** Night sky with stars and three aurora curtains hanging over the north. */
function skyMaterial(T, boost) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false })
  m.colorNode = Fn(() => {
    const d = normalize(positionLocal)
    const up = d.y.clamp(0, 1)
    const col = mix(vec3(0.012, 0.02, 0.04), vec3(0, 0.004, 0.012), pow(up, 0.5)).add(vec3(0.02, 0.04, 0.07).mul(pow(float(1).sub(up), 6))).toVar()
    const sp = floor(d.xz.div(d.y.add(0.25)).mul(140))
    const st = step(0.9965, hash(sp)).mul(smoothstep(0, 0.15, d.y))
    col.addAssign(vec3(0.8, 0.9, 1).mul(st).mul(sin(T.mul(2).add(hash(sp).mul(40))).mul(0.5).add(0.5)))
    const p = d.xz.div(max(d.y, 0.06))
    const ac = vec3(0).toVar()
    for (let i = 0; i < 3; i++) {
      const band = p.x.mul(0.25 + i * 0.06).add(fbm(vec2(p.x.mul(0.3).add(T.mul(0.03)).add(i * 3), i)).mul(2.2))
      const y = p.y.add(2.2 + i * 0.9).add(sin(band.mul(2).add(T.mul(0.12))).mul(0.6))
      const curtain = exp(abs(y).mul(-(1.6 + i * 0.5))).mul(smoothstep(0.02, 0.25, d.y))
      const rays = fbm(vec2(band.mul(6), T.mul(0.25).add(i))).mul(0.45).add(0.55)
      ac.addAssign(mix(vec3(0.1, 1, 0.55), vec3(0.45, 0.25, 1), smoothstep(0, 1.6, y.add(1)).mul(0.8).add(i * 0.15)).mul(curtain.mul(rays)))
    }
    return col.add(ac.mul(boost.mul(0.9).add(0.55)))
  })()
  return m
}

/** A curtain of aurora: a bent ribbon, green at its sharp lower hem, violet as it fades upward, with rays. */
function ribbonMaterial(T, boost, seed) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, fog: false }) // additive: order does not matter, so one pass, not three's back-then-front two
  m.colorNode = Fn(() => {
    const u = uv()
    const rays = noise(vec2(u.x.mul(110).add(seed * 13), T.mul(0.2))).mul(0.7).add(0.3)
    const fold = fbm(vec2(u.x.mul(5).add(seed).add(T.mul(0.035)), T.mul(0.02).add(seed)))
    const lift = noise(vec2(u.x.mul(4).add(seed), seed)).mul(0.3) // a ragged hem, not a ruler line
    const hem = smoothstep(lift, lift.add(0.06), u.y).mul(pow(float(1).sub(u.y), 1.8))
    const ends = smoothstep(0, 0.15, u.x).mul(smoothstep(1, 0.85, u.x))
    const col = mix(vec3(0.08, 1, 0.5), vec3(0.6, 0.18, 0.85), smoothstep(0.3, 0.95, u.y))
    return col.mul(hem).mul(rays).mul(fold.mul(fold).mul(1.7)).mul(ends).mul(boost.mul(0.7).add(0.5))
  })()
  return m
}

export function makeSky(renderer, quality) {
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x02060c, 0.006)
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 900)
  const S = surfaces(quality)

  const T = uniform(0)
  const boost = uniform(0)
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMaterial(T, boost)))

  // aurora curtains with depth: three ribbons, two layers each, so they slide past each other as the camera moves
  const ribbons = []
  for (const [i, [z, y, w, h, x]] of [[-170, 24, 320, 70, -30], [-220, 34, 400, 95, 40], [-275, 46, 480, 120, -10]].entries()) {
    for (const layer of quality === "low" ? [0] : [0, 1]) {
      const geo = new THREE.PlaneGeometry(w, h, 96, 1)
      const p = geo.attributes.position
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k) / w
        p.setZ(k, Math.sin(u * 7 + i * 2) * 18 + u * u * 120)
      }
      geo.translate(0, h / 2, 0)
      const mesh = new THREE.Mesh(geo, ribbonMaterial(T, boost, i * 3.1 + layer * 0.7))
      mesh.position.set(x + layer * 9, y + layer * 4, z - layer * 8)
      mesh.renderOrder = -1
      scene.add(mesh)
      ribbons.push({ mesh, x: mesh.position.x, phase: i + layer })
    }
  }

  // the lake: a mirror under a skin of frost
  const size = 1200
  const reflection = reflector({ resolutionScale: quality === "low" ? 0.25 : 0.5 })
  reflection.target.rotateX(-Math.PI / 2)
  scene.add(reflection.target)
  const mirrorMat = new THREE.MeshBasicNodeMaterial()
  mirrorMat.colorNode = blendOverlay(reflection.rgb, color(0x5b6a78))
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mirrorMat)
  mirror.rotation.x = -Math.PI / 2
  scene.add(mirror)
  const frostTex = S.frost.map.clone()
  frostTex.needsUpdate = true
  frostTex.repeat.set(140, 140)
  const frost = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ map: frostTex, transparent: true, opacity: 0.72, roughness: 0.55, metalness: 0, color: 0x9fb4c8, depthWrite: false }),
  )
  frost.rotation.x = -Math.PI / 2
  frost.position.y = 0.02
  scene.add(frost)

  // mountains on the horizon: three jagged rings, the far ones paler in the haze
  const ridgeGeo = (r, base, amp, seed) => {
    const n = 220
    const pos = []
    const h = (i) => {
      let v = 0
      for (let o = 1; o <= 5; o++) v += Math.abs(Math.sin(i * 0.031 * o * o + seed * o)) / o
      return base + amp * v * (0.6 + 0.4 * Math.sin(i * 0.011 + seed))
    }
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2
      const a1 = ((i + 1) / n) * Math.PI * 2
      const p = (a, y) => [Math.sin(a) * r, y, Math.cos(a) * r]
      const b0 = p(a0, -2)
      const b1 = p(a1, -2)
      const t0 = p(a0, h(i))
      const t1 = p(a1, h(i + 1))
      pos.push(...b0, ...t0, ...b1, ...b1, ...t0, ...t1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
    g.computeVertexNormals()
    return g
  }
  for (const [r, base, amp, seed, col] of [[420, 6, 46, 1.3, 0x1a2633], [330, 3, 30, 4.1, 0x101a24], [250, 1, 16, 7.7, 0x0a1119]]) {
    const m = new THREE.Mesh(ridgeGeo(r, base, amp, seed), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: false }))
    scene.add(m)
  }

  // the station's surface: a hatch, a mast, a little light
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a4450, roughness: 0.5, metalness: 0.7 })
  const station = new THREE.Group()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), metal)
  station.add(dome)
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 12, 8), metal)
  mast.position.set(3, 6, -1)
  station.add(mast)
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.4, 0.3) }))
  beacon.position.set(3, 12.1, -1)
  station.add(beacon)
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.8) })
  for (let i = 0; i < 5; i++) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.22), winMat)
    const a = -0.6 + i * 0.3
    w.position.set(Math.sin(a) * 2.05, 0.9, Math.cos(a) * 2.05)
    w.lookAt(Math.sin(a) * 5, 0.9, Math.cos(a) * 5)
    station.add(w)
  }
  station.position.set(9, 0, -30)
  scene.add(station)
  const hatchLight = new THREE.PointLight(0xffb070, 30, 30, 2)
  hatchLight.position.set(9, 2, -27)
  scene.add(hatchLight)
  scene.add(new THREE.HemisphereLight(0x4a6a9a, 0x05080c, 0.5))
  const moon = new THREE.DirectionalLight(0x9fc4ff, 0.6)
  moon.position.set(-40, 60, -80)
  scene.add(moon)

  // the crew, glowing under the ice: 41 lights around the station
  const glowTex = (() => {
    const c = document.createElement("canvas")
    c.width = c.height = 64
    const g = c.getContext("2d")
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    grd.addColorStop(0, "rgba(255,255,255,1)")
    grd.addColorStop(0.3, "rgba(255,255,255,0.3)")
    grd.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = grd
    g.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  })()
  const lights = []
  for (let i = 0; i < 41; i++) {
    const a = i * 2.39996
    const r = 4 + Math.sqrt(i) * 3.2
    const mat = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(0.6, 1.4, 1.8), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 })
    const s = new THREE.Sprite(mat)
    const base = new THREE.Vector3(9 + Math.sin(a) * r, 0.05, -30 + Math.cos(a) * r)
    s.position.copy(base)
    s.scale.setScalar(1.6)
    scene.add(s)
    lights.push({ s, base, phase: Math.random() * 6, speed: 0.6 + Math.random() * 0.6 })
  }

  // snow
  const snow = motes(quality === "low" ? 600 : 1800, { min: [-31, 0, -70], max: [49, 30, 10] }, { size: 0.12, color: 0xdfe8ff, opacity: 0.7, fall: 0.85, sway: 0.6, additive: false })
  scene.add(snow)

  let releaseT = -1
  function update(t, dt) {
    T.value = t
    for (const r of ribbons) r.mesh.position.x = r.x + Math.sin(t * 0.025 + r.phase) * 10
    beacon.visible = Math.sin(t * 2.2) > 0.6
    snow.tick(t)
    for (const L of lights) {
      if (releaseT < 0) {
        L.s.material.opacity = 0.35 + 0.25 * Math.sin(t * L.speed + L.phase)
        continue
      }
      const k = Math.max(0, t - releaseT - L.phase * 0.6)
      L.s.position.set(L.base.x + Math.sin(k * 0.7 + L.phase) * k * 0.4, L.base.y + k * k * 0.9 * L.speed, L.base.z)
      L.s.material.opacity = Math.min(1, 0.4 + k * 0.4) * Math.max(0, 1 - L.s.position.y / 140)
      L.s.scale.setScalar(1.3 + k * 0.04)
    }
    if (releaseT >= 0) boost.value = Math.min(1.4, (t - releaseT) * 0.12)
  }

  /** Camera paths. mode: "title" | "release" */
  function shot(mode, t) {
    if (mode === "title") {
      // a slow glide over the ice that keeps well clear of the station, panning along the aurora
      const k = t * 0.03
      camera.position.set(Math.sin(k) * 18, 2.6 + Math.sin(k * 2) * 0.6, -4 + Math.cos(k) * 9)
      camera.lookAt(Math.sin(k * 0.7) * 12, 11, -70)
    } else if (mode === "intro") {
      // t from the start of the shot: in from the far shore, down to the hatch, looking into the ice at the crew's lights
      const u = THREE.MathUtils.smootherstep(t, 0, 12.5)
      camera.position.set(-12 + 17.5 * u, 9 - 7.4 * u, 10 - 30.5 * u)
      camera.lookAt(9 + 0.5 * u, 3 - 4.5 * u, -30 - u)
    } else {
      const k = Math.max(0, t - releaseT)
      camera.position.set(-8, 2.5 + k * 0.25, 2 - k * 0.2)
      camera.lookAt(0, 6 + k * 1.6, -40)
    }
  }

  return {
    scene,
    camera,
    update,
    shot,
    release(t) {
      releaseT = t
    },
    reset() {
      releaseT = -1
      boost.value = 0
      for (const L of lights) {
        L.s.position.copy(L.base)
        L.s.scale.setScalar(1.6)
      }
    },
  }
}
