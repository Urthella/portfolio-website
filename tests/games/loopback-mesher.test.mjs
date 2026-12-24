// The room modeller's parts must face outward: a flipped face is a hole in the model.
import assert from "node:assert/strict"
import { test } from "node:test"

import * as THREE from "three"

import { Mesher } from "../../games-src/loopback/render/mesher.js"

const flipped = (m) => {
  const g = m.build()
  const p = g.attributes.position
  const n = g.attributes.normal
  const v = (a, i) => new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i))
  let bad = 0
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => g.index.getX(i + k))
    const face = v(p, b).sub(v(p, a)).cross(v(p, c).sub(v(p, a)))
    if (face.length() < 1e-9) continue
    if (face.dot(v(n, a).add(v(n, b)).add(v(n, c))) <= 0) bad++
  }
  return bad
}

const PARTS = {
  box: (m) => m.box("steel", 0, 0, 0, 1, 2, 0.5),
  "box without a bevel": (m) => m.box("steel", 0, 0, 0, 1, 2, 0.5, 0),
  cylinder: (m) => m.cyl("steel", 0, 0, 0, 0.3, 1),
  "cylinder along x": (m) => m.cyl("steel", 0, 0, 0, 0.3, 1, "x"),
  "cylinder along z": (m) => m.cyl("steel", 0, 0, 0, 0.3, 1, "z"),
  ring: (m) => m.ring("steel", 0, 0, 0, 0.5, 0.05),
  tube: (m) => m.tube("steel", [[0, 0, 0], [0, 1, 0], [1, 1, 0]], 0.05),
}
for (const [name, fn] of Object.entries(PARTS))
  test(`a ${name} faces outward, turned or not`, () => {
    const m = new Mesher(() => 0.5)
    fn(m)
    m.at(3, 1, -2, 0.7, () => fn(m), 0.3)
    assert.equal(flipped(m), 0)
  })

test("a cylinder lies along its axis, starting at its point", () => {
  for (const [axis, i] of [["x", 0], ["y", 1], ["z", 2]]) {
    const m = new Mesher(() => 0.5)
    m.cyl("steel", 1, 1, 1, 0.2, 3, axis)
    const g = m.build()
    g.computeBoundingBox()
    assert.ok(Math.abs(g.boundingBox.min.getComponent(i) - 1) < 1e-6 && Math.abs(g.boundingBox.max.getComponent(i) - 4) < 1e-6, `${axis}: ${JSON.stringify(g.boundingBox)}`)
  }
})

test("every kind of furniture has a model that stays inside what blocks the way", async () => {
  globalThis.document ??= { createElement: () => ({ getContext: () => ({}) }) }
  const { furniture, MODELLED } = await import("../../games-src/loopback/render/props.js")
  const { KINDS } = await import("../../games-src/loopback/sim/furniture.js")
  assert.deepEqual([...MODELLED].sort(), Object.keys(KINDS).sort())
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const report = []
  const bad = []
  for (const kind of MODELLED) {
    const [w, d, h] = KINDS[kind]
    const m = new Mesher(rnd)
    m.skin = { body: "white", accent: "teal", soft: "blanket", tank: "navy", glow: 0x7fd4ff, beam: 0x50ff70 }
    furniture(m, [{ kind, at: [0, 0, 0], yaw: 0 }])
    const n = flipped(m)
    const g = m.build()
    g.computeBoundingBox()
    const b = g.boundingBox
    // a body stands 0.3 m from a solid, so handles and cables may stick out a hand's width; nothing may hang below the floor
    const over = Math.max(-w / 2 - b.min.x, b.max.x - w / 2, -d / 2 - b.min.z, b.max.z - d / 2)
    report.push(`${kind}: ${g.index.count / 3} tris, over ${over.toFixed(2)}, top ${(b.max.y - h).toFixed(2)}, below ${b.min.y.toFixed(2)}, flipped ${n}`)
    if (over > 0.1 || b.min.y < -0.03 || n) bad.push(report.at(-1))
  }
  if (process.env.REPORT) console.log(report.join("\n"))
  assert.deepEqual(bad, [])
})
