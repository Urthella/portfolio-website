// Light made solid: fresnel rim, crawling scanlines, a glitch that tears bands sideways.
import * as THREE from "three"
import { abs, clamp, cos, dot, float, floor, fract, mrt, normalView, output, positionLocal, positionViewDirection, positionWorld, pow, sin, smoothstep, step, uniform, uv, vec3 } from "three/tsl"

/** Glowing materials write themselves into the emissive target too, so bloom picks them up. */
export const glows = (m) => {
  m.mrtNode = mrt({ emissive: output })
  return m
}

/** colour: linear rgb, may exceed 1 so bloom catches it. Uniforms keep the old `.uniforms.x.value` shape.
 *  uCut: world height above which the figure is not drawn yet (or any more), with a bright seam at the cut. */
export function holoMaterial(color, opacity = 1) {
  const u = { uColor: uniform(new THREE.Color(...color)), uTime: uniform(0), uGlitch: uniform(0), uOpacity: uniform(opacity), uCut: uniform(1e3) }
  const t = u.uTime
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })
  const band = step(0.9, fract(sin(floor(positionLocal.y.mul(14).add(t.mul(23)))).mul(43758.5453)))
  m.positionNode = positionLocal.add(vec3(sin(t.mul(91)).mul(0.18), 0, cos(t.mul(77)).mul(0.12)).mul(band.mul(u.uGlitch)))
  const fres = pow(clamp(float(1).sub(abs(dot(normalView, positionViewDirection))), 0, 1), 2.2)
  const scan = sin(positionWorld.y.mul(110).sub(t.mul(7))).mul(0.35).add(0.65)
  const sweep = smoothstep(0, 0.08, abs(fract(positionWorld.y.mul(0.6).sub(t.mul(0.35))).sub(0.5)))
  const seam = float(1).sub(smoothstep(0, 0.07, abs(positionWorld.y.sub(u.uCut))))
  m.colorNode = u.uColor.mul(fres.mul(2.2).add(0.7).add(seam.mul(4)))
  m.opacityNode = fres.mul(0.95).add(0.14).mul(scan).mul(sweep.mul(0.45).add(0.55)).add(seam).mul(step(positionWorld.y, u.uCut)).mul(u.uOpacity)
  m.uniforms = u
  return glows(m)
}

export const HOLO = {
  echo: [0.35, 0.95, 1.4],
  proj: [0.55, 1.2, 1.8],
  phantom: [1.6, 0.85, 0.3],
}

/** Soft additive gradient for light shafts and vision cones: bright at the top/apex, gone at the far end. */
export function shaftMaterial(color, strength = 0.12) {
  const u = { uColor: uniform(new THREE.Color(color)), uStrength: uniform(strength), uTime: uniform(0) }
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })
  const edge = pow(clamp(abs(dot(normalView, positionViewDirection)), 0, 1), 1.5)
  const fall = pow(clamp(uv().y, 0, 1), 1.6)
  const dust = sin(positionWorld.y.mul(9).add(positionWorld.x.mul(3)).add(u.uTime.mul(0.7))).mul(0.15).add(0.85)
  m.colorNode = u.uColor
  m.opacityNode = edge.mul(fall).mul(u.uStrength).mul(dust)
  m.uniforms = u
  return m
}
