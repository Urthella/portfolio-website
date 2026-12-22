import assert from "node:assert/strict"
import { test } from "node:test"

import { hintClock } from "../../games-src/loopback/story/hints.js"

test("HALE offers a hint after three failures, then waits for three more", () => {
  const h = hintClock()
  h.fail()
  h.fail()
  assert.equal(h.tick(0.1, false), false)
  h.fail()
  assert.equal(h.tick(0.1, false), true)
  assert.equal(h.tick(0.1, false), false, "once per streak")
  h.fail()
  h.fail()
  assert.equal(h.tick(0.1, false), false)
  h.fail()
  assert.equal(h.tick(0.1, false), true)
})

test("a long time stuck in a room earns a hint too, but never over the story talking", () => {
  const h = hintClock()
  for (let i = 0; i < 149; i++) assert.equal(h.tick(1, false), false)
  assert.equal(h.tick(1, true), false, "the story is talking: wait")
  assert.equal(h.tick(0.1, false), true)
  assert.equal(h.tick(1, false), false)
})
