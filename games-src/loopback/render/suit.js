// Defne's one material. The sculpted suit is patterned per pixel from the body's rest pose (gloves, boots,
// pads, belt, zip, pocket, sleeve patch, stripes) and pleated by a bump at elbows, knees and waist; the welded
// gear (gear.js) picks its own finish by a per-vertex material id. Everything rides the skin as she moves.
import * as THREE from "three"
import {
  abs,
  attribute,
  color,
  dot,
  float,
  Fn,
  fwidth,
  length,
  max,
  min,
  mix,
  mx_noise_float,
  normalGeometry,
  normalView,
  positionGeometry,
  positionView,
  sin,
  smoothstep,
  step,
  texture,
  triplanarTexture,
  vec2,
  vec3,
} from "three/tsl"

import { EYE } from "./head.js"
import { GAUGE, HELMET, MAT } from "./gear.js"

// distances in metres, negative inside a shape
const band = (v, lo, hi) => max(float(lo).sub(v), v.sub(hi))
const all = (...d) => d.reduce((a, b) => max(a, b))
const any = (...d) => d.reduce((a, b) => min(a, b))
/** 1 inside, 0 outside, with a one-pixel antialiased edge. */
const fill = (d) => float(1).sub(smoothstep(fwidth(d).negate(), fwidth(d), d))
/** 1 within half of c, fading out over the last 2 cm. */
const near = (v, c, half) => float(1).sub(smoothstep(half - 0.02, half, abs(v.sub(c))))

/** A height field as a normal: derivative bump mapping, no UVs needed (Mikkelsen 2010). h in metres. */
const bump = Fn(([h]) => {
  const n = normalView
  const dpx = positionView.dFdx()
  const dpy = positionView.dFdy()
  const r1 = dpy.cross(n)
  const r2 = n.cross(dpx)
  const det = dot(dpx, r1)
  const grad = det.sign().mul(r1.mul(h.dFdx()).add(r2.mul(h.dFdy())))
  return det.abs().mul(n).sub(grad).normalize()
})

/** accent: a colour uniform, so the accessibility palette can recolour her. left: 0..1 of the loop still to run, shown on the pack. */
export function suitMaterial(weave, accent, left) {
  const p = positionGeometry
  const ax = abs(p.x)
  const { y, z } = p

  // forearm axis, shoulder side to wrist: the glove starts 90% of the way down
  const fa = vec3(0.28, 1.19, 0)
  const fb = vec3(0.08, -0.22, 0.02)
  const along = dot(vec3(ax, y, z).sub(fa), fb).div(dot(fb, fb))
  const glove = all(float(0.905).sub(along).mul(0.236), float(0.25).sub(ax))
  const boot = y.sub(0.27)
  const belt = all(band(y, 0.98, 1.03), ax.sub(0.22))
  const zip = all(band(y, 1.05, 1.2), ax.sub(0.006), float(0.08).sub(z))
  const pocket = all(band(y, 0.66, 0.78), float(0.05).sub(z), abs(ax.sub(0.12)).sub(0.04))
  const dark = any(glove, boot, belt, zip, pocket)

  // the arm's axis at this height: shoulder (0.2, 1.43) -> elbow (0.28, 1.19) -> wrist (0.36, 0.97)
  const armX = mix(float(1.19).sub(y).div(0.22).mul(0.08).add(0.28), float(1.43).sub(y).div(0.24).mul(0.08).add(0.2), step(1.19, y))
  const armStripe = all(float(0.045).sub(ax.sub(armX)), abs(z).sub(0.012), band(y, 1.02, 1.12)) // outer forearm, clear of the shoulder patch
  const legStripe = all(float(0.15).sub(ax), abs(z.add(0.03)).sub(0.012), band(y, 0.58, 0.9))
  const patch = all(length(vec2(y.sub(1.33), z)).sub(0.036), float(0.24).sub(ax))
  const lit = any(armStripe, legStripe, patch)

  const wDark = fill(dark)
  const wAccent = fill(lit).mul(float(1).sub(wDark))
  const wSuit = float(1).sub(wDark).sub(wAccent)
  // stitching: a thin darker line just outside every edge
  const edge = fill(abs(any(dark, lit)).sub(0.0025))
  const seam = float(1).sub(edge.mul(0.35))

  // pleats: rings at the elbows, knees and waist (horizontal in rest pose), long soft creases elsewhere
  const arm = smoothstep(0.21, 0.24, ax)
  const legs = float(1).sub(smoothstep(0.17, 0.2, ax)).mul(step(y, 0.9))
  const rings = (c, half, period) => near(y, c, half).mul(sin(y.sub(c).mul(Math.PI / period)).pow(2))
  const pleat = rings(1.19, 0.07, 0.016).mul(arm).add(rings(0.5, 0.08, 0.018).mul(legs).mul(step(z, 0.045))).add(rings(1.09, 0.04, 0.014).mul(float(1).sub(arm)))
  const crease = mx_noise_float(vec3(p.x.mul(9), y.mul(2.4), z.mul(9)))
  const height = pleat.mul(0.0035).add(crease.mul(0.0028)).sub(edge.mul(0.0012)).mul(float(1).sub(wDark.mul(0.5)))

  // no UVs on a sculpted body: the weave is projected from three sides in rest pose
  const cloth = triplanarTexture(texture(weave), null, null, float(3), positionGeometry, normalGeometry)
  const fabric = color(0x9aa2ab).mul(cloth.rgb).mul(wSuit).add(color(0x2a3038).mul(wDark)).add(accent.mul(wAccent)).mul(seam)

  // the welded gear: one finish per material id
  const id = attribute("mat", "float")
  const is = (k) => float(1).sub(step(0.5, abs(id.sub(k))))
  const fab = is(MAT.fabric)
  const pick = (vals) => Object.entries(vals).reduce((acc, [k, v]) => acc.add(is(MAT[k]).mul(v)), float(0))
  const lights = is(MAT.glow).add(is(MAT.amber)).add(is(MAT.lamp)).add(is(MAT.gauge))

  // the helmet: dark liner inside, a rubber rim around the visor, fine panel lines outside
  const inside = length(p.sub(vec3(...HELMET.c)).div(vec3(...HELMET.r)))
  const rim = length(p.sub(vec3(...HELMET.open.c)).div(vec3(...HELMET.open.r)))
  const onHelmet = step(1.52, y).mul(is(MAT.shell))
  const trim = max(fill(inside.sub(0.94)), fill(rim.sub(1.085))).mul(onHelmet)
  const panel = fill(abs(abs(p.x).sub(0.052)).sub(0.0011)).mul(step(1.72, y)).add(fill(abs(z.add(0.055)).sub(0.0011)).mul(step(0.053, ax))).mul(onHelmet).min(1)
  const shell = mix(color(0xe6e9ec).mul(float(1).sub(panel.mul(0.55))), color(0x15191d), trim)

  // her face: brows, lips, a little warmth in the cheeks; the inside of a helmet is lit, so it reads in dark rooms
  const u = ax.sub(0.013).div(0.034)
  const brow = all(abs(y.sub(u.mul(float(1.5).sub(u)).mul(0.0085)).sub(1.6765)).sub(float(0.0022).sub(u.mul(0.0014))), u.negate().mul(0.034), u.sub(1).mul(0.034), float(0.045).sub(z))
  const lips = all(length(vec2(ax.div(0.0178), y.sub(1.5945).div(0.0085))).sub(1).mul(0.0088), float(0.07).sub(z))
  const blush = smoothstep(0.026, 0.004, length(p.xy.abs().sub(vec2(0.039, 1.622)))).mul(step(0.02, z))
  const skin = mix(mix(mix(color(0xd9a283), color(0xcf7a62), blush.mul(0.4)), color(0xb25c50), fill(lips).mul(0.7)), color(0x2a1812), fill(brow).mul(0.85))
  const strands = mx_noise_float(vec3(p.x.mul(260), y.mul(22), z.mul(90))).mul(0.35).add(0.9)
  const hair = color(0x2b1a12).mul(strands)
  // eyes: an iris and a pupil around the way each one faces, and a fixed glint
  const gaze = length(vec2(ax.sub(EYE.x), y.sub(EYE.y)))
  const front = step(EYE.z, z)
  const glint = fill(length(vec2(p.x.sub(p.x.sign().mul(EYE.x)).sub(0.0024), y.sub(EYE.y + 0.0028))).sub(0.0012)).mul(front)
  const eye = mix(mix(color(0xc9c2ba), mix(color(0x5a6e3c), color(0x1a1c10), smoothstep(0.0045, 0.0076, gaze)), fill(gaze.sub(0.0076)).mul(front)), color(0x050606), fill(gaze.sub(0.0033)).mul(front))
  const flesh = skin.mul(is(MAT.skin)).add(hair.mul(is(MAT.hair))).add(eye.mul(is(MAT.eye)))

  // time left in the loop, in twelve segments
  const g = y.sub(GAUGE.y).div(GAUGE.h)
  const gauge = step(g, left).mul(step(0.18, g.mul(12).fract())).mul(is(MAT.gauge))

  const m = new THREE.MeshStandardNodeMaterial()
  m.colorNode = fabric
    .mul(fab)
    .add(shell.mul(is(MAT.shell)))
    .add(flesh)
    .add(color(0x2b3139).mul(is(MAT.dark)))
    .add(color(0x8c6c3c).mul(is(MAT.visor)))
    .add(accent.mul(is(MAT.accent)))
    .add(color(0x15181b).mul(is(MAT.rubber)))
  m.roughnessNode = wSuit.mul(0.74).add(wDark.mul(0.5)).add(wAccent.mul(0.55)).mul(fab).add(pick({ shell: 0.32, dark: 0.42, visor: 0.06, accent: 0.45, rubber: 0.92, skin: 0.52, hair: 0.48, eye: 0.08 })).add(lights.mul(0.5))
  m.metalnessNode = wDark.mul(0.25).mul(fab).add(pick({ shell: 0.05, dark: 0.6, visor: 1, accent: 0.1 }))
  m.emissiveNode = color(0x5ce1ff)
    .mul(is(MAT.glow).mul(3))
    .add(color(0xffa640).mul(is(MAT.amber).mul(2.6)))
    .add(color(0xfff1dc).mul(is(MAT.lamp).mul(5)))
    .add(mix(accent.mul(2.4), color(0x5ce1ff).mul(3), smoothstep(0.15, 0.3, left)).mul(gauge))
    .add(flesh.mul(vec3(0.2, 0.17, 0.155)))
    .add(vec3(0.9).mul(glint).mul(is(MAT.eye)))
  m.normalNode = bump(height.mul(fab))
  m.aoNode = attribute("ao", "float")
  return m
}
