// The forty-one lights: one memory per crew member, hidden in the rooms. Each must be reachable.
import assert from "node:assert/strict"
import { test } from "node:test"

import { LEVELS } from "../../games-src/loopback/sim/levels.js"
import { createWorld } from "../../games-src/loopback/sim/world.js"
import { CREW } from "../../games-src/loopback/story/text.js"
import { play } from "./loopback-bot.mjs"

// The puzzle's gates (doors, curtains, drones) are taken out, so a route only proves the spot can be
// walked, climbed or ridden to; the room's own solution already proves the gates can be passed.
// shortcut: a light near a drone is proven reachable, not reachable unseen; play-test those.
const open = (level) => ({ ...level, doors: [], lasers: [], drones: [] })
// Lights behind a curtain no living body survives: their routes run in the real room, as a projection.
const REAL = new Set([22, 24, 32])

const ROUTES = {
  1: [["go", 1.4, 0.3], ["go", 1.4, 3.8], ["go", 0, 3.8]],
  2: [["go", -3.5, -4.8], ["jump", -3.5, -6.3], ["go", -3.5, -6.3]],
  3: [["go", 3, -5.5], ["go", 3, -8.5], ["go", -5, -11]],
  4: [["go", -5.2, -6.2]],
  5: [["go", 2.3, -8], ["jump", 3.3, -8], ["go", 3.3, -8], ["jump", 6.2, -8], ["go", 7.5, -9.1]],
  6: [["go", -7.3, 4.3]],
  7: [["go", 0, -6], ["go", 0, -8], ["go", -4.3, -12.3]],
  8: [["go", 0, -6], ["go", 0, -14], ["go", -4.3, -19.3]],
  37: [["go", 0, -5.2], ["jump", 0, -7.2], ["go", 0, -8.5]],
  9: [["go", 5, -12], ["go", 5, -15.2], ["jump", 6.6, -15.2], ["go", 6.6, -15.2]],
  10: [["go", -5, -5], ["jump", -6.6, -5], ["go", -6.6, -5]],
  11: [["go", 0, -1], ["take"], ["wait", 2.6], ["go", -4, -5], ["take"], ["go", 4, -9], ["wait", 4.5], ["go", 4, -11.2], ["go", 6.3, -15.3]],
  12: [["go", 0, -1], ["take"], ["go", -5.5, -12], ["take"], ["go", 2.5, -5], ["wait", 4.2], ["go", 4.5, -5], ["go", 6.3, -3.7]],
  13: [["go", 0.5, -8], ["go", 6, -7.5]],
  39: [["go", -5.5, -7.5], ["go", -5.5, -10], ["go", -7.3, -14.2]],
  14: [["go", 2.6, -12.5], ["jump", 3.7, -12.5], ["go", 3.7, -12.5], ["jump", 5.2, -12.5], ["go", 7.5, -14.4]],
  15: [["go", 3.4, -12]],
  16: [["go", 2, -17.5], ["go", 2, -23.2], ["go", 3.4, -23.2]],
  38: [["go", 4.4, -2.6], ["jump", 4.4, -4.3], ["go", 4.4, -4.3]],
  17: [["go", -2, -12], ["go", -2, -18.6], ["go", -4.4, -18.6]],
  18: [["go", 0, -5], ["go", 0, -7.5], ["go", -5.3, -9]],
  19: [["go", 0, -5], ["go", 0, -7.5], ["go", -1.5, -12], ["go", -1.5, -17.4]],
  20: [["go", 0, -7], ["go", 0, -9], ["go", 5.3, -16.3]],
  21: [["go", 0, -7], ["go", 0, -18], ["go", -5.3, -23.3]],
  22: [["go", 0, -1], ["take"], ["go", -3.25, -7.4], ["go", -3.25, -9], ["go", -5.3, -17.3]],
  23: [["go", 3, -10], ["go", 5.3, -17.3]],
  24: [["go", 0, -1], ["take"], ["go", 5.35, 0.3], ["go", 5.35, 2.5], ["go", 6.4, 4.4]],
  25: [["go", -4.5, -5], ["go", -4.5, -7.5], ["go", -6.3, -17.3]],
  26: [["go", 0, -10], ["go", 0, -12.5]],
  27: [["go", 0, -1], ["take"], ["go", 4, -10.8], ["wait", 4.8], ["go", 4, -12.5], ["wait", 4.2], ["go", -2.4, -11.6]],
  28: [["go", 0, -1], ["take"], ["go", -6, -4], ["take"], ["wait", 2.8], ["go", 0, -6.5], ["go", 0, -13.5], ["go", -7.3, -13.6]],
  29: [["go", 0, -1], ["take"], ["go", -6, -4], ["take"], ["wait", 2.8], ["go", 0, -6.5], ["go", 0, -13.5], ["go", 7.3, -23.3]],
  30: [["go", -6.4, -8], ["go", -6.4, -11], ["go", -7.3, -19.3]],
  31: [["go", 0, -1], ["take"], ["go", 5.5, -2], ["act"], ["go", -5, -5], ["act"], ["take"], ["take"], ["go", 0, -11], ["wait", 8], ["go", 0, -13], ["go", -7.3, -19.3]],
  32: [["go", 0, -1], ["take"], ["go", -5.25, -8.4], ["go", -5.25, -10], ["go", -7.3, -14.2]],
  33: [["go", 0, -1], ["take"], ["go", 3.5, -9.3], ["wait", 3.4], ["go", 3.5, -11], ["wait", 3], ["go", 6.5, -11], ["go", 7.4, -13.4]],
  40: [
    ["go", 0, -1], ["take"], ["wait", 6], ["go", -6.2, -3], ["take"], ["take"], ["wait", 6], ["go", -5.8, -3], ["take"],
    ["go", 5, -13], ["go", 5, -15], ["wait", 7], ["go", 6.8, -15], ["go", 8.4, -12.6],
  ],
  34: [["go", -8.3, -21.3]],
  35: [["go", -5.7, -10.9], ["jump", -5.7, -12.1], ["go", -5.7, -12.1], ["jump", -8.25, -14], ["go", -8.25, -14], ["go", -9.4, -16.4]],
  36: [["go", 0, -1], ["take"], ["go", 5.5, -12.3], ["wait", 4.4], ["go", 5.5, -14], ["wait", 4.2], ["go", 8.25, -14], ["go", 9.4, -16.4]],
  41: [["go", -4.5, -10], ["go", -4.5, -19], ["go", 0, -23.3]],
}

const all = LEVELS.flatMap((level) => (level.lights ?? []).map((l) => ({ ...l, level })))

test("forty-one lights, one per crew member, each with a name, a role and a memory in both languages", () => {
  assert.deepEqual(all.map((l) => l.id).sort((a, b) => a - b), Array.from({ length: 41 }, (_, i) => i + 1))
  for (let n = 1; n <= 41; n++) {
    const c = CREW[n]
    assert.ok(c?.name, `crew ${n} has a name`)
    for (const k of ["role", "memory"]) for (const lang of ["en", "tr"]) assert.ok(c[k]?.[lang], `crew ${n} has a ${k} in ${lang}`)
  }
})

for (const l of all) {
  test(`light ${l.id} in ${l.level.id} can be reached`, () => {
    const w = createWorld(REAL.has(l.id) ? l.level : open(l.level))
    const ev = play(w, ROUTES[l.id])
    assert.ok(!ev.some((e) => e.type === "death" || e.type === "takeLost"), "nobody died on the way")
    const me = w.mode === "recording" ? w.proj : w.player
    assert.ok(ev.some((e) => e.type === "light" && e.id === l.id), `never reached it; ended at ${me.p.map((x) => x.toFixed(2))}`)
  })
}
