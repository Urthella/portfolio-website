import assert from "node:assert/strict"
import { test } from "node:test"

import { BODY, moveBody, rayBoxes } from "../../games-src/loopback/sim/collide.js"

const box = (x, y, z, w, h, d) => ({ min: [x, y, z], max: [x + w, y + h, z + d] })
const floor = box(-20, -1, -20, 40, 1, 40)

/** Run a body for `seconds` with a constant velocity request, gravity included. */
function fall(pos, vel, boxes, seconds) {
  let s = { p: [...pos], v: [...vel], grounded: false }
  for (let i = 0; i < seconds * 60; i++) {
    s.v[1] -= 22 / 60
    s = moveBody(s.p, s.v, 1 / 60, boxes, s.grounded)
  }
  return s
}

test("a body falls onto the floor and stands on it", () => {
  const s = fall([0, 3, 0], [0, 0, 0], [floor], 2)
  assert.ok(Math.abs(s.p[1]) < 1e-6, `y ${s.p[1]}`)
  assert.equal(s.grounded, true)
})

test("a wall stops a body, and a low step is climbed while a high one is not", () => {
  const wall = box(2, 0, -5, 1, 3, 10)
  let s = { p: [0, 0, 0], v: [4, 0, 0], grounded: true }
  for (let i = 0; i < 120; i++) s = moveBody(s.p, [4, -0.1, 0], 1 / 60, [floor, wall], true)
  assert.ok(Math.abs(s.p[0] - (2 - BODY.r)) < 1e-6, `x ${s.p[0]}`)

  const step = box(2, 0, -5, 3, 0.3, 10)
  s = { p: [0, 0, 0], grounded: true }
  for (let i = 0; i < 60; i++) s = moveBody(s.p, [3, -0.1, 0], 1 / 60, [floor, step], s.grounded)
  assert.ok(s.p[0] > 2.5 && Math.abs(s.p[1] - 0.3) < 1e-6, `climbed to ${s.p}`)

  const ledge = box(2, 0, -5, 3, 0.7, 10)
  s = { p: [0, 0, 0], grounded: true }
  for (let i = 0; i < 60; i++) s = moveBody(s.p, [3, -0.1, 0], 1 / 60, [floor, ledge], s.grounded)
  assert.ok(s.p[0] < 2 && s.p[1] < 0.01, `blocked at ${s.p}`)
})

test("a ray returns the nearest box it hits", () => {
  const near = box(3, 0, -1, 1, 2, 2)
  const far = box(6, 0, -1, 1, 2, 2)
  const hit = rayBoxes([0, 1, 0], [1, 0, 0], 20, [far, near])
  assert.equal(hit.box, near)
  assert.ok(Math.abs(hit.t - 3) < 1e-9)
  assert.equal(rayBoxes([0, 1, 0], [-1, 0, 0], 20, [far, near]), null)
})
