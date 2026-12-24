// Heads: a face with eyes that turn and blink and a jaw that opens, and hair, sculpted like the body (body.js).
// Finishes are gear.js material ids; suit.js paints skin, brows, lips and irises by where they sit in the rest pose.
import * as THREE from "three"

import { cone, cut, ell, sculpt } from "./body.js"

export const EYE = { x: 0.0305, y: 1.654, z: 0.0695, r: 0.0146 }

function face(full) {
  const w = 0.94 + full * 0.12
  const P = [
    ell("head", [0, 1.685, -0.008], [0.072, 0.077, 0.09], { k: 0 }),
    ell("head", [0, 1.635, 0.014], [0.0585 * w, 0.072, 0.069], { k: 0.04 }),
    cone("head", [0, 1.44, -0.014], [0, 1.6, -0.014], 0.047 + full * 0.01, 0.045 + full * 0.008, { k: 0.02 }),
    // brow, nose
    cone("head", [-0.034, 1.6765, 0.0605], [0.034, 1.6765, 0.0605], 0.011, 0.011, { k: 0.022 }),
    cone("head", [0, 1.666, 0.0755], [0, 1.6295, 0.0885], 0.0052, 0.0076, { k: 0.013 }),
    ell("head", [0, 1.6255, 0.0905], [0.0078, 0.007, 0.0085], { k: 0.008 }),
    // upper lip
    ell("head", [0, 1.5995, 0.0775], [0.0185, 0.0064, 0.0094], { k: 0.007 }),
  ]
  for (const s of [1, -1]) {
    const S = (x) => s * x
    P.push(
      ell("head", [S(0.0385 * w), 1.633, 0.048], [0.021, 0.018, 0.021], { k: 0.026 }), // cheekbone
      ell("head", [S(0.0078), 1.6225, 0.0835], [0.0054, 0.0052, 0.0075], { k: 0.005 }), // nostril wing
      ell("head", [S(0.0725), 1.648, -0.004], [0.008, 0.024, 0.0145], { k: 0.008 }), // ear
      cut(ell("head", [S(EYE.x), EYE.y + 0.0012, 0.086], [0.0195, 0.0116, 0.0185], { k: 0.01 })), // socket: the lower lid covers the bottom of the eye
    )
  }
  // the jaw swings: chin, jaw line, lower lip
  P.push(
    ell("jaw", [0, 1.587, 0.028], [0.043 * w, 0.028, 0.049], { k: 0.032 }),
    ell("jaw", [0, 1.566, 0.059], [0.016 * w, 0.015, 0.016], { k: 0.026 }),
    ell("jaw", [0, 1.5895, 0.0765], [0.0155, 0.0072, 0.0092], { k: 0.007 }),
    cut(ell("jaw", [0, 1.5945, 0.09], [0.0165, 0.0014, 0.0115], { k: 0.0022 })), // the line between the lips
    ...[1, -1].map((s) => cut(cone("jaw", [s * 0.0135, 1.5946, 0.086], [s * 0.0215, 1.5972, 0.08], 0.0014, 0.0011, { k: 0.002 }))), // its corners, a little up
  )
  return P
}

const HAIR = {
  /** Defne's: pulled back into a low knot, a loose lock at each temple. */
  knot: () => [
    ell("head", [0, 1.694, -0.013], [0.079, 0.0795, 0.093], { k: 0 }),
    cut(ell("head", [0, 1.628, 0.098], [0.0615, 0.083, 0.074], { k: 0.012 })),
    cut(ell("head", [0, 1.56, -0.02], [0.12, 0.062, 0.12], { k: 0.02 })),
    ell("head", [0, 1.668, -0.102], [0.03, 0.03, 0.026], { k: 0.012 }),
    ...[1, -1].map((s) => cone("head", [s * 0.055, 1.718, 0.048], [s * 0.0675, 1.632, 0.03], 0.0105, 0.004, { k: 0.012 })),
    cone("head", [-0.02, 1.7435, 0.05], [0.05, 1.716, 0.053], 0.012, 0.0095, { k: 0.014 }),
  ],
  short: () => [
    ell("head", [0, 1.697, -0.01], [0.08, 0.08, 0.095], { k: 0 }),
    cut(ell("head", [0, 1.626, 0.1], [0.066, 0.086, 0.074], { k: 0.01 })),
    cut(ell("head", [0, 1.57, -0.01], [0.12, 0.062, 0.12], { k: 0.015 })),
    cone("head", [-0.035, 1.752, 0.046], [0.04, 1.745, 0.05], 0.016, 0.014, { k: 0.015 }),
  ],
  long: () => [
    ell("head", [0, 1.694, -0.012], [0.082, 0.081, 0.095], { k: 0 }),
    cut(ell("head", [0, 1.628, 0.1], [0.062, 0.085, 0.074], { k: 0.012 })),
    cone("head", [0, 1.68, -0.055], [0, 1.5, -0.088], 0.062, 0.05, { k: 0.03 }),
    ...[1, -1].map((s) => cone("head", [s * 0.068, 1.69, 0.012], [s * 0.076, 1.52, -0.008], 0.022, 0.018, { k: 0.02 })),
  ],
  beanie: () => [
    ell("head", [0, 1.708, -0.012], [0.085, 0.082, 0.099], { k: 0 }),
    cut(ell("head", [0, 1.59, 0.01], [0.14, 0.092, 0.14], { k: 0.004 })),
    cone("head", [-0.05, 1.694, 0.052], [0.05, 1.694, 0.052], 0.021, 0.021, { k: 0.02 }),
    cone("head", [-0.055, 1.692, -0.055], [0.055, 1.692, -0.055], 0.028, 0.028, { k: 0.02 }),
  ],
  bald: () => null,
}
const BEARD = [
  ell("jaw", [0, 1.575, 0.034], [0.054, 0.036, 0.054], { k: 0 }),
  ell("jaw", [0, 1.55, 0.056], [0.03, 0.022, 0.024], { k: 0.02 }),
  cut(ell("jaw", [0, 1.612, 0.09], [0.034, 0.022, 0.04], { k: 0.008 })),
]

/**
 * A head: { sculpted: geometries laid out like the body's, rigid: parts for gear.js asSkinned }.
 * mats: gear.js MAT. cell: mesh size. hair: a HAIR key. full: cheeks and jaw, 0 (fine) .. 1 (broad).
 */
export function headParts(mats, { cell = 0.0055, hair = "knot", full = 0, beard = false } = {}) {
  const box = [[-0.1, 1.44, -0.15], [0.1, 1.8, 0.13]]
  const out = [sculpt(face(full), box, cell, { mat: mats.skin, soft: 0.006 })]
  const style = HAIR[hair]()
  if (style) out.push(sculpt(style, box, cell * 1.2, { mat: mats.hair, soft: 0.006 }))
  if (beard) out.push(sculpt(BEARD, box, cell * 1.2, { mat: mats.hair, soft: 0.006 }))
  const rigid = []
  for (const s of [1, -1]) {
    const at = [s * EYE.x, EYE.y, EYE.z]
    rigid.push({ geo: new THREE.SphereGeometry(EYE.r, 18, 14).translate(...at), bone: "eyes", mat: mats.eye })
    // the upper lid: a cap over the eye, hinged at its corners; wide open it sits just above the iris
    const lid = new THREE.SphereGeometry(EYE.r + 0.0011, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    lid.rotateX(-0.42)
    rigid.push({ geo: lid.translate(...at), bone: "lids", mat: mats.skin })
    const low = new THREE.SphereGeometry(EYE.r + 0.0008, 18, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI / 2)
    low.rotateX(0.44)
    rigid.push({ geo: low.translate(...at), bone: "head", mat: mats.skin })
    // lashes: a thin dark line along the upper lid's edge
    const lash = new THREE.TorusGeometry(EYE.r + 0.0014, 0.0007, 4, 14, Math.PI).rotateX(Math.PI / 2 - 0.42)
    rigid.push({ geo: lash.translate(...at), bone: "lids", mat: mats.hair })
  }
  return { sculpted: out, rigid }
}
