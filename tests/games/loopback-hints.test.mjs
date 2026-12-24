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

test("the hint setting: early offers after two failures or 75 s, off never offers", () => {
  const early = hintClock("early")
  early.fail()
  assert.equal(early.tick(0.1, false), false)
  early.fail()
  assert.equal(early.tick(0.1, false), true)
  const slow = hintClock("early")
  for (let i = 0; i < 74; i++) assert.equal(slow.tick(1, false), false)
  assert.equal(slow.tick(1.1, false), true)
  const off = hintClock("off")
  for (let i = 0; i < 50; i++) off.fail()
  assert.equal(off.tick(10000, false), false)
})
