// Defne in motion: one skinned body on a skeleton, animated by procedure rather than clips. Feet plant
// in the world and stay put while the body passes over them; legs and arms reach with two-bone IK; the
// body leans into speed and turns; the pack and the helmet hose lag behind on springs.
import * as THREE from "three"

import { BONE_INDEX, BONES } from "./body.js"

const V = () => new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
const FWD = new THREE.Vector3(0, 0, 1)
const BACK = new THREE.Vector3(0, 0, -1)
const TAU = Math.PI * 2
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt))
const smooth = (u) => u * u * (3 - 2 * u)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const rest = (name) => new THREE.Vector3(...BONES[BONE_INDEX[name]].rest)
const WRIST_T = 2.6 // seconds she spends reading her wrist

/** A critically damped spring { x, v } pulled towards target with stiffness k. */
function spring(s, target, k, dt) {
  s.v += (k * (target - s.x) - 2 * Math.sqrt(k) * s.v) * dt
  s.x += s.v * dt
}

/* ---------- aiming bones ---------- */
const _m = new THREE.Matrix4()
const _fx = V()
const _fy = V()
const _fz = V()
/** The rotation whose Y axis is dir and whose Z axis leans towards pole. */
function frame(dir, pole, out) {
  _fy.copy(dir).normalize()
  _fz.copy(pole).addScaledVector(_fy, -pole.dot(_fy))
  if (_fz.lengthSq() < 1e-8) _fz.set(0, 0, 1).addScaledVector(_fy, -_fy.z)
  _fz.normalize()
  _fx.crossVectors(_fy, _fz)
  return out.setFromRotationMatrix(_m.makeBasis(_fx, _fy, _fz))
}
// Bones rest with no rotation, so a bone's world rotation is whatever carries its rest frame onto the new one.
const restFrame = (dir, pole) => frame(dir, pole, new THREE.Quaternion()).invert()
const aim = (restInv, dir, pole, out) => frame(dir, pole, out).multiply(restInv)

const _s1 = V()
const _s2 = V()
/** Two-bone IK: root a, bone lengths l1 and l2, target t, bending towards pole. Writes the middle joint. */
export function solveTwoBone(a, l1, l2, t, pole, out) {
  const d = _s1.subVectors(t, a)
  const dist = clamp(d.length(), Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4)
  d.normalize()
  const cos = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1)
  const side = _s2.copy(pole).addScaledVector(d, -pole.dot(d))
  if (side.lengthSq() < 1e-8) side.set(0, 0, 1)
  side.normalize()
  return out.copy(a).addScaledVector(d, l1 * cos).addScaledVector(side, l1 * Math.sqrt(1 - cos * cos))
}

/* ---------- proportions, from the skeleton ---------- */
const LEG = { l1: rest("thighL").distanceTo(rest("shinL")), l2: rest("shinL").distanceTo(rest("footL")), ankle: rest("footL").y }
const ARM = { l1: rest("upperArmL").distanceTo(rest("forearmL")), l2: rest("forearmL").distanceTo(rest("handL")) }
const LIMB_REST = Object.fromEntries(
  ["L", "R"].map((s) => [
    s,
    {
      thigh: restFrame(rest(`shin${s}`).sub(rest(`thigh${s}`)), FWD),
      shin: restFrame(rest(`foot${s}`).sub(rest(`shin${s}`)), FWD),
      upper: restFrame(rest(`forearm${s}`).sub(rest(`upperArm${s}`)), BACK),
      fore: restFrame(rest(`hand${s}`).sub(rest(`forearm${s}`)), BACK),
    },
  ]),
)
const HIP_Y = 0.92 // a touch under the rest height, so standing knees are soft, not locked

/** A hose that sags between two points: a verlet rope, re-skinned as a tube every frame. */
function hose(radius, mat) {
  const N = 10
  const R = 6
  const g = new THREE.CylinderGeometry(radius, radius, 1, R, N, true)
  const mesh = new THREE.Mesh(g, mat)
  mesh.frustumCulled = false
  mesh.castShadow = true
  const pts = Array.from({ length: N + 1 }, V)
  const prev = Array.from({ length: N + 1 }, V)
  const t = V()
  const n = V()
  const b = V()
  const w = V()
  let ready = false
  /** a, z: ends in world space; toLocal: the inverse of the owner's world matrix. */
  mesh.userData.solve = (a, z, dt, toLocal) => {
    if (!ready) {
      for (let i = 0; i <= N; i++) {
        pts[i].lerpVectors(a, z, i / N)
        prev[i].copy(pts[i])
      }
      ready = true
    }
    for (let i = 1; i < N; i++) {
      t.copy(pts[i])
      pts[i].addScaledVector(w.subVectors(pts[i], prev[i]), 0.9).y -= 9.8 * dt * dt
      prev[i].copy(t)
    }
    pts[0].copy(a)
    pts[N].copy(z)
    const seg = (a.distanceTo(z) * 1.3) / N
    for (let it = 0; it < 6; it++)
      for (let i = 0; i < N; i++) {
        const d = w.subVectors(pts[i + 1], pts[i])
        const k = (d.length() - seg) / (d.length() || 1e-6) / 2
        if (i > 0) pts[i].addScaledVector(d, k)
        if (i + 1 < N) pts[i + 1].addScaledVector(d, -k)
      }
    const pos = g.attributes.position
    for (let j = 0; j <= N; j++) {
      t.subVectors(pts[Math.min(N, j + 1)], pts[Math.max(0, j - 1)]).normalize()
      n.crossVectors(t, Math.abs(t.y) > 0.9 ? FWD : UP).normalize()
      b.crossVectors(t, n)
      for (let r = 0; r <= R; r++) {
        const ang = (r / R) * TAU
        w.copy(pts[j]).addScaledVector(n, Math.cos(ang) * radius).addScaledVector(b, Math.sin(ang) * radius).applyMatrix4(toLocal)
        pos.setXYZ((N - j) * (R + 1) + r, w.x, w.y, w.z)
      }
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
  }
  mesh.userData.reset = () => (ready = false)
  return mesh
}

/**
 * geometry: a skinned character (gear.js, crew.js): body and gear in one mesh, one draw.
 * mats: { body, dark }: body paints all of it (suit.js), dark the hose. withHose: the helmet hose.
 */
export function makeRig(geometry, mats, { withHose = false } = {}) {
  const root = new THREE.Group()
  const bones = BONES.map((b) => Object.assign(new THREE.Bone(), { name: b.name }))
  BONES.forEach((b, i) => {
    const pr = b.parent ? BONES[BONE_INDEX[b.parent]].rest : [0, 0, 0]
    bones[i].position.set(b.rest[0] - pr[0], b.rest[1] - pr[1], b.rest[2] - pr[2])
    ;(b.parent ? bones[BONE_INDEX[b.parent]] : root).add(bones[i])
  })
  root.updateMatrixWorld(true)
  const body = new THREE.SkinnedMesh(geometry, mats.body)
  body.castShadow = true
  body.frustumCulled = false
  root.add(body)
  body.bind(new THREE.Skeleton(bones))
  const B = Object.fromEntries(bones.map((b) => [b.name, b]))

  const tube = withHose ? hose(0.014, mats.dark) : null
  if (tube) root.add(tube)

  const foot = (side) => ({ side, at: V(), from: V(), rel: V(), to: V(), swing: false, armed: true, u: 0, T: 0.3, pitch: 0, pitch0: 0 })
  const st = {
    init: false,
    pos: V(),
    vel: V(),
    acc: V(),
    yaw: 0,
    phase: 0,
    moving: false,
    air: false,
    airT: 0,
    minVy: 0,
    vy: 0,
    feet: [foot(1), foot(-1)], // +x is her left
    pitch: { x: 0, v: 0 },
    roll: { x: 0, v: 0 },
    drop: { x: 0, v: 0 },
    packX: { x: 0, v: 0 },
    packZ: { x: 0, v: 0 },
    look: { yaw: 0, pitch: 0 },
    idle: 0,
    wrist: 0,
    glance: 0,
    glanceAt: 0,
    shiver: 0,
    jaw: 0,
    gest: 0,
    blink: 0,
    blinkAt: 2,
    hands: { L: { k: 0, at: V() }, R: { k: 0, at: V() } },
  }

  const rig = { root, bones: B, body, hose: tube, st, mats, onStep: null }
  /** Swap everything to one material (hologram, ice), or back to the suit with null. */
  rig.wear = (mat) => {
    body.material = mat ?? mats.body
    body.castShadow = !mat
    if (tube) {
      tube.material = mat ?? mats.dark
      tube.castShadow = !mat
    }
  }
  return rig
}

/* ---------- animation ---------- */
const _a = V()
const _b = V()
const _c = V()
const _d = V()
const _accL = V()
const _knee = V()
const _pole = V()
const _hip = V()
const _wq = new THREE.Quaternion()
const _pq = new THREE.Quaternion()
const _face = new THREE.Quaternion()
const _e = new THREE.Euler()
const _toLocal = new THREE.Matrix4()

/** Where a foot rests under the body: hip width apart, a touch forward, plus lead. */
const home = (st, f, root, lead, out) => out.set(f.side * 0.11, 0, 0.02).applyAxisAngle(UP, st.yaw).add(root).add(lead)

/** Set a bone's local rotation so that its world rotation becomes wq. */
function setWorld(bone, wq) {
  bone.parent.getWorldQuaternion(_pq)
  bone.quaternion.copy(_pq.invert().multiply(wq))
  bone.updateMatrixWorld(true)
}

function reset(rig, s) {
  const { st, root } = rig
  st.init = true
  st.pos.copy(_a)
  st.vel.set(0, 0, 0)
  st.acc.set(0, 0, 0)
  st.yaw = s.yaw
  st.air = !s.grounded
  st.phase = 0
  root.position.copy(_a)
  root.rotation.set(0, st.yaw, 0)
  for (const f of st.feet) {
    home(st, f, _a, _b.set(0, 0, 0), f.at)
    f.swing = false
    f.armed = true
    f.pitch = 0
  }
  rig.hose?.userData.reset()
}

/** Lift a foot off the floor; root: where the body is now, so the swing can travel with it. */
function startSwing(f, T, root) {
  f.swing = true
  f.armed = false
  f.u = 0
  f.T = clamp(T, 0.12, 0.45)
  f.from.copy(f.at)
  f.rel.subVectors(f.at, root)
  f.pitch0 = f.pitch
}

/**
 * Pose a rig for this frame. s: { p: [x,y,z] feet, yaw, grounded, look?: Vector3 world point to look at,
 * reach?: Vector3 world point her right hand goes to, carry?: Vector3 centre of what she holds in both hands,
 * talk?: 0..1 how loudly she is speaking }.
 * Velocity and acceleration come from p over time.
 */
export function animate(rig, s, dt, t) {
  const { st, bones: B, root } = rig
  dt = Math.min(dt, 1 / 20)
  _a.set(s.p[0], s.p[1], s.p[2])
  if (!st.init || _a.distanceTo(st.pos) > 1.2) reset(rig, s) // first frame, a new loop, a teleport

  /* how the body is moving */
  const inv = dt > 1e-4 ? 1 / dt : 0
  _b.subVectors(_a, st.pos).multiplyScalar(inv)
  const rawVy = _b.y
  st.vy = damp(st.vy, rawVy, 20, dt)
  _b.y = 0
  _c.copy(st.vel)
  st.vel.lerp(_b, 1 - Math.exp(-14 * dt))
  _c.subVectors(st.vel, _c).multiplyScalar(inv)
  st.acc.lerp(_c, 1 - Math.exp(-8 * dt))
  st.pos.copy(_a)
  const speed = st.vel.length()
  st.yaw = wrap(st.yaw + clamp(wrap(s.yaw - st.yaw) * (1 - Math.exp(-20 * dt)), -12 * dt, 12 * dt))
  _face.setFromAxisAngle(UP, -st.yaw) // world -> facing space
  const accL = _accL.copy(st.acc).applyQuaternion(_face)

  /* air: push off, tuck, land */
  const wasAir = st.air
  st.air = !s.grounded
  if (st.air && !wasAir) {
    st.airT = 0
    st.minVy = 0
    if (rawVy > 0.5) st.drop.v += 0.9
  }
  if (st.air) {
    st.airT += dt
    st.minVy = Math.min(st.minVy, rawVy)
  } else if (wasAir) {
    const impact = clamp(-st.minVy * 0.012, 0.02, 0.15)
    st.drop.v -= impact * 30
    for (const f of st.feet) {
      f.swing = false
      f.armed = true
      f.at.y = _a.y
      f.pitch = 0
    }
  }

  /* lean into acceleration: forward when speeding up, back when stopping, into turns */
  spring(st.pitch, st.air ? 0 : clamp(speed * 0.045 + accL.z * 0.02, -0.25, 0.35), 90, dt)
  spring(st.roll, st.air ? 0 : clamp(-accL.x * 0.014, -0.3, 0.3), 90, dt)
  spring(st.drop, 0, 160, dt)
  root.position.copy(_a)
  root.rotation.set(0, st.yaw, 0)

  /* gait: phase runs with distance travelled */
  const runK = clamp((speed - 1.8) / 2.2, 0, 1)
  const walkK = clamp(speed / 1.8, 0, 1) * (1 - runK)
  const cycle = 0.95 + 0.45 * speed // metres per stride (two steps): ~110 steps a minute walking, ~175 running
  const duty = 0.6 - 0.3 * runK // share of a stride a foot spends on the floor
  const moving = speed > 0.25 && !st.air
  if (moving && !st.moving) {
    // set off with the foot that is further behind
    const back = (f) => _b.subVectors(f.at, _a).dot(st.vel)
    st.phase = back(st.feet[0]) <= back(st.feet[1]) ? 0 : 0.5
    for (const f of st.feet) f.armed = true
  }
  st.moving = moving
  if (moving) st.phase = (st.phase + (speed / cycle) * dt) % 1
  const stanceT = (duty * cycle) / Math.max(speed, 0.5)
  st.idle = moving || st.air ? 0 : st.idle + dt

  st.feet.forEach((f, i) => {
    const ph = (st.phase + i * 0.5) % 1
    if (st.air) {
      // tuck on the way up, reach for the floor on the way down
      const k = clamp(-st.vy / 6, 0, 1)
      _b.set(f.side * 0.12, 0.42 - 0.3 * k, 0.05 + 0.1 * (1 - k) * (i === 0 ? 1 : -0.5)).applyAxisAngle(UP, st.yaw).add(_a)
      f.at.lerp(_b, 1 - Math.exp(-16 * dt))
      f.pitch = damp(f.pitch, -0.3 * (1 - k), 10, dt)
      return
    }
    if (!f.swing) {
      if (moving) {
        if (ph >= 1 - duty) f.armed = true
        else if (f.armed) startSwing(f, ((1 - duty - ph) * cycle) / Math.max(speed, 0.5), _a)
      } else if (!st.feet[1 - i].swing) {
        // standing: step back under the body when left behind or turned away from
        const off = home(st, f, _a, _d.set(0, 0, 0), _b).distanceTo(f.at)
        const other = home(st, st.feet[1 - i], _a, _d, _c).distanceTo(st.feet[1 - i].at)
        if ((off > 0.16 || (off > 0.05 && st.idle > 0.25)) && off >= other) startSwing(f, 0.26, _a)
      }
    }
    if (f.swing) {
      f.u = Math.min(1, f.u + dt / f.T)
      // land a little ahead of the hip, so the body passes over the foot
      home(st, f, _a, _d.copy(st.vel).multiplyScalar((1 - f.u) * f.T + stanceT * 0.4), f.to)
      f.to.y = _a.y
      const u = smooth(f.u)
      // travel with the body: from where the foot left it to the target; a running heel kicks up behind first
      const lift = (0.07 + 0.3 * runK) * Math.min(1, f.from.distanceTo(f.to) * 3)
      f.at.copy(f.rel).add(_a).lerp(f.to, u)
      f.at.y += Math.sin(Math.PI * Math.pow(f.u, 0.7)) * lift
      // toes still down from the push, then up to meet the floor heel first
      f.pitch = f.pitch0 * (1 - u) * (1 - u) - Math.sin(Math.PI * f.u) * 0.3 * Math.min(1, speed)
      if (f.u >= 1) {
        f.swing = false
        f.at.copy(f.to)
        f.pitch = 0
        rig.onStep?.(i, speed)
      }
    } else {
      // the heel peels off as the foot falls behind: toe-off
      const behind = -_b.subVectors(f.at, _a).dot(_d.copy(FWD).applyAxisAngle(UP, st.yaw))
      f.pitch = damp(f.pitch, clamp((behind - 0.12) * 1.8, 0, 0.6) * Math.min(1, speed), 20, dt)
    }
  })

  /* pelvis and torso */
  const gait = st.phase * TAU
  const mid = TAU * (1 - duty / 2) // a foot's mid-stance
  const strike = TAU * (1 - duty) // a foot's heel strike
  const swingK = Math.min(1, speed / 2) * (moving ? 1 : 0)
  // walking peaks over the planted foot; running sinks into it
  const bob = moving ? Math.cos(2 * (gait - mid)) * (0.022 * walkK - 0.03 * runK) - 0.045 * runK : 0
  const sway = moving ? Math.cos(gait - mid) * 0.02 * walkK : Math.sin(t * 0.37 + root.id) * 0.01
  const hipYaw = -Math.cos(gait - strike) * 0.12 * swingK
  const breathe = Math.sin(t * 1.6 + root.id) * (1 - Math.min(1, speed))
  if (st.idle > 6 && st.shiver <= 0 && Math.sin(t * 0.21 + root.id) > 0.995) st.shiver = 0.9
  st.shiver = Math.max(0, st.shiver - dt)
  const shake = st.shiver > 0 ? Math.sin(t * 95) * 0.012 * Math.min(1, st.shiver * 3) : 0
  B.hips.position.set(sway, HIP_Y + bob + st.drop.x, 0)
  B.hips.rotation.set(st.pitch.x * 0.35, hipYaw, st.roll.x * 0.5 - sway * 1.5)
  B.spine.rotation.set(st.pitch.x * 0.35 + 0.04 * runK + breathe * 0.01, -hipYaw * 0.5, st.roll.x * 0.25)
  B.chest.rotation.set(st.pitch.x * 0.3 + breathe * 0.015 + shake, -hipYaw * 0.6, shake * 0.6 + st.roll.x * 0.25)

  /* head: towards what matters, or looking around when idle; kept level against the lean */
  let lookYaw = 0
  let lookPitch = 0
  if (s.look) {
    B.head.getWorldPosition(_b)
    _c.subVectors(s.look, _b).applyQuaternion(_face)
    lookYaw = clamp(Math.atan2(_c.x, _c.z), -1.1, 1.1)
    lookPitch = clamp(-Math.atan2(_c.y, Math.hypot(_c.x, _c.z)), -0.5, 0.6)
  } else if (st.idle > 2.5) {
    if (t > st.glanceAt) {
      st.glance = Math.sin(t * 2.3 + root.id) * 0.9
      st.glanceAt = t + 2.5 + Math.abs(Math.sin(t * 7.1)) * 3
    }
    lookYaw = st.glance
  }
  st.look.yaw = damp(st.look.yaw, lookYaw, 5, dt)
  st.look.pitch = damp(st.look.pitch, lookPitch, 5, dt)
  B.neck.rotation.set(st.look.pitch * 0.4 - st.pitch.x * 0.45, st.look.yaw * 0.4 + hipYaw * 0.4, -st.roll.x * 0.4)
  B.head.rotation.set(st.look.pitch * 0.6 - st.pitch.x * 0.45, st.look.yaw * 0.6, -st.roll.x * 0.4)

  /* the face: the jaw follows the voice, the eyes lead the head, a blink every few seconds and with every big turn */
  const syllable = s.talk ? s.talk * (0.35 + 0.65 * Math.abs(Math.sin(t * 11.3) * Math.sin(t * 6.1 + 1))) : 0
  st.jaw = damp(st.jaw, syllable, 22, dt)
  B.jaw.rotation.x = st.jaw * 0.2
  if (t > st.blinkAt || t < st.blinkAt - 8) {
    st.blink = 0.16
    st.blinkAt = t + 1.6 + Math.abs(Math.sin(t * 5.7)) * 3.6
  }
  st.blink = Math.max(0, st.blink - dt)
  B.lids.rotation.x = Math.sin((Math.min(1, st.blink / 0.16)) * Math.PI) * 0.85 + 0.1 + st.look.pitch * 0.25
  B.eyes.rotation.set(clamp(lookPitch - st.look.pitch, -0.2, 0.2) * 0.8 + Math.sin(t * 0.9) * 0.015, clamp(lookYaw - st.look.yaw, -0.4, 0.4) * 0.8 + Math.sin(Math.floor(t * 0.8) * 7.3) * 0.05, 0)

  /* arms: swing against the legs, elbows bend more as she runs, up and out in the air */
  const amp = (0.12 + 0.5 * Math.min(1, speed / 4)) * swingK
  const elbow = 0.25 + 0.2 * walkK + 1.0 * runK
  const airUp = st.air ? 0.55 : 0
  for (const [S, sgn] of [["L", 1], ["R", -1]]) {
    const back = Math.cos(gait - strike) * amp * sgn // her left arm goes back as her left foot lands
    B[`upperArm${S}`].rotation.set(back - airUp * 0.4 + breathe * 0.01, 0, sgn * (-0.08 + airUp * 0.6 - shake * 4))
    B[`forearm${S}`].rotation.set(-elbow - airUp * 0.3, 0, 0)
    B[`clav${S}`].rotation.set(0, 0, sgn * breathe * 0.012)
    B[`hand${S}`].rotation.set(-0.1 - 0.3 * runK, 0, 0)
  }
  /* idle: now and then she raises her left forearm and reads the display on it */
  if (st.idle > 7 && st.wrist <= 0 && !s.carry && !s.look && Math.sin(t * 0.17 + root.id * 1.7) > 0.996) st.wrist = WRIST_T
  st.wrist = st.idle > 0 && !s.carry ? Math.max(0, st.wrist - dt) : 0
  const wk = smooth(clamp(Math.min(st.wrist, WRIST_T - st.wrist) * 3, 0, 1))
  if (wk > 0) {
    const mixTo = (r, x, y, z) => r.set(r.x + (x - r.x) * wk, r.y + (y - r.y) * wk, r.z + (z - r.z) * wk)
    // Euler XYZ applies z first: z swings the forearm across the chest, then x lifts it, display up to her face
    mixTo(B.upperArmL.rotation, -0.8, 0, -0.15)
    mixTo(B.forearmL.rotation, -1.5, 0, -0.9)
    mixTo(B.handL.rotation, 0.1, 0, 0)
    B.neck.rotation.x += 0.25 * wk
    B.head.rotation.x += 0.3 * wk
    B.head.rotation.y += 0.3 * wk
  }
  /* talking with her hands: the forearms come up and move with the words, one more than the other */
  st.gest = damp(st.gest, s.talk && !s.carry && !moving && !st.air ? Math.min(1, s.talk) : 0, 4, dt)
  if (st.gest > 0.01) {
    for (const [S, sgn, ph] of [["L", 1, 0], ["R", -1, 2.1]]) {
      const w = st.gest * (0.55 + 0.45 * Math.sin(t * 1.3 + ph + root.id))
      B[`upperArm${S}`].rotation.x -= w * 0.35
      B[`forearm${S}`].rotation.x -= w * (0.95 + 0.25 * Math.sin(t * 3.7 + ph))
      B[`forearm${S}`].rotation.z -= sgn * w * 0.35
      B[`hand${S}`].rotation.x -= w * 0.3 * Math.sin(t * 4.3 + ph)
    }
    B.chest.rotation.y += Math.sin(t * 1.1 + root.id) * 0.05 * st.gest
    B.head.rotation.x += Math.sin(t * 2.7 + root.id) * 0.06 * st.gest
  }
  root.updateMatrixWorld(true)

  /* hands: her right reaches for what she touches; both hold what she carries, either side of it */
  for (const [S, sgn] of [["R", -1], ["L", 1]]) {
    const h = st.hands[S]
    const at = S === "R" && s.reach ? s.reach : s.carry ? _b.set(sgn * 0.15, 0, 0).applyAxisAngle(UP, st.yaw).add(s.carry) : null
    h.k = damp(h.k, at ? 1 : 0, 9, dt)
    if (at) h.at.copy(at)
    if (h.k < 0.01) continue
    const ua = B[`upperArm${S}`]
    const fa = B[`forearm${S}`]
    ua.getWorldPosition(_hip)
    _b.copy(h.at)
    const max = (ARM.l1 + ARM.l2) * 0.98
    if (_b.distanceTo(_hip) > max) _b.sub(_hip).setLength(max).add(_hip)
    _pole.set(sgn * 0.4, -1, -0.6).applyAxisAngle(UP, st.yaw)
    solveTwoBone(_hip, ARM.l1, ARM.l2, _b, _pole, _knee)
    for (const [bone, restInv, dir] of [[ua, LIMB_REST[S].upper, _d.subVectors(_knee, _hip)], [fa, LIMB_REST[S].fore, null]]) {
      _pq.copy(bone.quaternion)
      aim(restInv, dir ?? _c.subVectors(_b, _knee), _pole, _wq)
      setWorld(bone, _wq)
      bone.quaternion.slerpQuaternions(_pq, bone.quaternion, h.k)
      bone.updateMatrixWorld(true)
    }
  }

  /* legs: two-bone IK onto the feet */
  st.feet.forEach((f, i) => {
    const S = i === 0 ? "L" : "R"
    B[`thigh${S}`].getWorldPosition(_hip)
    _b.copy(f.at)
    _b.y += LEG.ankle + Math.max(0, f.pitch) * 0.1 // a peeling heel lifts the ankle
    const max = LEG.l1 + LEG.l2 - 1e-3
    if (_b.distanceTo(_hip) > max) _b.sub(_hip).setLength(max).add(_hip)
    _pole.set(f.side * 0.15, 0, 1).applyAxisAngle(UP, st.yaw).normalize()
    solveTwoBone(_hip, LEG.l1, LEG.l2, _b, _pole, _knee)
    aim(LIMB_REST[S].thigh, _d.subVectors(_knee, _hip), _pole, _wq)
    setWorld(B[`thigh${S}`], _wq)
    aim(LIMB_REST[S].shin, _d.subVectors(_b, _knee), _pole, _wq)
    setWorld(B[`shin${S}`], _wq)
    // an ankle only bends so far: a foot kicked up behind her goes with the shin
    _c.subVectors(_b, _knee).applyQuaternion(_face)
    const shin = Math.atan2(-_c.z, -_c.y)
    _e.set(clamp(f.pitch, shin - 0.6, shin + 0.7), st.yaw, 0, "YXZ")
    setWorld(B[`foot${S}`], _wq.setFromEuler(_e))
  })

  /* the pack lags behind the chest; the hose hangs from pack to helmet */
  spring(st.packX, clamp(accL.z * 0.012, -0.2, 0.2), 140, dt)
  spring(st.packZ, clamp(-accL.x * 0.01, -0.2, 0.2), 140, dt)
  B.pack.rotation.set(st.packX.x, 0, st.packZ.x)
  if (rig.hose) {
    B.pack.updateMatrixWorld(true)
    B.pack.localToWorld(_b.set(0.1, 0.005, -0.03)) // the pack's top corner, on her left (bones rest unrotated: local = rest-pose offset)
    B.head.localToWorld(_c.set(0.085, -0.012, -0.112)) // the helmet's back, low on her left
    rig.hose.userData.solve(_b, _c, dt, _toLocal.copy(root.matrixWorld).invert())
  }
}
