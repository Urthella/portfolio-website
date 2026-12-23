// Furniture may not get in the way: of what a room needs, or of its puzzle (nothing low enough to climb near a curtain or a ledge).
import assert from "node:assert/strict"
import { test } from "node:test"

import { KINDS } from "../../games-src/loopback/sim/furniture.js"
import { LEVELS } from "../../games-src/loopback/sim/levels.js"

const JUMP = 1.15
/** Gap between two boxes on the floor plan. */
const gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[3], b[0] - a[3]), Math.max(0, a[2] - b[5], b[2] - a[5]))
const spot = (p, r = 0) => [p[0] - r, p[1], p[2] - r, p[0] + r, p[1], p[2] + r]
const sameFloor = (s, y) => s[1] < y + 1.7 && s[4] > y + 0.05

for (const L of LEVELS) {
  test(`${L.id}: furniture keeps clear of everything the room needs`, () => {
    const pieces = L.solids.filter((s) => s[6] === "prop")
    const others = L.solids.filter((s) => s[6] !== "prop")
    assert.equal(pieces.length, L.props.length)
    const needs = [
      ["the spawn", spot(L.spawn), 1],
      ...(L.id === "p1" ? [] : [["the way in", [-0.5, 0, L.spawn[2], 0.5, 0, L.bounds.z1], 0.4]]),
      ...(L.port ? [["the port", spot(L.port), 1.4]] : []),
      ...L.plates.map((p) => [`plate ${p.id}`, spot(p.at, (p.size ?? (p.need > 1 ? 1.8 : 1.2)) / 2), 0.4]),
      ...(L.cells ?? []).map((c) => [`cell ${c.id}`, spot(c.at), 0.8]),
      ...(L.sockets ?? []).map((c) => [`socket ${c.id}`, spot(c.at), 0.8]),
      ...L.terminals.map((c) => [`terminal ${c.id}`, spot(c.at), 0.8]),
      ...(L.lights ?? []).map((c) => [`light ${c.id}`, spot(c.at), 0.5]),
      ...L.lifts.map((l) => [`lift ${l.id}`, l.box, 0.7]),
      ...L.doors.map((d) => [`door ${d.id}`, d.box, 1]),
      ...(L.exits?.map((e) => e.box) ?? [L.exit]).map((b) => ["the exit", b, 0.9]),
    ]
    pieces.forEach((s, i) => {
      const name = `${L.props[i].kind} at ${L.props[i].at.map((v) => v.toFixed(1))}`
      const hit = [...others, ...pieces.slice(0, i)].find((o) => gap(s, o) <= 0 && s[1] < o[4] - 1e-6 && s[4] > o[1] + 1e-6 && s[0] < o[3] - 1e-6 && s[3] > o[0] + 1e-6 && s[2] < o[5] - 1e-6 && s[5] > o[2] + 1e-6)
      assert.ok(!hit, `${name} is inside ${hit}`)
      for (const [what, b, min] of needs) {
        const y = b[1]
        if (sameFloor(s, y)) assert.ok(gap(s, b) >= min - 1e-6, `${name} is ${gap(s, b).toFixed(2)} m from ${what}`)
      }
      if (s[4] - s[1] > JUMP + 0.1) return
      // climbable: from its top a jump reaches this high
      for (const l of L.lasers) {
        const beam = [Math.min(l.from[0], l.to[0]), 0, Math.min(l.from[2], l.to[2]), Math.max(l.from[0], l.to[0]), 0, Math.max(l.from[2], l.to[2])]
        assert.ok(gap(s, beam) >= 2.7, `${name} is a step over curtain ${l.group}`)
      }
      for (const o of others) {
        const rise = o[4] - s[4]
        if (o[4] - s[1] > JUMP && rise <= JUMP && o[6] !== "wall") assert.ok(gap(s, o) >= 2, `${name} is a step up to ${o}`)
      }
    })
  })
}

test("every kind of furniture is used", () => {
  const used = new Set(LEVELS.flatMap((L) => L.props.map((p) => p.kind)))
  assert.deepEqual(Object.keys(KINDS).filter((k) => !used.has(k)), [])
})
