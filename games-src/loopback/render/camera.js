// Over-the-shoulder follow camera that never goes through a wall.
import * as THREE from "three"

import { rayBoxes } from "../sim/collide.js"

const R = 0.16 // the camera is a ball this big; smaller than the gap a body keeps to a wall, so her head is always clear

export function makeCamera(aspect) {
  const cam = new THREE.PerspectiveCamera(56, aspect, 0.05, 220)
  const st = {
    yaw: 0,
    pitch: 0.26,
    dist: 4.3,
    cur: 4.3,
    side: 0.42, // how far over her shoulder it sits
    lift: 0,
    target: new THREE.Vector3(),
    shake: 0,
    fovKick: 0,
    snap: true,
    dip: 0, // landing spring: metres and m/s
    dipV: 0,
  }
  cam.rotation.order = "YXZ"

  /** focus: feet position [x,y,z]; boxes: everything solid right now. */
  function update(focus, dt, boxes) {
    const want = new THREE.Vector3(focus[0], focus[1] + 1.42, focus[2])
    if (st.snap) {
      st.target.copy(want)
      st.snap = false
    } else st.target.lerp(want, 1 - Math.exp(-dt * 12))
    // from her head out to the shoulder, then back: each leg stops at whatever is in the way
    const clear = (from, dir, len) => rayBoxes(from, dir, len, boxes, R)?.t ?? len
    const head = want.toArray()
    const lag = st.target.clone().sub(want)
    const lagged = lag.length()
    if (lagged > 1e-6) st.target.copy(want).addScaledVector(lag.divideScalar(lagged), clear(head, lag.toArray(), lagged))
    const right = [Math.cos(st.yaw), 0, -Math.sin(st.yaw)]
    const side = clear(st.target.toArray(), right, 0.42)
    st.side = Math.min(side, st.side + dt)
    const origin = st.target.toArray().map((v, i) => v + right[i] * st.side)
    // the less room behind her, the more it climbs and looks down rather than crowding her
    const back = (pitch) => [Math.sin(st.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(st.yaw) * Math.cos(pitch)]
    const short = 1 - clear(origin, back(st.pitch), st.dist) / st.dist
    st.lift += (Math.min(Math.max(0, short - 0.25) * 0.6, Math.max(0, 1.15 - st.pitch)) - st.lift) * Math.min(1, dt * 3)
    const pitch = st.pitch + st.lift
    const dir = back(pitch)
    const d = clear(origin, dir, st.dist)
    st.cur = Math.min(d, st.cur + (d - st.cur) * Math.min(1, dt * 3))
    cam.position.set(origin[0] + dir[0] * st.cur, origin[1] + dir[1] * st.cur, origin[2] + dir[2] * st.cur)
    // aimed by angle, not at a point: with no room behind her that point is the camera itself
    st.dipV += (-120 * st.dip - 13 * st.dipV) * dt
    st.dip += st.dipV * dt
    cam.position.y += st.dip
    cam.rotation.set(-pitch - (0.4 * st.dip) / Math.max(1.5, st.cur), st.yaw, 0)
    if (st.shake > 0) {
      st.shake = Math.max(0, st.shake - dt * 2.5)
      const s = st.shake * st.shake * 0.08
      cam.position.x += (Math.random() - 0.5) * s
      cam.position.y += (Math.random() - 0.5) * s
    }
    const fov = 56 + st.fovKick
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov += (fov - cam.fov) * Math.min(1, dt * 6)
      cam.updateProjectionMatrix()
    }
  }

  /** Turn a stick (x right, y forward) into a world direction on the floor. */
  const toWorld = (x, y) => [x * Math.cos(st.yaw) - y * Math.sin(st.yaw), -x * Math.sin(st.yaw) - y * Math.cos(st.yaw)]

  return { cam, st, update, toWorld }
}

/**
 * The touch auto-camera: while the stick pushes forward-ish, ease the camera round behind where you walk.
 * stick: [x right, y forward]; walk: that push on the floor, from toWorld. Backing up or a light touch leaves it be.
 */
export function follow(yaw, [mx, my], [x, z], dt) {
  const len = Math.hypot(mx, my)
  if (len < 0.3) return yaw
  const ahead = Math.min(1, Math.max(0, (my / len - 0.3) / 0.7)) // none when strafing or backing, so a held diagonal drifts, not circles
  const d = Math.atan2(-x, -z) - yaw // the camera sits opposite the way you walk
  return yaw + Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 0.9 * ahead * len))
}
