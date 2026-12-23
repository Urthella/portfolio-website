// Light made solid: fresnel rim, crawling scanlines, a glitch that tears bands sideways.
import * as THREE from "three"
import { abs, attribute, clamp, cos, dot, float, floor, fract, length, max, mrt, normalView, output, positionGeometry, positionLocal, positionViewDirection, positionWorld, pow, sin, smoothstep, step, uniform, uv, vec2, vec3, vec4 } from "three/tsl"

import { MAT } from "./gear.js"
import { EYE } from "./head.js"

/** Glowing materials write themselves into the emissive target too, so bloom picks them up. */
export const glows = (m) => {
  m.mrtNode = mrt({ emissive: output })
  return m
}

/** colour: linear rgb, may exceed 1 so bloom catches it. Uniforms keep the old `.uniforms.x.value` shape.
 *  uCut: world height above which the figure is not drawn yet (or any more), with a bright seam at the cut.
 *  solid: a figure of tinted glass instead: only its nearest surface shows, modelled by a soft light from above, so
 *  a face reads in a bright room too. It needs its depth drawn first (depthOnly) and gear.js material ids. */
export function holoMaterial(color, opacity = 1, solid = false) {
  const u = { uColor: uniform(new THREE.Color(...color)), uTime: uniform(0), uGlitch: uniform(0), uOpacity: uniform(opacity), uCut: uniform(1e3) }
  const t = u.uTime
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending, side: solid ? THREE.FrontSide : THREE.DoubleSide, forceSinglePass: true, fog: false }) // additive: order does not matter, so one pass, not three's back-then-front two
  const band = step(0.9, fract(sin(floor(positionLocal.y.mul(14).add(t.mul(23)))).mul(43758.5453)))
  m.positionNode = positionLocal.add(vec3(sin(t.mul(91)).mul(0.18), 0, cos(t.mul(77)).mul(0.12)).mul(band.mul(u.uGlitch)))
  const fres = pow(clamp(float(1).sub(abs(dot(normalView, positionViewDirection))), 0, 1), 2.2)
  const scan = sin(positionWorld.y.mul(110).sub(t.mul(7))).mul(0.35).add(0.65)
  const sweep = smoothstep(0, 0.08, abs(fract(positionWorld.y.mul(0.6).sub(t.mul(0.35))).sub(0.5)))
  const seam = float(1).sub(smoothstep(0, 0.07, abs(positionWorld.y.sub(u.uCut))))
  if (solid) {
    const id = attribute("mat", "float")
    const is = (k) => float(1).sub(step(0.5, abs(id.sub(k))))
    // hair darker, eyes lighter with a dark iris, brows and the line of the mouth: enough to know a face by
    const g = positionGeometry
    const ax = abs(g.x)
    const iris = smoothstep(0.0084, 0.007, length(vec2(ax.sub(EYE.x), g.y.sub(EYE.y))))
    const ink = max(smoothstep(0.0042, 0.0022, abs(g.y.sub(1.6795))).mul(step(0.013, ax)).mul(step(ax, 0.045)), smoothstep(0.003, 0.0012, abs(g.y.sub(1.5945))).mul(step(ax, 0.017))).mul(step(0.045, g.z)).mul(is(MAT.skin))
    const tone = float(1).sub(is(MAT.hair).mul(0.7)).add(is(MAT.eye).mul(float(0.9).sub(iris.mul(1.7)))).sub(ink.mul(0.6))
    const form = dot(normalView, vec3(-0.45, 0.65, 0.61)).mul(0.5).add(0.5).pow(2).mul(attribute("ao", "float"))
    const rim = fres.mul(1.1).add(seam.mul(4))
    const lines = scan.mul(0.22).add(0.78)
    m.colorNode = u.uColor.mul(form.mul(0.46).add(0.03).mul(tone).mul(lines).add(rim))
    m.opacityNode = fres.mul(0.12).add(0.87).mul(lines).add(seam).mul(step(positionWorld.y, u.uCut)).mul(u.uOpacity).min(1)
    m.uniforms = u
    m.mrtNode = mrt({ emissive: vec4(u.uColor.mul(rim.add(0.08)), 1) })
    return m
  }
  m.colorNode = u.uColor.mul(fres.mul(2.2).add(0.7).add(seam.mul(4)))
  m.opacityNode = fres.mul(0.95).add(0.14).mul(scan).mul(sweep.mul(0.45).add(0.55)).add(seam).mul(step(positionWorld.y, u.uCut)).mul(u.uOpacity)
  m.uniforms = u
  return glows(m)
}

/** Fills only the depth buffer, for a solid hologram drawn over it. */
export const depthOnly = () => new THREE.MeshBasicNodeMaterial({ colorWrite: false, transparent: true, depthWrite: true })

export const HOLO = {
  echo: [0.35, 0.95, 1.4],
  proj: [0.55, 1.2, 1.8],
  phantom: [1.6, 0.85, 0.3],
}

/** Soft additive gradient for light shafts and vision cones: bright at the top/apex, gone at the far end. */
export function shaftMaterial(color, strength = 0.12) {
  const u = { uColor: uniform(new THREE.Color(color)), uStrength: uniform(strength), uTime: uniform(0) }
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, fog: false }) // additive: order does not matter, so one pass, not three's back-then-front two
  const edge = pow(clamp(abs(dot(normalView, positionViewDirection)), 0, 1), 1.5)
  const fall = pow(clamp(uv().y, 0, 1), 1.6)
  const dust = sin(positionWorld.y.mul(9).add(positionWorld.x.mul(3)).add(u.uTime.mul(0.7))).mul(0.15).add(0.85)
  m.colorNode = u.uColor
  m.opacityNode = edge.mul(fall).mul(u.uStrength).mul(dust)
  m.uniforms = u
  return m
}
