// The baked light has to behave like light: strongest under the lamp, shut out by furniture, and never dark behind a surface.
import assert from "node:assert/strict"
import { test } from "node:test"

import { bake, GRID, gridFor } from "../../games-src/loopback/render/bake.js"
import { LEVELS } from "../../games-src/loopback/sim/levels.js"

const room = { min: [-4, 0, -4], max: [4, 4, 4] }
const lamp = { at: [0, 3.9, 0], color: [1, 1, 1], power: 10, range: 12, down: true }
/** Irradiance at a point on a surface facing n. */
const at = (g, p, n) => {
  const c = p.map((v, i) => Math.max(0, Math.min(g.n[i] - 1, Math.floor((v - g.min[i]) / g.h))))
  const o = (c[0] + g.n[0] * (c[1] + g.n[1] * c[2])) * 4
  return g.light[o] * Math.max(0, 1 + n[0] * g.lean[o] + n[1] * g.lean[o + 1] + n[2] * g.lean[o + 2])
}
const UP = [0, 1, 0]

test("the floor is brightest under the lamp, and a floor beats a ceiling", () => {
  const g = bake({ zones: [room], solids: [], lamps: [lamp] })
  assert.ok(at(g, [0, 0.3, 0], UP) > 1.5 * at(g, [3.4, 0.3, 3.4], UP))
  assert.ok(at(g, [0, 0.3, 0], UP) > 2 * at(g, [2, 3.7, 2], [0, -1, 0]))
})

test("furniture casts shade, and the bounce keeps the shade from going black", () => {
  const table = { min: [1, 0.9, -1], max: [3, 1.1, 1] }
  const open = bake({ zones: [room], solids: [], lamps: [lamp] })
  const g = bake({ zones: [room], solids: [table], lamps: [lamp] })
  const under = at(g, [2, 0.3, 0], UP)
  assert.ok(under < 0.6 * at(open, [2, 0.3, 0], UP), "darker under the table")
  assert.ok(under > 0.02, "but not black")
})

test("a lamp in one space does not light the next one", () => {
  const next = { min: [-1, 0, 5], max: [1, 3, 8] }
  const g = bake({ zones: [room, next], solids: [], lamps: [lamp] })
  assert.ok(at(g, [0, 1, 6.5], UP) < 0.01 * at(g, [0, 0.3, 0], UP))
})

test("a surface against a solid still finds light in the cell behind it", () => {
  const wall = { min: [3, 0, -4], max: [4, 4, 4] }
  const g = bake({ zones: [room], solids: [wall], lamps: [lamp] })
  assert.ok(at(g, [3.2, 1.5, 0], [-1, 0, 0]) > 0)
})

test("every room fits the grid the GPU holds", () => {
  for (const L of LEVELS) {
    const B = L.bounds
    const g = gridFor([{ min: [B.x0, 0, B.z0 - 4.5], max: [B.x1, B.h, B.z1 + 4.5] }])
    g.n.forEach((v, i) => assert.ok(v <= GRID[i], `${L.id}: ${g.n}`))
  }
})
