// Defne's body is built by code at load: the mesher must give a closed outward surface, and the
// skin weights must be usable by the GPU.
import assert from "node:assert/strict"
import { test } from "node:test"

import { BONES, bodyGeometry, makeField, surfaceNets } from "../../games-src/loopback/render/body.js"

test("surface nets wrap a sphere: vertices on the surface, every face facing out", () => {
  const f = makeField([{ type: 1, bone: "hips", c: [0, 0, 0], r: [0.5, 0.5, 0.5], k: 0, region: 0 }])
  const { positions, indices } = surfaceNets(f, [-0.6, -0.6, -0.6], [0.6, 0.6, 0.6], 0.05)
  assert.ok(indices.length > 300, "made a mesh")
  for (let i = 0; i < positions.length; i += 3) {
    const r = Math.hypot(positions[i], positions[i + 1], positions[i + 2])
    assert.ok(Math.abs(r - 0.5) < 0.01, `vertex ${i / 3} at r=${r.toFixed(3)}`)
  }
  const v = (i) => [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [v(indices[t]), v(indices[t + 1]), v(indices[t + 2])]
    const u = b.map((x, k) => x - a[k])
    const w = c.map((x, k) => x - a[k])
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const centre = a.map((x, k) => (x + b[k] + c[k]) / 3)
    assert.ok(n[0] * centre[0] + n[1] * centre[1] + n[2] * centre[2] > 0, `face ${t / 3} faces inward`)
  }
})

test("the body is one skinned mesh: weights sum to one and point at real bones", () => {
  const t0 = performance.now()
  const g = bodyGeometry()
  const ms = performance.now() - t0
  const n = g.attributes.position.count
  assert.ok(n > 4000 && n < 60000, `${n} vertices`)
  assert.ok(ms < 3000, `built in ${ms.toFixed(0)} ms`)
  const si = g.attributes.skinIndex.array
  const sw = g.attributes.skinWeight.array
  for (let i = 0; i < n; i++) {
    let s = 0
    for (let k = 0; k < 4; k++) {
      s += sw[i * 4 + k]
      assert.ok(si[i * 4 + k] < BONES.length)
    }
    assert.ok(Math.abs(s - 1) < 1e-4, `vertex ${i} weights sum to ${s}`)
  }
  // feet stand on the ground, the neck reaches into the helmet
  g.computeBoundingBox()
  assert.ok(Math.abs(g.boundingBox.min.y) < 0.02, `lowest point ${g.boundingBox.min.y}`)
  assert.ok(g.boundingBox.max.y > 1.55, `highest point ${g.boundingBox.max.y}`)
})
