// Motes: dust, snow, embers. Instanced soft quads that drift inside a box and wrap, all on the GPU.
import * as THREE from "three"
import { cos, float, fract, instancedBufferAttribute, length, mix, mod, sin, smoothstep, step, uniform, uv, vec3 } from "three/tsl"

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

/**
 * Short-lived particles thrown from points: steam, drips, sparks. Each lives `life` seconds and is
 * reborn at its origin, so nothing runs on the CPU. vel: base velocity, spread: random velocity added,
 * gravity: m/s² down, grow: size multiplier at the end of a life, fadeIn/fadeOut: life fractions,
 * burst: seconds between bursts (0 = steady), each origin on its own beat.
 */
export function jets(origins, per, o = {}) {
  const { vel = [0, 1, 0], spread = 0.3, gravity = 0, life = 2, size = 0.1, grow = 1, color = 0xffffff, opacity = 0.6 } = o
  const { additive = true, fadeIn = 0.1, fadeOut = 0.4, burst = 0 } = o
  const n = origins.length * per
  const org = new Float32Array(n * 3)
  const rnd = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    org.set(origins[Math.floor(i / per)], i * 3)
    for (let k = 0; k < 4; k++) rnd[i * 4 + k] = Math.random()
  }
  const P = instancedBufferAttribute(new THREE.InstancedBufferAttribute(org, 3))
  const R = instancedBufferAttribute(new THREE.InstancedBufferAttribute(rnd, 4), "vec4")
  const t = uniform(0)
  const a = fract(t.div(life).add(R.x)) // how far through its life, 0..1
  const age = a.mul(life)
  const v = vec3(...vel).add(vec3(R.y, R.z, R.w).mul(2).sub(1).mul(spread))
  const m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true })
  m.positionNode = P.add(v.mul(age)).sub(vec3(0, age.mul(age).mul(gravity / 2), 0))
  m.sizeNode = float(size).mul(mix(1, grow, a)).mul(R.w.mul(0.6).add(0.7))
  m.colorNode = uniform(new THREE.Color(color))
  let env = smoothstep(0, fadeIn, a).mul(smoothstep(1, fadeOut, a))
  if (burst) env = env.mul(step(fract(t.sub(age).div(burst).add(fract(P.x.mul(7.13).add(P.z.mul(3.71))))), 0.08))
  m.opacityNode = smoothstep(0.5, 0.05, length(uv().sub(0.5))).mul(env).mul(opacity)
  const s = new THREE.Sprite(m)
  s.count = n
  s.frustumCulled = false
  s.tick = (time) => (t.value = time)
  return s
}
