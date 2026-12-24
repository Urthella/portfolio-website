// The lights every room shares: one set for the whole game. A new room moves and refills them instead of making its
// own, because the renderer compiles every shader again when the lights in a scene are different objects.
import * as THREE from "three"
import { dot, max, normalWorld, positionWorld, texture3D, uniform } from "three/tsl"

import { GRID } from "./bake.js"

const [GX, GY, GZ] = GRID
const volume3d = () => {
  const t = new THREE.Data3DTexture(new Uint16Array(GX * GY * GZ * 4), GX, GY, GZ)
  t.type = THREE.HalfFloatType
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

/** The baked light of a room (bake.js) as a light: every surface reads its own spot in the grid. */
class VolumeLight extends THREE.Light {
  constructor() {
    super(0xffffff, 1)
    this.light = volume3d()
    this.lean = volume3d()
    this.min = new THREE.Vector3()
    this.top = new THREE.Vector3(1, 1, 1)
    this.h = 1
  }
  /** packed: from pack(). */
  fill({ min, h, n, light, lean }) {
    this.min.set(...min)
    this.h = h
    this.top.set((n[0] - 0.5) / GX, (n[1] - 0.5) / GY, (n[2] - 0.5) / GZ)
    this.light.image.data.set(light)
    this.lean.image.data.set(lean)
    this.light.needsUpdate = this.lean.needsUpdate = true
  }
}

/** A bake as the GPU wants it: half floats, laid out in the full-size grid. Done ahead, so showing a room is only a copy. */
export function pack({ min, h, n: [nx, ny, nz], light, lean }) {
  const out = { min, h, n: [nx, ny, nz], light: new Uint16Array(GX * GY * GZ * 4), lean: new Uint16Array(GX * GY * GZ * 4) }
  const half = THREE.DataUtils.toHalfFloat
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx * 4; i++) {
        const from = i + 4 * nx * (j + ny * k)
        const to = i + 4 * GX * (j + GY * k)
        out.light[to] = half(light[from])
        out.lean[to] = half(lean[from])
      }
  return out
}

class VolumeLightNode extends THREE.AnalyticLightNode {
  static get type() {
    return "VolumeLightNode"
  }
  constructor(light = null) {
    super(light)
    this.uMin = uniform(new THREE.Vector3())
    this.uTop = uniform(new THREE.Vector3(1, 1, 1))
    this.uH = uniform(1)
  }
  update(frame) {
    super.update(frame)
    this.uMin.value.copy(this.light.min)
    this.uTop.value.copy(this.light.top)
    this.uH.value = this.light.h
  }
  setup(builder) {
    // a little off the surface, so a wall reads the air in front of it
    const cell = new THREE.Vector3(1 / GX, 1 / GY, 1 / GZ)
    const at = positionWorld.sub(this.uMin).div(this.uH).add(normalWorld.mul(0.6)).mul(uniform(cell))
    const uvw = at.clamp(uniform(cell.clone().multiplyScalar(0.5)), this.uTop)
    const lean = texture3D(this.light.lean, uvw).xyz
    const e = texture3D(this.light.light, uvw).rgb.mul(max(dot(lean, normalWorld).add(1), 0))
    builder.context.irradiance.addAssign(e.mul(this.colorNode))
  }
}
VolumeLight.registerNode(VolumeLightNode)

/** One of each, forever: the baked volume, a key that casts shadows, the port's glow, two spare points, the drone's beam. */
export function makeLights(scene) {
  const volume = new VolumeLight()
  const key = new THREE.SpotLight(0xffffff, 0, 40, 1, 0.8, 1.4)
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.03
  key.shadow.camera.near = 1.3 // what hangs from the ceiling beside it would throw shadows the size of the room
  const point = () => new THREE.PointLight(0xffffff, 0, 7, 2)
  const port = point()
  const fx = [point(), point()]
  const drone = new THREE.SpotLight(0xffa030, 0, 11, 0.6, 0.6, 1.5)
  scene.add(volume, key, key.target, port, ...fx, drone, drone.target)
  return {
    volume,
    key,
    port,
    fx,
    drone,
    /** mode: 0 no shadows, 1 characters only, 2 everything. */
    shadows(mode, quality) {
      const size = mode === 2 && ["high", "ultra"].includes(quality) ? 2048 : 1024
      if (key.castShadow === mode > 0 && key.shadow.mapSize.x === size) return
      key.castShadow = mode > 0
      key.shadow.mapSize.setScalar(size)
      key.shadow.map?.dispose()
      key.shadow.map = null
    },
    /** Everything out; the next room lights what it uses. */
    clear() {
      for (const l of [key, port, ...fx, drone]) l.intensity = 0
    },
  }
}
