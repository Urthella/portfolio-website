// Defne's body is built by code at load: the mesher must give a closed outward surface, and the
// skin weights must be usable by the GPU.
import assert from "node:assert/strict"
import { test } from "node:test"

import { BONES, bodyGeometry, makeField, surfaceNets } from "../../games-src/loopback/render/body.js"

test("surface nets wrap a sphere: vertices on the surface, every face facing out", () => {
  const f = makeField([{ type: 1, bone: "hips", c: [0, 0, 0], r: [0.5, 0.5, 0.5], k: 0 }])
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
  const g = bodyGeometry()
  const n = g.attributes.position.count
  assert.ok(n > 4000 && n < 60000, `${n} vertices`)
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

test("body and gear merge into one skinned mesh: every vertex has a bone, a weight of one and a known material", async () => {
  const { MAT, characterGeometry } = await import("../../games-src/loopback/render/gear.js")
  const ids = new Set(Object.values(MAT))
  const seen = new Set()
  for (const face of [false, true]) {
    const g = characterGeometry(0.017, face)
    const n = g.attributes.position.count
    const si = g.attributes.skinIndex.array
    const sw = g.attributes.skinWeight.array
    const mat = g.attributes.mat.array
    for (let i = 0; i < n; i++) {
      const s = sw[i * 4] + sw[i * 4 + 1] + sw[i * 4 + 2] + sw[i * 4 + 3]
      assert.ok(Math.abs(s - 1) < 1e-4, `vertex ${i} weights sum to ${s}`)
      assert.ok(si[i * 4] < BONES.length)
      assert.ok(ids.has(mat[i]), `vertex ${i} has material ${mat[i]}`)
      seen.add(mat[i])
    }
    // still standing on the floor; the helmet and its antenna on top
    g.computeBoundingBox()
    assert.ok(Math.abs(g.boundingBox.min.y) < 0.02, `lowest point ${g.boundingBox.min.y}`)
    assert.ok(g.boundingBox.max.y > 1.8 && g.boundingBox.max.y < 2, `highest point ${g.boundingBox.max.y}`)
  }
  assert.equal(seen.size, ids.size, "every finish is used")
})

test("at any pace the boots stay on her legs, the ankles bend no further than ankles do, and nothing sinks into the floor", async () => {
  const THREE = await import("three")
  const { characterGeometry } = await import("../../games-src/loopback/render/gear.js")
  const { animate, makeRig } = await import("../../games-src/loopback/render/rig.js")
  const g = characterGeometry(0.017)
  const rest = g.attributes.position
  const near = (y0, y1) => Array.from({ length: rest.count }, (_, i) => i).filter((i) => rest.getY(i) > y0 && rest.getY(i) < y1 && rest.getX(i) > 0.02 && rest.getX(i) < 0.18 && Math.abs(rest.getZ(i)) < 0.09)
  const cuff = near(0.25, 0.3) // the top of the left boot
  const sole = Array.from({ length: rest.count }, (_, i) => i).filter((i) => rest.getY(i) < 0.02)
  assert.ok(cuff.length > 50 && sole.length > 20)
  const v = new THREE.Vector3()
  const w = new THREE.Vector3()
  const posed = (rig, i) => rig.body.applyBoneTransform(i, v.fromBufferAttribute(rest, i)).applyMatrix4(rig.body.matrixWorld)
  for (const speed of [0, 1.1, 2.6, 4.2]) {
    const rig = makeRig(g, {})
    const p = [0, 0, 0]
    for (let i = 0; i < 180; i++) {
      p[2] += speed / 60
      animate(rig, { p: [...p], yaw: 0, grounded: true }, 1 / 60, i / 60)
      if (i < 60 || i % 3) continue
      rig.root.updateMatrixWorld(true)
      const { shinL, footL } = rig.bones
      const carry = shinL.matrixWorld.clone().multiply(rig.body.skeleton.boneInverses[rig.body.skeleton.bones.indexOf(shinL)])
      for (const c of cuff) {
        const off = posed(rig, c).distanceTo(w.fromBufferAttribute(rest, c).applyMatrix4(carry))
        assert.ok(off < 0.05, `at ${speed} m/s, frame ${i}: the boot is ${(off * 100).toFixed(0)} cm off the leg`)
      }
      const bend = shinL.getWorldQuaternion(new THREE.Quaternion()).angleTo(footL.getWorldQuaternion(new THREE.Quaternion()))
      assert.ok(bend < 1, `at ${speed} m/s, frame ${i}: ankle bent by ${bend.toFixed(2)}`)
      const low = Math.min(...sole.map((c) => posed(rig, c).y))
      assert.ok(low > -0.05, `at ${speed} m/s, frame ${i}: a sole ${(low * 100).toFixed(0)} cm under the floor`)
    }
  }
})
