// Defne: a cold-weather research suit built from primitives, animated by hand (no clips, no files).
import * as THREE from "three"

const cap = (r, len, seg = 10) => new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 4, seg)

function rounded(w, h, d, r = 0.04) {
  const shape = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  shape.moveTo(x + r, y)
  shape.lineTo(x + w - r, y)
  shape.quadraticCurveTo(x + w, y, x + w, y + r)
  shape.lineTo(x + w, y + h - r)
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  shape.lineTo(x + r, y + h)
  shape.quadraticCurveTo(x, y + h, x, y + h - r)
  shape.lineTo(x, y + r)
  shape.quadraticCurveTo(x, y, x + r, y)
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.9, bevelSegments: 3, curveSegments: 4 })
  g.translate(0, 0, -(d - 2 * r) / 2)
  return g
}

/** mats: { suit, dark, accent, visor, glow } */
export function makeRig(mats) {
  const root = new THREE.Group()
  const meshes = []
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = true
    m.userData.slot = Object.keys(mats).find((k) => mats[k] === mat)
    parent.add(m)
    meshes.push(m)
    return m
  }
  const joint = (parent, x, y, z) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }

  const hips = joint(root, 0, 0.95, 0)
  add(hips, rounded(0.34, 0.16, 0.22, 0.05), mats.dark)
  add(hips, new THREE.BoxGeometry(0.36, 0.035, 0.24), mats.accent, 0, 0.07, 0)

  const spine = joint(hips, 0, 0.08, 0)
  add(spine, cap(0.17, 0.42, 12), mats.suit, 0, 0.2, 0).scale.set(1.08, 1, 0.78)
  add(spine, rounded(0.3, 0.22, 0.08, 0.03), mats.dark, 0, 0.3, 0.1)
  add(spine, new THREE.BoxGeometry(0.035, 0.18, 0.012), mats.accent, 0.08, 0.3, 0.145)
  const pack = add(spine, rounded(0.3, 0.38, 0.16, 0.05), mats.dark, 0, 0.24, -0.17)
  add(pack, new THREE.BoxGeometry(0.2, 0.025, 0.01), mats.glow, 0, 0.1, -0.085)
  add(pack, new THREE.BoxGeometry(0.2, 0.025, 0.01), mats.glow, 0, 0.04, -0.085)
  add(pack, cap(0.035, 0.3), mats.suit, 0.12, 0.02, -0.03)

  const neck = joint(spine, 0, 0.47, 0)
  add(neck, cap(0.06, 0.12), mats.dark, 0, 0.03, 0)
  const head = joint(neck, 0, 0.12, 0)
  add(head, new THREE.SphereGeometry(0.155, 24, 18), mats.suit, 0, 0.06, 0)
  const visor = add(head, new THREE.SphereGeometry(0.158, 24, 12, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.28, Math.PI * 0.3), mats.visor, 0, 0.06, 0.004)
  visor.scale.set(1.02, 1, 1.03)
  add(head, new THREE.TorusGeometry(0.15, 0.018, 8, 24), mats.dark, 0, -0.04, 0).rotation.x = Math.PI / 2
  add(head, new THREE.BoxGeometry(0.02, 0.06, 0.02), mats.glow, 0.15, 0.08, -0.02)

  const limb = (side) => {
    const sh = joint(spine, side * 0.215, 0.4, 0)
    add(sh, new THREE.SphereGeometry(0.075, 12, 10), mats.dark)
    add(sh, cap(0.06, 0.28), mats.suit, 0, -0.14, 0)
    add(sh, new THREE.BoxGeometry(0.012, 0.14, 0.03), mats.accent, side * 0.06, -0.14, 0)
    const el = joint(sh, 0, -0.28, 0)
    add(el, new THREE.SphereGeometry(0.055, 10, 8), mats.dark)
    add(el, cap(0.052, 0.25), mats.suit, 0, -0.125, 0)
    add(el, new THREE.SphereGeometry(0.055, 10, 8), mats.dark, 0, -0.27, 0.01).scale.set(0.9, 1.1, 1.15)

    const hip = joint(hips, side * 0.1, -0.05, 0)
    add(hip, cap(0.08, 0.42), mats.suit, 0, -0.21, 0)
    const kn = joint(hip, 0, -0.42, 0)
    add(kn, new THREE.SphereGeometry(0.068, 10, 8), mats.dark, 0, 0, 0.03)
    add(kn, cap(0.066, 0.4), mats.suit, 0, -0.2, 0)
    const an = joint(kn, 0, -0.42, 0)
    add(an, rounded(0.12, 0.1, 0.26, 0.035), mats.dark, 0, -0.03, 0.04)
    add(an, new THREE.BoxGeometry(0.125, 0.02, 0.27), mats.accent, 0, -0.075, 0.04)
    return { sh, el, hip, kn, an }
  }
  const L = limb(1)
  const R = limb(-1)

  const rig = { root, hips, spine, neck, head, L, R, meshes, phase: 0, land: 0, wasAir: false, mats }

  /** Swap every part to one material (hologram, ice), or back to the suit with null. */
  rig.wear = (mat) => {
    for (const m of meshes) {
      m.material = mat ?? mats[m.userData.slot]
      m.castShadow = !mat
    }
  }
  return rig
}

/** Pose for this frame. s: { speed, grounded, vy, t } */
export function animate(rig, s, dt) {
  const k = Math.min(1, s.speed / 4.2)
  rig.phase += (s.speed * dt * Math.PI * 2) / 1.4
  const p = rig.phase
  const air = !s.grounded
  if (rig.wasAir && !air) rig.land = 0.18
  rig.wasAir = air
  rig.land = Math.max(0, rig.land - dt)
  const dip = Math.sin((rig.land / 0.18) * Math.PI) * 0.07

  const lerp = (o, key, v, r = 14) => (o[key] += (v - o[key]) * Math.min(1, dt * r))
  const breath = Math.sin(s.t * 1.7) * 0.012

  if (air) {
    const up = s.vy > 0
    lerp(rig.L.hip.rotation, "x", up ? -0.55 : -0.25)
    lerp(rig.R.hip.rotation, "x", up ? 0.15 : 0.05)
    lerp(rig.L.kn.rotation, "x", up ? 0.95 : 0.4)
    lerp(rig.R.kn.rotation, "x", up ? 0.5 : 0.25)
    lerp(rig.L.sh.rotation, "x", 0.5)
    lerp(rig.R.sh.rotation, "x", -0.6)
    lerp(rig.L.sh.rotation, "z", 0.35)
    lerp(rig.R.sh.rotation, "z", -0.35)
    lerp(rig.spine.rotation, "x", 0.08)
    lerp(rig.hips.position, "y", 0.95)
  } else {
    const sw = Math.sin(p)
    lerp(rig.L.hip.rotation, "x", -sw * 0.75 * k, 20)
    lerp(rig.R.hip.rotation, "x", sw * 0.75 * k, 20)
    lerp(rig.L.kn.rotation, "x", Math.max(0, Math.sin(p - 1.1)) * 1.25 * k + 0.05, 20)
    lerp(rig.R.kn.rotation, "x", Math.max(0, -Math.sin(p - 1.1)) * 1.25 * k + 0.05, 20)
    lerp(rig.L.an.rotation, "x", -Math.max(0, Math.sin(p - 0.4)) * 0.4 * k, 20)
    lerp(rig.R.an.rotation, "x", -Math.max(0, -Math.sin(p - 0.4)) * 0.4 * k, 20)
    lerp(rig.L.sh.rotation, "x", sw * 0.65 * k, 20)
    lerp(rig.R.sh.rotation, "x", -sw * 0.65 * k, 20)
    lerp(rig.L.sh.rotation, "z", 0.08 + (1 - k) * 0.04)
    lerp(rig.R.sh.rotation, "z", -0.08 - (1 - k) * 0.04)
    lerp(rig.spine.rotation, "x", 0.16 * k + breath)
    lerp(rig.spine.rotation, "y", -sw * 0.12 * k)
    lerp(rig.hips.position, "y", 0.95 - 0.03 * k + Math.abs(Math.cos(p)) * 0.05 * k - dip + breath * 0.5, 20)
  }
  lerp(rig.L.el.rotation, "x", -0.35 - 0.55 * k)
  lerp(rig.R.el.rotation, "x", -0.35 - 0.55 * k)
  lerp(rig.head.rotation, "x", -0.1 * k + Math.sin(s.t * 0.6) * 0.03)
}
