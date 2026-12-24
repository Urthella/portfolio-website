// What the crew left in each room. Furniture is solid, so it lives with the rules; render/props.js draws it.
// Kinds: [width along its back, depth, height] in metres. A low piece is something to climb, so
// tests/loopback-furniture.test.mjs keeps those away from curtains, ledges and everything a room needs.
export const KINDS = {
  bed: [2.1, 0.95, 0.9], bunk: [2.1, 0.95, 1.95], sofa: [2.2, 0.9, 0.8], table: [1.9, 1.8, 0.78], desk: [1.8, 0.8, 0.78],
  counter: [2.4, 0.6, 0.92], bench: [2.4, 0.8, 0.95], workbench: [2.4, 0.8, 0.95], optable: [2.4, 1, 0.95],
  cabinet: [1.2, 0.45, 2.1], shelf: [1.6, 0.42, 2.1], lockers: [1.8, 0.5, 2.05], fridge: [0.95, 0.8, 2.1], suits: [2.4, 0.6, 2.25],
  rack: [0.8, 0.8, 2.15], radio: [1.6, 0.7, 2.1], corerack: [1.8, 0.5, 2.4], coldshelf: [2, 0.6, 2.2], drawers: [1.4, 0.6, 1.3],
  iv: [0.5, 0.5, 1.9], toolchest: [0.9, 0.5, 1.1], drill: [0.7, 0.7, 1.9], engine: [1.4, 0.9, 1.2], reel: [1.1, 0.9, 1.1],
  tanks: [1.2, 0.5, 1.6], watertank: [1.1, 1.1, 2.2], barrels: [1.3, 0.7, 0.95], generator: [2.6, 1.4, 1.7], transformer: [1.4, 0.8, 2],
  pump: [1.8, 1.4, 1.6], pipes: [3, 0.7, 1.6], winch: [1.4, 1.2, 1.3], telescope: [1.4, 1.4, 2.1], dish: [1.5, 1.3, 2.1], display: [0.9, 0.9, 2.3],
}

// [side, along the wall, kind, floor height] with the back to that wall, or ["at", x, z, facing, kind]
const ROOMS = {
  p1: [["w", -2.4, "bed"], ["w", 0.3, "cabinet"], ["w", 2.8, "bed"], ["e", -2.5, "bed"], ["e", -1, "iv"], ["e", 1.6, "counter"], ["e", 4.2, "cabinet"], ["e", -9.4, "cabinet"], ["e", -12, "drawers"], ["w", -12.4, "iv"]],
  p2: [["w", 0.6, "bench"], ["w", 2.5, "rack"], ["w", 3.4, "rack"], ["e", 1, "bench"], ["e", 3.1, "rack"], ["e", 4, "rack"], ["s", -3.6, "cabinet"], ["w", -8.7, "rack"], ["e", -10, "bench"], ["n", -2.8, "cabinet"]],
  c1a: [["w", -4.4, "bunk"], ["w", -1.9, "bunk"], ["w", 0.8, "lockers"], ["e", -2.2, "sofa"], ["e", 0.2, "shelf"], ["e", 3.4, "bunk"], ["at", 4.3, 1.4, "n", "table"], ["n", -4.6, "shelf"], ["n", 5.4, "lockers"], ["s", -3.8, "shelf"]],
  c1b: [["w", 0.7, "suits"], ["e", 1.1, "suits"], ["w", 3.2, "tanks"], ["e", -2.6, "tanks"], ["w", -9.4, "lockers"], ["e", -12, "tanks"], ["w", -15.6, "suits"], ["e", -14.4, "lockers"], ["n", 3.2, "barrels"]],
  c1e: [["w", 3.1, "fridge"], ["w", -7.4, "shelf"], ["e", 0.4, "shelf"], ["e", 2.5, "fridge"], ["at", 3.4, 1.9, "n", "table"], ["w", -16, "fridge"], ["n", -4.4, "shelf"], ["n", 3.6, "fridge"], ["n", 4.7, "fridge"], ["s", -3.8, "shelf"]],
  c1c: [["w", 0.8, "watertank"], ["w", 2.7, "barrels"], ["e", 0.9, "shelf"], ["e", 3, "watertank"], ["e", -12.6, "shelf"], ["n", 3.6, "watertank"], ["n", 0, "barrels"], ["w", -14.9, "shelf"], ["s", -3.4, "shelf"], ["w", -13.4, "shelf", 4]],
  c1d: [["w", 1.6, "generator"], ["w", -2.2, "generator"], ["e", 0.8, "generator"], ["e", 3.6, "transformer"], ["n", 4.2, "transformer"], ["n", 5.9, "transformer"], ["w", -15.2, "reel"], ["e", -10, "reel"], ["s", -3.6, "transformer"]],
  c1f: [["w", -2.4, "workbench"], ["w", -0.4, "toolchest"], ["w", 1.6, "lockers"], ["e", 0.6, "workbench"], ["e", 2.9, "drill"], ["s", -3.6, "shelf"], ["at", -3.4, 2.2, "e", "engine"], ["w", -10.8, "shelf"], ["n", 4.4, "shelf"], ["n", -5, "reel"], ["n", 6.6, "lockers"]],
  c2a: [["w", 1.6, "optable"], ["e", -1.4, "rack"], ["e", -2.3, "rack"], ["e", 1.4, "cabinet"], ["w", -2.4, "cabinet"], ["w", -11, "rack"], ["w", -13, "cabinet"], ["e", -20.6, "optable"], ["w", -22.8, "rack"], ["w", -18, "cabinet"]],
  c2e: [["w", 1.2, "optable"], ["w", 3.4, "tanks"], ["e", 0.6, "rack"], ["e", 1.5, "rack"], ["e", 3.4, "cabinet"], ["w", -10.6, "rack"], ["w", -11.5, "rack"], ["e", -10.2, "cabinet"], ["n", 3.6, "rack"]],
  c2b: [["w", -4.4, "corerack"], ["w", -2.3, "corerack"], ["w", 0.4, "corerack"], ["e", 1, "drawers"], ["e", 3.2, "corerack"], ["s", -3.6, "corerack"], ["w", -11.6, "corerack"], ["w", -13.7, "corerack"], ["e", -11.8, "corerack"], ["n", 2, "corerack"]],
  c2c: [["w", 0.8, "lockers"], ["w", -2.4, "desk"], ["e", -1.2, "rack"], ["e", -2.1, "rack"], ["e", 1.4, "lockers"], ["e", -9.4, "cabinet"], ["w", -9.6, "cabinet"], ["e", -20, "lockers"], ["e", -22.4, "desk"], ["n", 3.6, "cabinet"]],
  c2d: [["w", 1.5, "radio"], ["w", 3.3, "radio"], ["e", 0.4, "desk"], ["e", 2.6, "radio"], ["w", -5.6, "radio"], ["e", -1.8, "rack"], ["at", 1.2, -10, "s", "dish"], ["e", -14.6, "radio"], ["w", -11, "cabinet"], ["n", 0.7, "rack"]],
  c2f: [["at", -2.9, 3.4, "n", "telescope"], ["w", 0.2, "cabinet"], ["at", 2.1, 4.5, "n", "sofa"], ["at", 3.05, 3.2, "w", "cabinet"], ["w", -8.2, "sofa"], ["n", 1.6, "telescope"], ["e", -12, "lockers"], ["n", -3, "shelf"]],
  c3a: [["s", -5, "rack"], ["s", -4.1, "rack"], ["s", 4.1, "rack"], ["s", 5, "rack"], ["w", 1.8, "rack"], ["e", 1.8, "rack"], ["n", -3, "rack"], ["n", 3, "rack"], ["e", -11, "reel"], ["w", -14, "rack"]],
  c3b: [["w", 1.4, "barrels"], ["w", 3.2, "watertank"], ["e", 1, "pipes"], ["at", 5.4, -4.4, "w", "winch"], ["e", 3.8, "watertank"], ["e", -18.6, "pipes"], ["n", 4.2, "barrels"], ["w", -18.4, "watertank"], ["s", -3.8, "cabinet"]],
  c3d: [["w", 0.6, "pump"], ["w", 3, "watertank"], ["e", 1.4, "pump"], ["e", 3.6, "watertank"], ["w", -9.4, "watertank"], ["e", -10.4, "transformer"], ["n", 0, "pump"], ["n", 2, "barrels"], ["s", -3.8, "transformer"]],
  c3c: [["w", 0.4, "coldshelf"], ["w", 2.7, "coldshelf"], ["e", 0.6, "coldshelf"], ["e", 3, "corerack"], ["s", -4, "coldshelf"], ["w", -11.4, "corerack"], ["w", -18.4, "coldshelf"], ["n", -3.6, "corerack"], ["e", -18.6, "coldshelf"]],
  c3e: [["w", 0.6, "display"], ["w", 3, "display"], ["e", -1.4, "display"], ["s", -4, "display"], ["s", 4, "display"], ["w", -18, "display"], ["n", -4, "display"], ["n", 5, "display"], ["w", -10.6, "display"], ["at", -3, 1.4, "n", "sofa"]],
  fin: [["w", 1, "rack"], ["w", 1.9, "rack"], ["w", 2.8, "rack"], ["w", -7, "rack"], ["w", -7.9, "rack"], ["e", -1, "rack"], ["e", -1.9, "rack"], ["e", -7.4, "transformer"], ["n", -6, "transformer"], ["n", 6, "transformer"], ["s", -5, "rack"], ["s", -4.1, "rack"]],
}

const FACING = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 } // yaw of a prop's front, 0 = +z

/** Put a room's furniture in: a solid per piece, and { kind, at, yaw } for the renderer. */
export function furnish(L) {
  const B = L.bounds
  L.props = (ROOMS[L.id] ?? []).map(([side, a, b, c, d]) => {
    const free = side === "at"
    const kind = free ? d : b
    const y = (free ? 0 : c) ?? 0
    const [w, dep, h] = KINDS[kind]
    const gap = 0.02 + dep / 2
    const [x, z, face] = free ? [a, b, c] : side === "w" ? [B.x0 + gap, a, "e"] : side === "e" ? [B.x1 - gap, a, "w"] : side === "n" ? [a, B.z0 + gap, "s"] : [a, B.z1 - gap, "n"]
    const [hx, hz] = face === "n" || face === "s" ? [w / 2, dep / 2] : [dep / 2, w / 2]
    L.solids.push([x - hx, y, z - hz, x + hx, y + h, z + hz, "prop"])
    return { kind, at: [x, y, z], yaw: FACING[face] }
  })
}
