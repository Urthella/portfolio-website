// Look input: what reaches the camera is what the hand did, not what the browser glitched.
import assert from "node:assert/strict"
import { test } from "node:test"

import { makeInput } from "../../games-src/loopback/input.js"

const on = {}
const canvas = { addEventListener: (type, fn) => (on[type] = fn) }
globalThis.addEventListener = (type, fn) => (on[type] = fn)
globalThis.document = { pointerLockElement: canvas }
const input = makeInput(canvas, { sensitivity: 1, invertY: false })

test("the mouse turns the camera by what it moved", () => {
  on.mousemove({ movementX: 40, movementY: -12 })
  on.mousemove({ movementX: 25, movementY: 0 })
  const f = input.frame()
  assert.deepEqual([f.lookX, f.lookY], [65, -12])
})

test("a jump of hundreds of pixels in one mouse event is the browser's glitch, not a turn", () => {
  on.mousemove({ movementX: 10, movementY: 0 })
  on.mousemove({ movementX: -912, movementY: 3 })
  on.mousemove({ movementX: 4, movementY: 640 })
  const f = input.frame()
  assert.deepEqual([f.lookX, f.lookY], [10, 0])
})
