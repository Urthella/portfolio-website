// Above the station: a frozen lake under an aurora. The title screen and the release ending live here.
import * as THREE from "three"
import { Reflector } from "three/addons/objects/Reflector.js"

import { surfaces } from "./textures.js"

const skyVert = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w;
  }
`
const skyFrag = /* glsl */ `
  uniform float uTime;
  uniform float uBoost;
  varying vec3 vDir;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
  void main() {
    vec3 d = normalize(vDir);
    float up = clamp(d.y, 0.0, 1.0);
    vec3 col = mix(vec3(0.012, 0.02, 0.04), vec3(0.0, 0.004, 0.012), pow(up, 0.5));
    col += vec3(0.02, 0.04, 0.07) * pow(1.0 - up, 6.0);
    // stars
    vec2 sp = d.xz / (d.y + 0.25) * 140.0;
    float st = step(0.9965, h(floor(sp))) * smoothstep(0.0, 0.15, d.y);
    col += st * vec3(0.8, 0.9, 1.0) * (0.5 + 0.5 * sin(uTime * 2.0 + h(floor(sp)) * 40.0));
    // aurora: curtains hanging over the north
    vec2 p = d.xz / max(d.y, 0.06);
    float a = 0.0;
    vec3 ac = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float band = p.x * (0.25 + fi * 0.06) + fbm(vec2(p.x * 0.3 + uTime * 0.03 + fi * 3.0, fi)) * 2.2;
      float y = p.y + 2.2 + fi * 0.9 + sin(band * 2.0 + uTime * 0.12) * 0.6;
      float curtain = exp(-abs(y) * (1.6 + fi * 0.5)) * smoothstep(0.02, 0.25, d.y);
      float rays = 0.55 + 0.45 * fbm(vec2(band * 6.0, uTime * 0.25 + fi));
      float k = curtain * rays;
      ac += k * mix(vec3(0.1, 1.0, 0.55), vec3(0.45, 0.25, 1.0), smoothstep(0.0, 1.6, y + 1.0) * 0.8 + fi * 0.15);
      a += k;
    }
    col += ac * (0.55 + uBoost * 0.9);
    gl_FragColor = vec4(col, 1.0);
  }
`

export function makeSky(renderer, quality) {
  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x02060c, 0.006)
  const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 900)
  const S = surfaces(quality)

  const skyMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uBoost: { value: 0 } },
    vertexShader: skyVert,
    fragmentShader: skyFrag,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  })
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMat))

  // the lake: a mirror under a skin of frost
  const size = 1200
  const mirror = new Reflector(new THREE.PlaneGeometry(size, size), {
    textureWidth: Math.min(1024, innerWidth),
    textureHeight: Math.min(1024, innerHeight),
    color: 0x5b6a78,
  })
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
  const n = quality === "low" ? 600 : 1800
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    pos[i * 3] = 9 + (Math.random() - 0.5) * 80
    pos[i * 3 + 1] = Math.random() * 30
    pos[i * 3 + 2] = -30 + (Math.random() - 0.5) * 80
  }
  const snowGeo = new THREE.BufferGeometry()
  snowGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3))
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.12, map: glowTex, transparent: true, opacity: 0.7, depthWrite: false, color: 0xdfe8ff }))
  scene.add(snow)

  let releaseT = -1
  function update(t, dt) {
    skyMat.uniforms.uTime.value = t
    beacon.visible = Math.sin(t * 2.2) > 0.6
    const a = snow.geometry.attributes.position
    for (let i = 0; i < a.count; i++) {
      let y = a.getY(i) - dt * (0.6 + (i % 5) * 0.12)
      if (y < 0) y = 30
      a.setY(i, y)
      a.setX(i, a.getX(i) + Math.sin(t * 0.5 + i) * dt * 0.3)
    }
    a.needsUpdate = true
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
    if (releaseT >= 0) skyMat.uniforms.uBoost.value = Math.min(1.4, (t - releaseT) * 0.12)
  }

  /** Camera paths. mode: "title" | "release" */
  function shot(mode, t) {
    if (mode === "title") {
      const k = t * 0.02
      camera.position.set(Math.sin(k) * 14, 3.2 + Math.sin(t * 0.1) * 0.3, -6 + Math.cos(k) * 6)
      camera.lookAt(0, 9, -60)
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
      skyMat.uniforms.uBoost.value = 0
      for (const L of lights) {
        L.s.position.copy(L.base)
        L.s.scale.setScalar(1.6)
      }
    },
  }
}
