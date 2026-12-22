import assert from "node:assert/strict"
import { test } from "node:test"

import * as THREE from "three"

import { mergeStatic } from "../../games-src/loopback/render/boxes.js"

test("static meshes sharing a material become one mesh in place; kept, moving-group and other-material meshes stay", () => {
  const group = new THREE.Group()
  const metal = new THREE.MeshStandardMaterial()
  const glass = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 })
  const box = (mat, x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat)
    m.position.set(x, 0, 0)
    group.add(m)
    return m
  }
  box(metal, 0)
  box(metal, 10)
  const kept = box(metal, 20)
  const pane = box(glass, 30)
  const sub = new THREE.Group()
  sub.add(new THREE.Mesh(new THREE.BoxGeometry(), metal))
  group.add(sub)

  mergeStatic(group, new Set([kept]))

  const merged = group.children.filter((c) => c.isMesh && c !== kept && c !== pane)
  assert.equal(merged.length, 1, "the two loose metal boxes merged")
  assert.ok(group.children.includes(kept) && group.children.includes(pane) && group.children.includes(sub))
  merged[0].geometry.computeBoundingBox()
  const bb = merged[0].geometry.boundingBox
  assert.deepEqual([bb.min.x, bb.max.x], [-0.5, 10.5], "each box kept its place")
  assert.equal(merged[0].material, metal)
})
