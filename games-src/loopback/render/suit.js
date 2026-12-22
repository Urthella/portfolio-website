// The suit's pattern: gloves, boots, knee pads, belt, zip, pocket, a sleeve patch and stripes. Worked out per
// pixel from the body's rest pose, so the edges stay crisp at any mesh resolution and ride the skin as she moves.
import * as THREE from "three"
import { abs, attribute, color, dot, float, fwidth, length, max, min, mix, normalGeometry, positionGeometry, smoothstep, step, texture, triplanarTexture, vec2, vec3 } from "three/tsl"

// distances in metres, negative inside a shape
const band = (v, lo, hi) => max(float(lo).sub(v), v.sub(hi))
const all = (...d) => d.reduce((a, b) => max(a, b))
const any = (...d) => d.reduce((a, b) => min(a, b))
/** 1 inside, 0 outside, with a one-pixel antialiased edge. */
const fill = (d) => float(1).sub(smoothstep(fwidth(d).negate(), fwidth(d), d))

/** accent: a colour uniform, so the accessibility palette can recolour her. */
export function suitMaterial(weave, accent) {
  const p = positionGeometry
  const ax = abs(p.x)
  const { y, z } = p

  // forearm axis, shoulder side to wrist: the glove starts 90% of the way down
  const fa = vec3(0.28, 1.19, 0)
  const fb = vec3(0.08, -0.22, 0.02)
  const along = dot(vec3(ax, y, z).sub(fa), fb).div(dot(fb, fb))
  const glove = all(float(0.905).sub(along).mul(0.236), float(0.25).sub(ax))
  const boot = y.sub(0.17)
  const pad = all(length(vec2(ax.sub(0.105).div(0.05), y.sub(0.51).div(0.062))).sub(1).mul(0.05), float(0.03).sub(z))
  const belt = all(band(y, 0.98, 1.03), ax.sub(0.21))
  const zip = all(band(y, 1.05, 1.44), ax.sub(0.006), float(0.08).sub(z))
  const pocket = all(band(y, 1.2, 1.31), float(0.12).sub(z), abs(p.x.sub(0.075)).sub(0.038))
  const dark = any(glove, boot, pad, belt, zip, pocket)

  // the arm's axis at this height: shoulder (0.2, 1.43) -> elbow (0.28, 1.19) -> wrist (0.36, 0.97)
  const armX = mix(float(1.19).sub(y).div(0.22).mul(0.08).add(0.28), float(1.43).sub(y).div(0.24).mul(0.08).add(0.2), step(1.19, y))
  const armStripe = all(float(0.042).sub(ax.sub(armX)), abs(z).sub(0.014), band(y, 1.0, 1.32))
  const legStripe = all(float(0.162).sub(ax), abs(z).sub(0.016), band(y, 0.56, 0.9))
  const patch = all(length(vec2(y.sub(1.35), z)).sub(0.042), float(0.26).sub(ax))
  const lit = any(armStripe, legStripe, patch)

  const wDark = fill(dark)
  const wAccent = fill(lit).mul(float(1).sub(wDark))
  const wSuit = float(1).sub(wDark).sub(wAccent)
  // stitching: a thin darker line just outside every edge
  const seam = float(1).sub(fill(abs(any(dark, lit)).sub(0.0025)).mul(0.35))

  // no UVs on a sculpted body: the weave is projected from three sides in rest pose
  const cloth = triplanarTexture(texture(weave), null, null, float(3), positionGeometry, normalGeometry)
  const m = new THREE.MeshStandardNodeMaterial()
  m.colorNode = color(0xc3c8ce).mul(cloth.rgb).mul(wSuit).add(color(0x2a3038).mul(wDark)).add(accent.mul(wAccent)).mul(seam)
  m.roughnessNode = wSuit.mul(0.72).add(wDark.mul(0.45)).add(wAccent.mul(0.5))
  m.metalnessNode = wSuit.mul(0.03).add(wDark.mul(0.35)).add(wAccent.mul(0.05))
  m.aoNode = attribute("ao", "float")
  return m
}
