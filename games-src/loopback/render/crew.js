// The crew as Defne remembers them: bare-headed, in polar parkas, four people who don't look alike.
// Only ever drawn as light (actors.js), so their finishes don't matter; shape and hair carry them.
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

import { cone, ell, sculpt } from "./body.js"
import { asSkinned, MAT } from "./gear.js"
import { headParts } from "./head.js"

/** By speaker (story/text.js): hair, face, and height as a scale of the whole figure. */
export const LOOKS = {
  S: { hair: "short", full: 0, scale: 1.0 }, // Sevim, the commander
  B: { hair: "bald", full: 1, beard: true, scale: 1.04 }, // Baran, the cook
  K: { hair: "beanie", full: 0.4, beard: true, scale: 1.02 }, // Kerem, the mechanic
  L: { hair: "long", full: 0, scale: 0.98 }, // Leyla, the spectroscopist
}

function parka() {
  const P = [
    ell("hips", [0, 0.93, -0.004], [0.18, 0.15, 0.15], { k: 0 }),
    cone("hips", [0, 0.8, 0], [0, 0.95, 0], 0.192, 0.176, { k: 0.03, sz: 0.84 }), // the skirt of the coat
    cone("spine", [0, 1.0, 0], [0, 1.2, 0.002], 0.166, 0.174, { k: 0.05, sz: 0.86 }),
    ell("chest", [0, 1.32, 0.004], [0.19, 0.18, 0.155], { k: 0.05 }),
    cone("chest", [-0.1, 1.42, -0.01], [0.1, 1.42, -0.01], 0.09, 0.09, { k: 0.05 }),
    cone("chest", [0, 1.46, 0], [0, 1.525, 0.004], 0.092, 0.084, { k: 0.02 }), // a high collar
    ell("chest", [0, 1.49, -0.115], [0.115, 0.075, 0.07], { k: 0.03 }), // the hood, down
  ]
  for (const s of [1, -1]) {
    const S = s > 0 ? "L" : "R"
    P.push(
      ell(`upperArm${S}`, [s * 0.178, 1.41, 0], [0.078, 0.086, 0.084], { k: 0.045 }),
      cone(`upperArm${S}`, [s * 0.187, 1.415, 0], [s * 0.28, 1.19, 0], 0.072, 0.066, { k: 0.03 }),
      cone(`forearm${S}`, [s * 0.28, 1.19, 0], [s * 0.36, 0.97, 0.02], 0.07, 0.056, { k: 0.03 }),
      cone(`forearm${S}`, [s * 0.35, 1.0, 0.018], [s * 0.361, 0.968, 0.02], 0.062, 0.058, { k: 0.006 }),
      ell(`hand${S}`, [s * 0.381, 0.9, 0.024], [0.032, 0.072, 0.045], { k: 0.012 }),
      cone(`hand${S}`, [s * 0.374, 0.935, 0.058], [s * 0.374, 0.895, 0.088], 0.0165, 0.014, { k: 0.012 }),
      cone(`thigh${S}`, [s * 0.094, 0.93, -0.004], [s * 0.104, 0.53, 0.01], 0.1, 0.078, { k: 0.04 }),
      cone(`shin${S}`, [s * 0.105, 0.51, 0.01], [s * 0.1, 0.26, -0.004], 0.076, 0.072, { k: 0.03 }),
      cone(`shin${S}`, [s * 0.1, 0.25, -0.006], [s * 0.1, 0.11, -0.006], 0.082, 0.074, { k: 0.01 }),
      cone(`foot${S}`, [s * 0.1, 0.085, -0.014], [s * 0.1, 0.062, 0.12], 0.07, 0.056, { k: 0.03 }),
      ell(`foot${S}`, [s * 0.1, 0.042, 0.045], [0.07, 0.045, 0.15], { k: 0.02 }),
    )
  }
  return P
}

let coat = null
const cache = new Map()
/** One of the crew, skinned like Defne. */
export function crewGeometry(who, cell = 0.014) {
  if (cache.has(who)) return cache.get(who)
  coat ??= sculpt(parka(), [[-0.5, -0.02, -0.26], [0.5, 1.68, 0.27]], cell)
  const head = headParts(MAT, { ...LOOKS[who], cell: cell * 0.5 })
  const parts = [...head.sculpted, ...head.rigid.map(asSkinned)]
  for (const p of parts) p.translate(0, -1.53, 0).scale(1.12, 1.12, 1.12).translate(0, 1.53, 0) // a coat this thick makes a true-to-life head look small
  const g = mergeGeometries([coat, ...parts])
  g.computeBoundingSphere()
  cache.set(who, g)
  return g
}
