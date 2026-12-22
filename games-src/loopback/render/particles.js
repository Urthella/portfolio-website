// Motes: dust, snow, embers. Instanced soft quads that drift inside a box and wrap, all on the GPU.
import * as THREE from "three"
import { cos, float, instancedBufferAttribute, length, mod, sin, smoothstep, uniform, uv, vec3 } from "three/tsl"

/**
 * n motes inside box {min:[x,y,z], max:[x,y,z]}. size uses the old PointsMaterial units.
 * fall: metres per second downwards (negative rises), sway: metres of side drift.
 * Returns the Sprite; call .tick(t) every frame.
 */
export function motes(n, box, { size = 0.05, color = 0xffffff, opacity = 0.6, fall = 0, sway = 0.15, additive = true } = {}) {
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = box.min[k] + Math.random() * (box.max[k] - box.min[k])
  const p = instancedBufferAttribute(new THREE.InstancedBufferAttribute(pos, 3))
  const t = uniform(0)
  const seed = sin(p.x.mul(12.9898).add(p.z.mul(78.233))).mul(43758.5453).fract()
  const h = box.max[1] - box.min[1]
  const y = mod(p.y.sub(box.min[1]).sub(t.mul(fall).mul(seed.mul(0.5).add(0.75))), h).add(box.min[1])
  const m = new THREE.PointsNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    sizeAttenuation: true,
  })
  m.positionNode = vec3(p.x.add(sin(t.mul(0.37).add(seed.mul(40))).mul(sway)), y, p.z.add(cos(t.mul(0.29).add(seed.mul(17))).mul(sway)))
  m.sizeNode = float(size).mul(seed.mul(0.8).add(0.6))
  m.colorNode = uniform(new THREE.Color(color))
  m.opacityNode = smoothstep(0.5, 0.05, length(uv().sub(0.5))).mul(opacity)
  const s = new THREE.Sprite(m)
  s.count = n
  s.frustumCulled = false
  s.tick = (time) => (t.value = time)
  return s
}
