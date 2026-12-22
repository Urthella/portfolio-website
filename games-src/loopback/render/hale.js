// HALE in the room: a small maintenance drone. It keeps to Defne's right shoulder where the camera can
// see it, faces what she should look at, flies over to whatever a hint is about, and its eye lights up
// while HALE speaks.
import * as THREE from "three"

const STIFF = 24 // position spring, critically damped
const GUIDE_S = 7 // seconds it hovers over a hint's subject

export function makeHale(scene) {
  const root = new THREE.Group()
  const body = new THREE.Group() // leans with its motion
  root.add(body)
  root.scale.setScalar(1.25)
  scene.add(root)

  const shellM = new THREE.MeshStandardMaterial({ color: 0x2c333b, roughness: 0.32, metalness: 0.75 })
  const trimM = new THREE.MeshStandardMaterial({ color: 0xc3c8ce, roughness: 0.5, metalness: 0.2 })
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x7fe8ff, emissiveIntensity: 2.5 })
  // a faintly lit band, so it reads from behind against dark rooms
  const bandM = new THREE.MeshStandardMaterial({ color: 0x1a2a30, emissive: 0x7fe8ff, emissiveIntensity: 0.35, roughness: 0.4 })
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = body) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.castShadow = mat !== eyeM
    parent.add(m)
    return m
  }

  add(new THREE.SphereGeometry(0.1, 28, 18), shellM).scale.set(1, 0.78, 1)
  add(new THREE.TorusGeometry(0.1, 0.011, 8, 40), bandM).rotation.x = Math.PI / 2
  add(new THREE.BoxGeometry(0.05, 0.012, 0.01), eyeM, 0, 0.03, -0.095) // status light on its back
  // the eye looks down +z: a dark housing, a lit ring and lens
  add(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 24), shellM, 0, 0, 0.078).rotation.x = Math.PI / 2
  add(new THREE.TorusGeometry(0.044, 0.007, 8, 28), eyeM, 0, 0, 0.099)
  add(new THREE.CircleGeometry(0.024, 20), eyeM, 0, 0, 0.098)
  // two rotor pods on short arms
  const blades = []
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.07, 0.014, 0.024), trimM, sx * 0.12, 0.02, -0.01)
    const pod = add(new THREE.CylinderGeometry(0.036, 0.03, 0.026, 18), shellM, sx * 0.165, 0.03, -0.01)
    const b = add(new THREE.BoxGeometry(0.086, 0.003, 0.012), trimM, 0, 0.017, 0, pod)
    blades.push(b)
  }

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

  /**
   * focus: where Defne (or her projection) stands; camYaw: the camera's yaw, for "her right shoulder";
   * look: something she is attending to, or null.
   */
  function update(dt, t, focus, camYaw, look) {
    const rx = Math.cos(camYaw)
    const rz = -Math.sin(camYaw)
    guideT = Math.max(0, guideT - dt)
    if (guideT > 0) want.copy(guideAt).add(tmp.set(0, 1.5, 0))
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

    if (guideT > 0) aim.copy(guideAt)
    else if (look) aim.copy(look)
    else aim.set(focus[0] - Math.sin(camYaw) * 4, focus[1] + 1.2, focus[2] - Math.cos(camYaw) * 4)
    m4.lookAt(aim, pos, root.up) // Object3D-style: +z toward the target
    face.setFromRotationMatrix(m4)
    root.quaternion.slerp(face, 1 - Math.exp(-dt * 6))

    // lean into motion, in its own frame
    tmp.copy(vel).applyQuaternion(inv.copy(root.quaternion).invert())
    body.rotation.x = THREE.MathUtils.clamp(tmp.z * 0.12, -0.35, 0.35)
    body.rotation.z = THREE.MathUtils.clamp(-tmp.x * 0.12, -0.35, 0.35)

    const spin = 40 + vel.length() * 20
    for (const b of blades) b.rotation.y += spin * dt
    talk = Math.max(0, talk - dt * 1.6)
    eyeM.emissiveIntensity = 2.5 + talk * (1.5 + Math.sin(t * 28) * 1.2)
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
    talk: () => (talk = 1),
    /** Snap to its place next frame (new room, camera cut). */
    reset: () => {
      placed = false
      guideT = 0
    },
  }
}
