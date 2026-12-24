import assert from "node:assert/strict"
import { test } from "node:test"

import { autoPreset, makeCap, makeDrs, pixelRatio, PRESETS, resolve } from "../../games-src/loopback/gfx.js"

/** Run a DRS for `seconds` against a device whose frame time depends on k; returns the k it ends at. */
function run(drs, msAt, seconds, budget = 1000 / 60) {
  for (let t = 0; t < seconds; ) {
    const ms = msAt(drs.k)
    drs.frame(ms, budget, ms / 1000)
    t += ms / 1000
  }
  return drs.k
}

test("GPU-bound: dynamic resolution lowers k until frames fit the budget", () => {
  const drs = makeDrs()
  // 8 ms of CPU, plus GPU time that grows with the pixel count (k squared)
  const k = run(drs, (k) => 8 + 22 * k * k, 30)
  assert.ok(8 + 22 * k * k <= (1000 / 60) * 1.12, `k=${k} still over budget`)
  assert.ok(k > 0.55, `k=${k} went lower than it needed to`)
})

test("CPU-bound: fewer pixels do not help, so k goes back and holds", () => {
  const drs = makeDrs()
  const k = run(drs, () => 30, 10)
  assert.equal(k, 1)
  assert.ok(drs.settled)
})

test("a room that opens with a stall keeps its full resolution", () => {
  const drs = makeDrs()
  // measured on a Xiaomi 17T: shaders compile for a few frames, everything after them is on time
  const opening = [...Array(24).fill(16.7), 491, 133, 167, 67, 25, 25]
  let lowest = 1
  for (const ms of [...opening, ...Array(120).fill(16.7)]) {
    drs.frame(ms, 1000 / 60, ms / 1000)
    lowest = Math.min(lowest, drs.k)
  }
  assert.equal(lowest, 1)
})

test("with room to spare, k climbs back up", () => {
  const drs = makeDrs()
  run(drs, (k) => 8 + 40 * k * k, 10) // a heavy scene: fewer pixels
  assert.ok(drs.k < 0.8)
  const k = run(drs, () => 10, 30) // then a light one
  assert.equal(k, 1)
})

test("a phone screen draws to the detail's height, not its full density", () => {
  const f = resolve({ preset: "balanced" })
  // 915 x 412 CSS pixels at 2.625: balanced aims at 720 lines
  assert.equal(Math.round(412 * pixelRatio(f, 1, 2.625, 412)), 720)
  // never more pixels than the screen has
  assert.equal(pixelRatio(resolve({ preset: "ultra" }), 1, 2.625, 412), 2.625)
})

test("custom keeps the knobs it sets and takes the rest from balanced", () => {
  const f = resolve({ preset: "custom", custom: { shadows: 0, fps: 30 } })
  assert.equal(f.shadows, 0)
  assert.equal(f.fps, 30)
  assert.equal(f.bloom, PRESETS.balanced.bloom)
})

test("auto: phones start balanced, software renderers on battery, big GPUs on quality (the website)", () => {
  assert.equal(autoPreset("webgpu qualcomm adreno-7xx", true), "balanced")
  assert.equal(autoPreset("Google SwiftShader", false), "battery")
  assert.equal(autoPreset("ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU)", false), "quality")
})

test("frame cap: a 60 cap draws 60 a second on any refresh rate, 0 draws every frame", () => {
  const drawn = (hz, fps) => {
    const cap = makeCap()
    let n = 0
    for (let i = 0; i < hz * 10; i++) if (cap((i * 1000) / hz, fps)) n++
    return n / 10
  }
  for (const hz of [60, 75, 90, 100, 120, 144, 165]) assert.ok(Math.abs(drawn(hz, 60) - 60) <= 1, `${hz} Hz: ${drawn(hz, 60)}`)
  assert.equal(drawn(60, 30), 30)
  assert.equal(drawn(144, 0), 144)
})

/** Ten seconds on a screen of `hz`: draws per second, and the longest wait between two draws in screen refreshes. */
function capped(hz, fps) {
  const cap = makeCap()
  const drawn = []
  for (let i = 0; i < hz * 10; i++) if (cap((i * 1000) / hz, fps)) drawn.push(i)
  return { rate: drawn.length / 10, longest: Math.max(...drawn.slice(1).map((d, i) => d - drawn[i])) }
}

test("frame cap: a screen a hair off 60 or 120 Hz never drops a frame to stay on the cap", () => {
  for (const hz of [59.9, 60.2, 60.5]) assert.equal(capped(hz, 60).longest, 1, `${hz} Hz`)
  for (const hz of [119.8, 120.3]) assert.equal(capped(hz, 60).longest, 2, `${hz} Hz`)
})
