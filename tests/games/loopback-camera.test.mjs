// The camera: it stays in the room, turns only as you turn it, and on touch swings behind where you walk.
import assert from "node:assert/strict"
import { test } from "node:test"

import { Vector3 } from "three"

import { follow, makeCamera } from "../../games-src/loopback/render/camera.js"
import { BODY, overlaps, rayBoxes } from "../../games-src/loopback/sim/collide.js"
import { LEVELS } from "../../games-src/loopback/sim/levels.js"
import { createWorld } from "../../games-src/loopback/sim/world.js"

const toWorld = (yaw, [x, y]) => [x * Math.cos(yaw) - y * Math.sin(yaw), -x * Math.sin(yaw) - y * Math.cos(yaw)]
const walk = (yaw, stick, seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) yaw = follow(yaw, stick, toWorld(yaw, stick), 1 / 60)
  return yaw
}

test("walking straight ahead keeps the camera where it is", () => {
  assert.ok(Math.abs(walk(0.7, [0, 1], 2) - 0.7) < 1e-9)
})

test("walking forward and to the right turns the camera to the right, gently", () => {
  const yaw = walk(0, [0.7, 0.7], 0.5)
  assert.ok(yaw < -0.05, `turned right: ${yaw}`)
  assert.ok(yaw > -Math.PI / 4, "not snapped round in half a second")
})

test("backing up or barely touching the stick does not spin the camera", () => {
  assert.equal(walk(0.3, [0.2, -0.9], 2), 0.3)
  assert.equal(walk(0.3, [0.15, 0.15], 2), 0.3)
})

test("strafing sideways leaves the camera be, so you can circle something", () => {
  assert.equal(walk(0.3, [1, 0], 2), 0.3)
})

/* ---------- the room camera: never in a wall, never thrown somewhere else ---------- */

const solid = (w) => [...w.statics, ...w.doors.map((d) => d.box), ...w.lifts.map((l) => l.box)]
const inside = (p, b) => [0, 1, 2].every((i) => p[i] > b.min[i] && p[i] < b.max[i])

/** Spots pressed into the walls, crates and corners of a room, where the camera has least space. */
function tightSpots(boxes, n) {
  const at = (i) => [...new Set(boxes.flatMap((b) => [b.min[i] - BODY.r, b.max[i] + BODY.r]))]
  const spots = []
  for (const x of at(0)) for (const z of at(2)) for (const y of new Set(boxes.map((b) => b.max[1]))) {
    const p = [x, y, z]
    if (boxes.some((b) => overlaps(p, b)) || !boxes.some((b) => overlaps([x, y - 0.02, z], b))) continue
    if (rayBoxes([x, y + 1.4, z], [0, 1, 0], 60, boxes)) spots.push(p) // not out on the roof
  }
  return spots.filter((_, i) => i % Math.ceil(spots.length / n) === 0)
}

test("the camera stays in the room with her, wherever she stands and looks", () => {
  for (const level of LEVELS) {
    const boxes = solid(createWorld(level))
    for (const p of tightSpots(boxes, 120)) {
      for (let k = 0; k < 12; k++) {
        const c = makeCamera(16 / 9)
        c.st.yaw = (k / 12) * Math.PI * 2
        for (let i = 0; i < 8; i++) c.update(p, 0.1, boxes)
        const q = c.cam.position.toArray()
        // it may peek past a crate's edge, but it must see her head or the shoulder on its side
        const sees = [0, 0.3].some((side) => {
          const to = [p[0] + Math.cos(c.st.yaw) * side, p[1] + 1.42, p[2] - Math.sin(c.st.yaw) * side]
          const d = q.map((v, i) => v - to[i])
          const len = Math.hypot(...d) || 1
          return !rayBoxes(to, d.map((v) => v / len), len, boxes)
        })
        const where = `${level.id}: she is at ${p}, yaw ${c.st.yaw.toFixed(2)}, camera at ${q.map((v) => v.toFixed(2))}`
        assert.ok(!boxes.some((b) => inside(q, b)), `inside a wall in ${where}`)
        assert.ok(sees, `behind a wall in ${where}`)
      }
    }
  }
})

test("turning on the spot turns the view by as much as you turned, even against a wall", () => {
  for (const level of LEVELS) {
    const boxes = solid(createWorld(level))
    for (const p of tightSpots(boxes, 12)) {
      const c = makeCamera(16 / 9)
      for (let i = 0; i < 30; i++) c.update(p, 1 / 30, boxes)
      const was = c.cam.getWorldDirection(new Vector3())
      const now = new Vector3()
      const step = 0.02
      for (let a = 0; a < Math.PI * 2; a += step) {
        c.st.yaw += step
        c.update(p, 1 / 60, boxes)
        const turned = c.cam.getWorldDirection(now).angleTo(was)
        assert.ok(turned < step + 0.03, `${level.id}: the view jumped ${turned.toFixed(2)} rad at ${p}, yaw ${c.st.yaw.toFixed(2)}`)
        was.copy(now)
      }
    }
  }
})
