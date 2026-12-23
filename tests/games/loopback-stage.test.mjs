// The crew's scenes: everyone who speaks in one is on stage, standing on the floor and not inside a crate.
import assert from "node:assert/strict"
import { test } from "node:test"

import { LEVELS } from "../../games-src/loopback/sim/levels.js"
import { MOOD, STAGE } from "../../games-src/loopback/story/stage.js"
import { LINES } from "../../games-src/loopback/story/text.js"

const CREW = new Set(["S", "B", "K", "L"])
const roomOf = (key) => LEVELS.find((l) => key.startsWith(l.id + "_"))

test("every crew line is staged, with its speakers in the scene", () => {
  for (const [key, lines] of Object.entries(LINES)) {
    const speak = new Set(lines.map((l) => l[0]).filter((w) => CREW.has(w)))
    if (!speak.size || !roomOf(key)) continue
    assert.ok(STAGE[key], `${key} has a crew voice and nobody on stage`)
    for (const w of speak) assert.ok(STAGE[key].some((f) => f.who === w), `${key}: ${w} speaks but is not there`)
  }
  for (const key of [...Object.keys(STAGE), ...Object.keys(MOOD)]) assert.ok(LINES[key], `no such line: ${key}`)
})

test("nobody on stage stands in a wall, a crate or thin air", () => {
  for (const [key, cast] of Object.entries(STAGE)) {
    const L = roomOf(key)
    for (const { who, path, y = 0 } of cast)
      for (let i = 0; i < Math.max(1, path.length - 1); i++) {
        const [a, b] = [path[i], path[i + 1] ?? path[i]]
        const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2))
        for (let k = 0; k <= n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n
          const z = a[1] + ((b[1] - a[1]) * k) / n
          const inside = L.solids.find((s) => x > s[0] - 0.2 && x < s[3] + 0.2 && z > s[2] - 0.2 && z < s[5] + 0.2 && s[4] > y + 0.3 && s[1] < y + 1.7)
          assert.ok(!inside, `${key}: ${who} walks into ${inside} at ${x.toFixed(1)}, ${z.toFixed(1)}`)
          const floor = L.solids.some((s) => x > s[0] && x < s[3] && z > s[2] && z < s[5] && Math.abs(s[4] - y) < 0.05)
          assert.ok(floor, `${key}: nothing under ${who} at ${x.toFixed(1)}, ${z.toFixed(1)}`)
        }
      }
  }
})
