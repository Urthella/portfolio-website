import assert from "node:assert/strict"
import { test } from "node:test"
import { PANO, bake, panoramaSteps } from "../../games-src/loopback/render/bake.js"

const [W, H] = PANO
// a white box room, 6 x 3 x 6, with a red wall to the east (+x)
const solids = [
  [-3, -0.2, -3, 3, 0, 3, "floor"], [-3, 3, -3, 3, 3.2, 3, "ceil"],
  [-3.2, 0, -3, -3, 3, 3, "wall"], [3, 0, -3, 3.2, 3, 3, "red"],
  [-3, 0, -3.2, 3, 3, -3, "wall"], [-3, 0, 3, 3, 3, 3.2, "wall"],
]
const lamp = { at: [0, 2.6, -2], color: [1, 1, 1], power: 12, range: 8 }
const room = {
  zones: [{ min: [-3, 0, -3], max: [3, 3, 3] }],
  solids: solids.map((s) => ({ min: s.slice(0, 3), max: s.slice(3, 6) })),
  lamps: [lamp],
  ambient: [0.1, 0.1, 0.1],
}
const run = (steps) => {
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}
const look = (extra = []) =>
  run(panoramaSteps(bake(room), { eye: [0, 1.6, 0], solids: [...solids, ...extra], lamps: [lamp], paint: (m) => (m === "red" ? [0.8, 0.05, 0.05] : [0.7, 0.7, 0.7]) }))
/** The pixel three.js reads for a direction (equirectUV). */
const seen = (img, [x, y, z]) => {
  const d = Math.hypot(x, y, z)
  const i = Math.min(W - 1, Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 0.5) * W))
  const j = Math.min(H - 1, Math.floor((Math.asin(y / d) / Math.PI + 0.5) * H))
  return img.slice((j * W + i) * 4, (j * W + i) * 4 + 3)
}

test("the panorama shows each wall where it stands", () => {
  const img = look()
  assert.equal(img.length, W * H * 4)
  assert.ok(img.every((v) => Number.isFinite(v) && v >= 0 && v < 60000), "fits a half float")
  const east = seen(img, [1, -0.1, 0])
  const west = seen(img, [-1, -0.1, 0])
  assert.ok(east[0] > 5 * east[1], `east is red: ${east}`)
  assert.ok(Math.abs(west[0] - west[1]) < 1e-3 && west[0] > 0, `west is white: ${west}`)
})

test("a lamp in sight glows, one behind a pillar does not", () => {
  const at = [0, 1, -2]
  const lit = seen(look(), at)[0]
  const wall = seen(look(), [-1, 0, 0])[0]
  assert.ok(lit > 4 * wall, `${lit} against ${wall}`)
  const hidden = seen(look([[-0.6, 1.5, -1.2, 0.6, 3, -1, "wall"]]), at)[0]
  assert.ok(hidden < lit / 4, `${hidden} against ${lit}`)
})
