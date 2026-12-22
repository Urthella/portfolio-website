// Every room must stay solvable: each is played through the real rules with a scripted route.
import assert from "node:assert/strict"
import { test } from "node:test"

import { LEVELS, levelById } from "../../games-src/loopback/sim/levels.js"
import { createWorld } from "../../games-src/loopback/sim/world.js"
import { LINES } from "../../games-src/loopback/story/text.js"
import { kinds, play } from "./loopback-bot.mjs"

const SOLUTIONS = {
  p1: [["go", 0, -5], ["jump", 0, -8], ["go", 0, -11.5], ["wait", 0.6], ["go", 0, -14.6], ["go", 0, -16]],
  p2: [["go", 0, -1], ["take"], ["go", -3.5, -4], ["take"], ["go", 3, -5.6], ["go", 3, -8.4], ["go", 0, -11], ["go", 0, -13.8]],
  c1a: [
    ["go", 0, -1], ["take"], ["go", -6, -8], ["take"],
    ["take"], ["go", 2.3, -8], ["jump", 3.3, -8], ["go", 3.3, -8], ["jump", 6.2, -8], ["go", 6.25, -8], ["take"],
    ["go", 0, -12], ["go", 0, -14.8], ["go", 0, -16],
  ],
  c1b: [
    ["go", 0, -1], ["take"], ["go", -3.5, -4], ["take"],
    ["take"], ["go", 0, -5.5], ["wait", 0.8], ["go", 0, -8.5], ["go", 3.5, -10], ["take"],
    ["go", 0, -5.5], ["wait", 0.8], ["go", 0, -11.5], ["go", 0, -15], ["go", 0, -21.8],
  ],
  c1c: [
    ["go", 0, -1], ["take"], ["wait", 2.6], ["go", -4, -5], ["take"],
    ["take"], ["go", -4.5, -13], ["take"],
    ["go", 4, -9], ["wait", 4.5], ["go", 4, -11.2], ["go", 0, -13], ["go", 0, -16.6], ["go", 0, -18],
  ],
  c1d: [
    ["go", 0, -1], ["take"], ["go", -5.5, -12], ["take"],
    ["go", 2.5, -5], ["wait", 4.2], ["go", 5.5, -10], ["act"], ["go", 5.5, -12.8], ["go", -2.5, -16.5], ["act"],
    ["wait", 0.8], ["go", 0, -18.8], ["go", 0, -20],
  ],
  c2a: [
    ["go", 0, -1], ["take"], ["go", -3.4, -8], ["wait", 3], ["go", 3.4, -16], ["take"],
    ["go", 0.5, -6.5], ["wait", 1.2], ["go", 1, -12], ["wait", 4.2], ["go", -1, -20], ["go", 0, -26],
  ],
  c2b: [
    ["go", 0, -1], ["take"], ["go", 0, -7.6], ["take"],
    ["wait", 1.2], ["go", -0.5, -6.8], ["go", -4, -12], ["go", -4, -17], ["go", -4, -19.8],
  ],
  c2c: [
    ["go", 0, -1], ["take"], ["go", 0, -7], ["go", -4, -12.5], ["take"],
    ["take"], ["wait", 0.25], ["go", 0, -7], ["go", -4, -12.5], ["wait", 0.6], ["take"],
    ["go", 0.9, -5.5], ["wait", 1.9], ["go", 0, -8.6], ["go", 0, -17.6], ["go", 0, -21], ["go", 0, -26],
  ],
  c2d: [
    ["go", 0, -1], ["take"], ["go", -3.25, -7.4], ["go", -3.25, -14], ["act"], ["go", -3.25, -7.4], ["go", 4.5, -5], ["act"], ["take"],
    ["take"], ["go", -4.5, -2], ["take"],
    ["go", 3, -10], ["wait", 5.5], ["go", 3, -18.8], ["go", 3, -20],
  ],
  c3a: [
    ["go", 0, -1], ["take"], ["go", -7, -6], ["take"],
    ["take"], ["go", 7, -6], ["take"],
    ["take"], ["go", 4, -10.8], ["wait", 4.8], ["go", 4, -12.5], ["wait", 4.2], ["go", 0, -12.5], ["take"],
    ["go", 0, -16], ["wait", 9], ["go", 0, -18.8], ["go", 0, -20],
  ],
  c3b: [
    ["go", 0, -1], ["take"], ["go", -6, -4], ["take"],
    ["take"], ["wait", 2.8], ["go", 0, -6.5], ["go", 0, -13.5], ["go", -6.5, -22], ["take"],
    ["wait", 3], ["go", 0, -6.5], ["go", 0, -13.5], ["go", 0, -20], ["go", 0, -24.6], ["go", 0, -26],
  ],
  c3c: [
    ["go", 0, -1], ["take"], ["go", -5.25, -8.4], ["go", -5.25, -13], ["act"], ["go", -5.25, -8.4], ["go", -1, -6], ["act"], ["take"],
    ["take"], ["go", 3.5, -9.3], ["wait", 3.4], ["go", 3.5, -11], ["wait", 3], ["go", 6.5, -11], ["act"], ["go", 6.5, -14.6], ["go", 5, -18.5], ["act"], ["take"],
    ["take"], ["go", -6.5, -3], ["take"],
    ["go", 0, -14], ["wait", 7], ["go", 0, -20.8], ["go", 0, -22],
  ],
  fin: [
    ["go", 0, -1], ["take"], ["go", -5.7, -10.9], ["jump", -5.7, -12.1], ["go", -5.7, -12.1], ["jump", -8.25, -14], ["go", -8.25, -14], ["take"],
    ["take"], ["go", 5.5, -12.3], ["wait", 4.4], ["go", 5.5, -14], ["wait", 4.2], ["go", 8.25, -14], ["take"],
    ["take"], ["go", -4.5, -10], ["go", -4.5, -19], ["go", 0, -21], ["take"],
    ["go", 0, -9.5], ["go", 0, -14],
  ],
}

for (const level of LEVELS) {
  test(`${level.id} can be solved`, () => {
    const w = createWorld(level)
    const ev = play(w, SOLUTIONS[level.id])
    const deaths = ev.filter((e) => e.type === "death" || e.type === "takeLost" || e.type === "paradox")
    assert.deepEqual(deaths, [], "no deaths, lost takes or paradoxes on the way")
    assert.ok(w.done, `never reached the exit; ended at ${w.player.p.map((x) => x.toFixed(2))}`)
  })
}

test("the finale has a second way out once the core is open", () => {
  const w = createWorld(levelById("fin"))
  const route = SOLUTIONS.fin.slice(0, -2)
  play(w, [...route, ["go", 7, 1], ["go", 7, 7]])
  assert.equal(w.done, "stay")
})

test("the port lab cannot be crossed without an echo", () => {
  const w = createWorld(levelById("p2"))
  play(w, [["go", -3.5, -4], ["go", 3, -5.6], ["go", 3, -8.4]], { maxSeconds: 4 })
  assert.ok(w.player.p[2] > -7, "the door shut before you got there")
})

test("one echo is not enough to cross the crossfire gates", () => {
  const w = createWorld(levelById("c2c"))
  const ev = play(w, [
    ["go", 0, -1], ["take"], ["go", 0, -7], ["go", -4, -12.5], ["take"],
    ["go", 0.9, -5.5], ["wait", 1.9], ["go", 0, -8.6], ["go", 0, -17.6], ["go", 0, -21], ["go", 0, -26],
  ])
  assert.ok(!w.done)
  assert.ok(kinds(ev).includes("death"))
})

test("every room has a hint in both languages and a spot for HALE to point at", () => {
  for (const level of LEVELS) {
    const [line] = LINES[`hint_${level.id}`] ?? []
    assert.ok(line?.[1] && line?.[2], `${level.id} has no hint`)
    assert.equal(level.hintAt?.length, 3, `${level.id} has no hintAt`)
  }
})
