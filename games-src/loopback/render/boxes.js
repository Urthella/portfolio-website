// Many boxes, one geometry: UVs are world metres / 2, so a texture never stretches across a wall.
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

// each face: normal axis, sign, and how u/v map to world axes
const FACES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
]

/** boxes: [{ min, max }] -> one BufferGeometry. scale: metres per texture repeat. */
export function boxesGeometry(boxes, scale = 2) {
  const pos = []
  const nrm = []
  const uv = []
  const idx = []
  for (const b of boxes) {
    const c = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2]
    const h = [(b.max[0] - b.min[0]) / 2, (b.max[1] - b.min[1]) / 2, (b.max[2] - b.min[2]) / 2]
    for (const f of FACES) {
      const base = pos.length / 3
      const center = c.map((x, i) => x + f.n[i] * h[i])
      const su = f.u.map((x, i) => x * h[i])
      const sv = f.v.map((x, i) => x * h[i])
      for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = center.map((x, i) => x + su[i] * a + sv[i] * d)
        pos.push(...p)
        nrm.push(...f.n)
        uv.push((p[0] * f.u[0] + p[1] * f.u[1] + p[2] * f.u[2]) / scale, (p[0] * f.v[0] + p[1] * f.v[1] + p[2] * f.v[2]) / scale)
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3))
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}

export const toBox = (a) => ({ min: [a[0], a[1], a[2]], max: [a[3], a[4], a[5]] })
export const boxOf = (x0, y0, z0, x1, y1, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1] })

/** The renderer pays per object, not per triangle: static dressing that shares a material becomes one mesh.
 *  Only direct children of the room that never move: opaque standard materials, or additive ones that
 *  don't write depth (their order doesn't matter). keep: meshes the room still moves or re-materials. */
export function mergeStatic(group, keep) {
  const buckets = new Map()
  for (const m of group.children) {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.visible || m.renderOrder || keep.has(m)) continue
    const mat = m.material
    const additive = mat.transparent && mat.blending === THREE.AdditiveBlending && !mat.depthWrite
    if (!(additive || (mat.isMeshStandardMaterial && !mat.transparent))) continue
    const k = `${mat.uuid}|${m.castShadow}|${m.receiveShadow}|${Object.keys(m.geometry.attributes).sort()}`
    if (!buckets.has(k)) buckets.set(k, [])
    buckets.get(k).push(m)
  }
  for (const list of buckets.values()) {
    if (list.length < 2) continue
    const geos = list.map((m) => {
      m.updateMatrix()
      return (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix)
    })
    const merged = new THREE.Mesh(mergeGeometries(geos), list[0].material)
    merged.castShadow = list[0].castShadow
    merged.receiveShadow = list[0].receiveShadow
    group.remove(...list)
    group.add(merged)
  }
}
