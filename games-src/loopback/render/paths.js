// Where each echo will walk: its recorded take as a dotted trail on the floor, bright for the stretch
// still to come in this loop and faint behind it, so a plan can be read at a glance. While a take is
// being recorded, the projection leaves its own trail.
import * as THREE from "three"
import { clamp, float, instancedBufferAttribute, length, mix, smoothstep, step, uniform, uv } from "three/tsl"

const EVERY = 5 // ticks between dots: twelve a second
const MAX = 3600 / EVERY // the longest take the sim allows is well under a minute
const ALIVE = new THREE.Color(0.25, 0.8, 1.1)
const LOST = new THREE.Color(1.1, 0.3, 0.25) // a paradoxed echo will not walk it this loop

function trail() {
  const data = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4) // x, y, z, tick
  data.setUsage(THREE.DynamicDrawUsage)
  const a = instancedBufferAttribute(data)
  const now = uniform(0)
  const tint = uniform(ALIVE.clone())
  const m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false })
  m.positionNode = a.xyz
  const ahead = step(now, a.w)
  const soon = clamp(float(1).sub(a.w.sub(now).div(240)), 0, 1) // the next four seconds read brightest
  m.sizeNode = mix(0.13, 0.24, ahead)
  m.colorNode = tint
  m.opacityNode = smoothstep(0.5, 0.1, length(uv().sub(0.5))).mul(mix(0.14, soon.mul(0.5).add(0.35), ahead))
  const s = new THREE.Sprite(m)
  s.count = 0
  s.frustumCulled = false
  s.visible = false
  return { s, data, now, tint, frames: null, built: 0 }
}

/** Fill a trail from frames ([x,y,z,...] per tick), appending to what is already there when the same take grows. */
function fill(t, frames) {
  if (t.frames !== frames) {
    t.frames = frames
    t.built = 0
  }
  const arr = t.data.array
  let n = Math.ceil(t.built / EVERY)
  for (let i = n * EVERY; i < frames.length && n < MAX; i += EVERY, n++) {
    const f = frames[i]
    arr.set([f[0], f[1] + 0.04, f[2], i], n * 4)
  }
  if (frames.length !== t.built) {
    t.built = frames.length
    t.s.count = n
    t.data.needsUpdate = true
  }
}

export function makePaths(scene) {
  const group = new THREE.Group()
  scene.add(group)
  const trails = []
  const at = (i) => {
    while (trails.length <= i) {
      const t = trail()
      trails.push(t)
      group.add(t.s)
    }
    return trails[i]
  }
  /** w: the world; draws every echo's take and, while recording, the take in progress. */
  function update(w) {
    const list = w.echoes.map((e) => ({ frames: e.frames, lost: !e.alive, now: w.loopT }))
    if (w.mode === "recording") list.push({ frames: w.take, lost: false, now: -1e9 }) // the take so far, evenly lit
    list.forEach((it, i) => {
      const t = at(i)
      fill(t, it.frames)
      t.now.value = it.now
      t.tint.value.copy(it.lost ? LOST : ALIVE)
      t.s.visible = t.s.count > 0
    })
    for (let i = list.length; i < trails.length; i++) trails[i].s.visible = false
  }
  return { group, update }
}
