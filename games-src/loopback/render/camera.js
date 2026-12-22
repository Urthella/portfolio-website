// Over-the-shoulder follow camera that never goes through a wall.
import * as THREE from "three"

import { rayBoxes } from "../sim/collide.js"

export function makeCamera(aspect) {
  const cam = new THREE.PerspectiveCamera(56, aspect, 0.05, 220)
  const st = {
    yaw: 0,
    pitch: 0.26,
    dist: 4.3,
    cur: 4.3,
    target: new THREE.Vector3(),
    shake: 0,
    fovKick: 0,
    snap: true,
    dip: 0, // landing spring: metres and m/s
    dipV: 0,
  }
  const look = new THREE.Vector3()

  /** focus: feet position [x,y,z]; boxes: everything solid right now. */
  function update(focus, dt, boxes) {
    const want = new THREE.Vector3(focus[0], focus[1] + 1.42, focus[2])
    if (st.snap) {
      st.target.copy(want)
      st.snap = false
    } else st.target.lerp(want, 1 - Math.exp(-dt * 12))
    const right = new THREE.Vector3(Math.cos(st.yaw), 0, -Math.sin(st.yaw))
    const origin = st.target.clone().addScaledVector(right, 0.42)
    // backed against a wall, the camera climbs and looks down rather than crowding her
    const reach = (pitch) => {
      const cp = Math.cos(pitch)
      const dir = [Math.sin(st.yaw) * cp, Math.sin(pitch), Math.cos(st.yaw) * cp]
      const hit = rayBoxes([origin.x, origin.y, origin.z], dir, st.dist + 0.3, boxes)
      return hit ? Math.max(0.35, hit.t - 0.3) : st.dist
    }
    let pitch = st.pitch
    let d = reach(pitch)
    if (d < st.dist * 0.75) {
      const p = Math.min(1.1, st.pitch + 0.3)
      const dd = reach(p)
      if (dd > d + 0.4) {
        pitch = p
        d = dd
      }
    }
    st.lift = (st.lift ?? 0) + (pitch - st.pitch - (st.lift ?? 0)) * Math.min(1, dt * 4)
    const cp = Math.cos(st.pitch + st.lift)
    const dir = [Math.sin(st.yaw) * cp, Math.sin(st.pitch + st.lift), Math.cos(st.yaw) * cp]
    d = Math.min(d, reach(st.pitch + st.lift))
    st.cur = d < st.cur ? d : st.cur + (d - st.cur) * Math.min(1, dt * 3)
    cam.position.set(origin.x + dir[0] * st.cur, origin.y + dir[1] * st.cur, origin.z + dir[2] * st.cur)
    look.copy(origin)
    st.dipV += (-120 * st.dip - 13 * st.dipV) * dt
    st.dip += st.dipV * dt
    cam.position.y += st.dip
    look.y += st.dip * 0.6
    if (st.shake > 0) {
      st.shake = Math.max(0, st.shake - dt * 2.5)
      const s = st.shake * st.shake * 0.08
      cam.position.x += (Math.random() - 0.5) * s
      cam.position.y += (Math.random() - 0.5) * s
    }
    cam.lookAt(look)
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
