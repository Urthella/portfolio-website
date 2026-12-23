// Every room must stay solvable: each is played through the real rules with a scripted route.
import assert from "node:assert/strict"
import { test } from "node:test"

import { LEVELS, levelById } from "../../games-src/loopback/sim/levels.js"
import { createWorld, TICK } from "../../games-src/loopback/sim/world.js"
import { LINES } from "../../games-src/loopback/story/text.js"
import { kinds, play } from "./loopback-bot.mjs"
import { SOLUTIONS } from "./loopback-routes.mjs"

for (const level of LEVELS) {
  test(`${level.id} can be solved`, () => {
    const w = createWorld(level)
    const ev = play(w, SOLUTIONS[level.id])
    const deaths = ev.filter((e) => e.type === "death" || e.type === "takeLost" || e.type === "paradox")
    assert.deepEqual(deaths, [], "no deaths, lost takes or paradoxes on the way")
    assert.ok(w.done, `never reached the exit; ended at ${w.player.p.map((x) => x.toFixed(2))}`)
    // HALE's time is a goal for a replay: the scripted route proves it can be beaten, with room to spare
    const t = (ev.find((e) => e.type === "exit").tick + 1) * TICK
    assert.ok(t + 3 <= level.par, `solved in ${t.toFixed(1)} s, HALE's time is ${level.par} s`)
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

test("echoes alone cannot hold the observation deck's pressure door open long enough: it takes the cells", () => {
  const w = createWorld(levelById("c2f"))
  play(w, [
    ["go", 0, -1], ["take"], ["go", -4.5, -5], ["go", -3.1, -10], ["take"],
    ["take"], ["go", -4.5, -5], ["go", -2.9, -10], ["take"],
    ["go", 5.25, -4], ["go", 5.25, -16.5], ["wait", 6], ["go", 5.25, -19], ["go", 5.25, -20],
  ])
  assert.ok(!w.done)
})

test("a heavy plate shows one weight per body: two echoes on the galley plate are not two plates", () => {
  const w = createWorld(levelById("c1e"))
  play(w, [["go", 0, -1], ["take"], ["go", -2.5, -5], ["go", -4.5, -12], ["take"], ["wait", 4]])
  assert.equal(w.plates.find((p) => p.id === "h1").down, false, "one echo on a heavy plate is not enough")
})

test("every room has a hint in both languages and a spot for HALE to point at", () => {
  for (const level of LEVELS) {
    const [line] = LINES[`hint_${level.id}`] ?? []
    assert.ok(line?.[1] && line?.[2], `${level.id} has no hint`)
    assert.equal(level.hintAt?.length, 3, `${level.id} has no hintAt`)
  }
})
