// HALE in the room: a small maintenance drone with one big eye and a pair of lids, which is all the face it
// needs. It keeps to Defne's right shoulder where the camera can see it, faces what she should look at, flies
// over to whatever a hint is about, looks at her when it speaks, and lowers its lids when what it says is hard.
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

// how far the upper and lower lid stand from the eye's centre (radians), and how much the head rolls
const MOODS = { calm: [0.52, 0.56, 0.1], warm: [0.5, 0.3, 0.2], sad: [0.2, 0.55, 0.12], alert: [0.72, 0.68, 0.02] }

const STIFF = 24 // position spring, critically damped
const GUIDE_S = 7 // seconds it hovers over a hint's subject

export function makeHale(scene) {
  const root = new THREE.Group()
  const body = new THREE.Group() // leans with its motion
  root.add(body)
  root.scale.setScalar(1.25)
  scene.add(root)

  const shellM = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.34, metalness: 0.05 })
  const darkM = new THREE.MeshStandardMaterial({ color: 0x272e36, roughness: 0.4, metalness: 0.65 })
  const glassM = new THREE.MeshStandardMaterial({ color: 0x05080a, roughness: 0.07, metalness: 0.2 })
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x7fe8ff, emissiveIntensity: 2.5 })
  // a faintly lit band, so it reads from behind against dark rooms
  const bandM = new THREE.MeshStandardMaterial({ color: 0x1a2a30, emissive: 0x7fe8ff, emissiveIntensity: 0.35, roughness: 0.4 })
  /** Parts [geometry, x, y, z, rx, ry, rz] welded into one mesh: one draw per finish. */
  const weld = (mat, parent, parts) => {
    const e = new THREE.Euler()
    const m = new THREE.Matrix4()
    const one = new THREE.Vector3(1, 1, 1)
    const geos = parts.map(([g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0]) => g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e.set(rx, ry, rz)), one)))
    const mesh = new THREE.Mesh(mergeGeometries(geos), mat)
    mesh.castShadow = mat !== eyeM && mat !== bandM
    parent.add(mesh)
    return mesh
  }
  const Q = Math.PI / 2
  const sides = (fn) => [fn(-1), fn(1)].flat()

  // it looks down +z: a dark ball with a glass face, a white cowl over its crown and back
  weld(darkM, body, [
    [new THREE.SphereGeometry(0.1, 28, 18)],
    [new THREE.CylinderGeometry(0.022, 0.03, 0.03, 16), 0, -0.102, 0],
    [new THREE.CylinderGeometry(0.0022, 0.0035, 0.075, 6), -0.03, 0.142, -0.045, -0.35, 0, 0.1],
    ...sides((s) => [
      [new THREE.BoxGeometry(0.05, 0.014, 0.03), s * 0.122, 0.012, -0.012],
      [new THREE.CylinderGeometry(0.011, 0.014, 0.02, 12), s * 0.19, 0.012, -0.012],
      [new THREE.BoxGeometry(0.088, 0.004, 0.006), s * 0.19, 0.004, -0.012],
      [new THREE.BoxGeometry(0.006, 0.004, 0.088), s * 0.19, 0.004, -0.012],
    ]),
  ])
  weld(glassM, body, [[new THREE.SphereGeometry(0.1015, 28, 18, 0, Math.PI)]])
  weld(shellM, body, [
    [new THREE.SphereGeometry(0.1095, 30, 14, 0, Math.PI * 2, 0, 1.12), 0, 0, 0, -0.5],
    [new THREE.SphereGeometry(0.107, 24, 10, Math.PI + 0.35, Math.PI - 0.7, 1.75, 0.75)],
    ...sides((s) => [[new THREE.TorusGeometry(0.05, 0.0105, 10, 28), s * 0.19, 0.012, -0.012, Q]]),
  ])
  weld(bandM, body, [
    [new THREE.TorusGeometry(0.1025, 0.005, 8, 36, Math.PI * 1.1), 0, -0.004, 0, Q, 0, Math.PI * 0.95],
    ...sides((s) => [[new THREE.TorusGeometry(0.05, 0.003, 6, 28), s * 0.19, 0, -0.012, Q]]),
  ])
  weld(eyeM, body, [
    [new THREE.BoxGeometry(0.044, 0.007, 0.006), 0, 0.028, -0.1065],
    [new THREE.SphereGeometry(0.006, 8, 6), -0.034, 0.18, -0.058],
    [new THREE.SphereGeometry(0.014, 12, 8), 0, -0.118, 0],
  ])
  const eye = new THREE.Group() // turns a little on its own, ahead of the body
  body.add(eye)
  weld(eyeM, eye, [
    [new THREE.TorusGeometry(0.036, 0.0048, 8, 32), 0, 0, 0.0965],
    [new THREE.CircleGeometry(0.0185, 24), 0, 0, 0.1035],
  ])
  // lids: quarter shells hinged across the middle; each one's angle is how far its edge sits from the eye's centre
  const lid = (up) => weld(shellM, body, [[new THREE.SphereGeometry(0.1062, 26, 9, 0, Math.PI, up ? 0 : Q, Q)]])
  const lids = { up: lid(true), low: lid(false) }
  const blades = sides((s) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.0025, 0.013), darkM)
    b.position.set(s * 0.19, 0.022, -0.012)
    body.add(b)
    return b
  })

  const pos = new THREE.Vector3()
  const vel = new THREE.Vector3()
  const want = new THREE.Vector3()
  const aim = new THREE.Vector3()
  const tmp = new THREE.Vector3()
  const face = new THREE.Quaternion()
  const inv = new THREE.Quaternion()
  const m4 = new THREE.Matrix4()
  let placed = false
  let guideT = 0
  const guideAt = new THREE.Vector3()
  let talk = 0
  let talkT = 0
  let mood = "calm"
  let post = null // { at, look }: where a scene wants it
  let blink = 0
  let blinkAt = 3
  const lidAt = { up: 0.5, low: 0.55, roll: 0 }

  /**
   * focus: where Defne (or her projection) stands; camYaw: the camera's yaw, for "her right shoulder";
   * look: something she is attending to, or null.
   */
  function update(dt, t, focus, camYaw, look) {
    const rx = Math.cos(camYaw)
    const rz = -Math.sin(camYaw)
    guideT = Math.max(0, guideT - dt)
    if (post) want.fromArray(post.at)
    else if (guideT > 0) want.copy(guideAt).add(tmp.set(0, 1.5, 0))
    else want.set(focus[0] + rx * 0.85 + Math.sin(camYaw) * 0.3, focus[1] + 2.2, focus[2] + rz * 0.85 + Math.cos(camYaw) * 0.3)
    want.y += Math.sin(t * 1.7) * 0.035

    if (!placed) {
      pos.copy(want)
      vel.set(0, 0, 0)
      placed = true
    }
    // critically damped spring: no overshoot, no lag that grows with speed
    const k = STIFF
    tmp.copy(want).sub(pos).multiplyScalar(k * dt).addScaledVector(vel, -2 * Math.sqrt(k) * dt)
    vel.add(tmp)
    pos.addScaledVector(vel, dt)
    root.position.copy(pos)

    if (post) aim.fromArray(post.look)
    else if (guideT > 0) aim.copy(guideAt)
    else if (talkT > 0) aim.set(focus[0], focus[1] + 1.65, focus[2])
    else if (look) aim.copy(look)
    else aim.set(focus[0] - Math.sin(camYaw) * 4, focus[1] + 1.2, focus[2] - Math.cos(camYaw) * 4)
    m4.lookAt(aim, pos, root.up) // Object3D-style: +z toward the target
    face.setFromRotationMatrix(m4)
    root.quaternion.slerp(face, 1 - Math.exp(-dt * 6))

    // lean into motion, in its own frame
    tmp.copy(vel).applyQuaternion(inv.copy(root.quaternion).invert())
    body.rotation.x = THREE.MathUtils.clamp(tmp.z * 0.12, -0.35, 0.35)
    body.rotation.z = THREE.MathUtils.clamp(-tmp.x * 0.12, -0.35, 0.35) + lidAt.roll

    const spin = 40 + vel.length() * 20
    for (const b of blades) b.rotation.y += spin * dt
    talkT = Math.max(0, talkT - dt)
    talk += ((talkT > 0 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 9.7) * Math.sin(t * 5.3 + 1)) : 0) - talk) * Math.min(1, dt * 14)
    eyeM.emissiveIntensity = 2.5 + talk * 2.2

    // the face
    const [up, low, roll] = MOODS[guideT > 0 ? "alert" : mood]
    const ease = 1 - Math.exp(-dt * 7)
    lidAt.up += (up + talk * 0.12 - lidAt.up) * ease
    lidAt.low += (low + talk * 0.08 - lidAt.low) * ease
    lidAt.roll += (roll * Math.sin(t * 0.31) - lidAt.roll) * ease
    if (t > blinkAt || t < blinkAt - 9) {
      blink = 0.2
      blinkAt = t + 2 + Math.abs(Math.sin(t * 3.3)) * 5
    }
    blink = Math.max(0, blink - dt)
    const shut = 1 - Math.sin((blink / 0.2) * Math.PI)
    lids.up.rotation.x = -lidAt.up * shut
    lids.low.rotation.x = lidAt.low * shut
    eye.rotation.set(Math.sin(Math.floor(t * 0.7) * 4.1) * 0.06, Math.sin(Math.floor(t * 0.9) * 9.7) * 0.09, 0)
    bandM.emissiveIntensity = 0.35 + talk * 1.2
  }

  return {
    root,
    update,
    /** Fly over to a spot for a few seconds, looking at it. */
    guide: (at) => {
      guideAt.set(at[0], at[1], at[2])
      guideT = GUIDE_S
    },
    /** Speak for s seconds. how: a key of MOODS, kept until the next line. */
    talk: (s, how = "calm") => {
      talkT = s
      mood = how
    },
    /** Hover at a spot facing another (a scene), or go back to her shoulder with null. */
    post: (p) => (post = p),
    /** Everything moved by d (the lock, between two rooms): so does HALE, without noticing. */
    shift: (d) => {
      pos.add(tmp.fromArray(d))
      guideT = 0
    },
    /** Snap to its place next frame (new room, camera cut). */
    reset: () => {
      placed = false
      guideT = 0
    },
  }
}
