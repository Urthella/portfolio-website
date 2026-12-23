// The air lock between two rooms. There is one, and it belongs to neither: it stands behind the exit of the room you
// are in, and when both its doors are shut it is moved, with Defne inside, to the way in of the next.
// Its own frame: x -1.2..1.2, floor at y 0, the north door's wall behind z 0, the room you leave from z 3 on.
import * as THREE from "three"

import { decalMaterial } from "./decals.js"
import { kitMaterial, Mesher } from "./mesher.js"

const DEEP = 2.5

/** A Mesher's parts as meshes: the kit mesh, and its pictures if it has any. */
export function meshes(k, grime) {
  const out = [new THREE.Mesh(k.build(), kitMaterial(grime))]
  if (k.flat) out.push(new THREE.Mesh(k.flat.build(), decalMaterial()))
  for (const m of out) m.receiveShadow = true
  return out
}

/** A bulkhead door, w x h, centred on x, feet at y 0, thickness t about z 0. Both faces alike. */
export function bulkhead(k, w, h, t = 0.16, accent = "orange", window = true) {
  k.box("dark", -w / 2, 0, -t / 2 + 0.03, w / 2, h, t / 2 - 0.03, 0)
  for (const yaw of [0, Math.PI]) k.at(0, 0, 0, yaw, () => {
    const z = t / 2
    const eye = window && h > 2.2
    // two leaves of plate, a kick plate, a band, ribs, and a window at eye height
    k.box("dark", -w / 2, 0, z - 0.05, w / 2, 0.3, z + 0.006, 0.012)
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-w / 2, -0.008] : [0.008, w / 2]
      k.box("grey", a, 0.32, z - 0.05, b, 1.02, z, 0.02)
      if (eye) {
        k.box("grey", s < 0 ? a : 0.34, 1.14, z - 0.05, s < 0 ? -0.34 : b, h - 0.02, z, 0.02)
        k.box("grey", s < 0 ? -0.33 : 0.008, 1.98, z - 0.05, s < 0 ? -0.008 : 0.33, h - 0.02, z, 0.02)
      } else k.box("grey", a, 1.14, z - 0.05, b, h - 0.02, z, 0.02)
      k.box("steel", s * (w / 2 - 0.16) - 0.025, 0.4, z - 0.01, s * (w / 2 - 0.16) + 0.025, h - 0.12, z + 0.02, 0.008)
    }
    k.box(accent, -w / 2, 1.03, z - 0.05, w / 2, 1.13, z + 0.01, 0.01)
    if (!eye) return
    k.box([0x0a1a24, 0.08, 0.2], -0.3, 1.18, z - 0.04, 0.3, 1.94, z - 0.03, 0)
    for (const [x0, y0, x1, y1] of [[-0.34, 1.14, 0.34, 1.19], [-0.34, 1.93, 0.34, 1.98], [-0.34, 1.14, -0.29, 1.98], [0.29, 1.14, 0.34, 1.98]]) k.box("steel", x0, y0, z - 0.05, x1, y1, z + 0.012, 0.012)
  })
}

/** The frame a bulkhead slides in, standing proud of a wall at z 0 facing +z. */
export function doorFrame(k, w, h, out = 0.09) {
  for (const s of [-1, 1]) {
    k.box("dark", s * (w / 2 + 0.02), 0, -0.02, s * (w / 2 + 0.24), h + 0.2, out, 0.025)
    k.box("yellow", s * (w / 2 + 0.05), 0.06, out - 0.01, s * (w / 2 + 0.1), h, out + 0.008, 0.004)
    for (let y = 0.35; y < h; y += 0.55) k.cyl("steel", s * (w / 2 + 0.17), y, out, 0.02, 0.014, "z", 6)
  }
  k.box("dark", -w / 2 - 0.24, h + 0.02, -0.02, w / 2 + 0.24, h + 0.28, out + 0.03, 0.025)
}

export const LAMP = { color: [1, 0.93, 0.82], power: 5.5, range: 5 }
/** Lamps of a lock whose frame sits at (x, y, z, yaw), for the bake: the same in every room, so the move shows no change. */
export const lockLamps = ([x, y, z, yaw]) => [0.7, 1.9].map((d) => ({ at: [x, y + 2.8, z + (yaw ? -d : d)], ...LAMP }))
/** The air of a lock, up to the inner face of the wall it stands behind. */
export function lockZone([x, y, z, yaw]) {
  const far = yaw ? z - 3 : z + 3
  return { min: [x - 1.2, y, Math.min(z, far)], max: [x + 1.2, y + 3, Math.max(z, far)] }
}

export function makeLock(grime) {
  const root = new THREE.Group()
  const k = new Mesher(() => 0.5)
  const [X, H] = [1.2, 3]
  // floor: a grille between two kerbs; ceiling: a duct and two lamps
  k.box("dark", -X, -0.04, 0, X, -0.012, DEEP, 0)
  for (let z = 0.06; z < DEEP - 0.05; z += 0.14) k.box("steel", -0.86, -0.02, z, 0.86, 0, z + 0.075, 0.006)
  for (const s of [-1, 1]) {
    k.box("dark", s * 0.88, -0.03, 0, s * X, 0.004, DEEP, 0.004)
    k.box("yellow", s * 0.88, -0.02, 0.05, s * 0.93, 0.008, DEEP - 0.05, 0.002)
  }
  k.box("grey", -X, H - 0.05, 0, X, H, DEEP, 0)
  for (const z of [0.7, 1.9]) {
    k.box("dark", -0.55, H - 0.16, z - 0.16, 0.55, H - 0.04, z + 0.16, 0.02)
    k.box([0xfff0d8, 1, 0, 3.6], -0.48, H - 0.172, z - 0.1, 0.48, H - 0.155, z + 0.1, 0)
  }
  // side walls: padded bays between hoops, a hand rail, a control box, frost at the foot
  for (const s of [-1, 1]) k.at(s * X, 0, 0, s < 0 ? Math.PI / 2 : -Math.PI / 2, () => {
    // facing the middle of the lock; along the wall runs +-z, so mirror it
    const Z = (z) => (s < 0 ? -z : z)
    for (const [z0, z1] of [[0.06, 0.62], [0.78, 1.5], [1.66, 2.42]]) {
      for (const [y0, y1, c] of [[0.1, 0.95, "white"], [1.12, 1.9, "white"], [1.98, 2.74, "grey"]]) k.box(c, Z(z0), y0, 0, Z(z1), y1, 0.05, 0.035)
      k.box("dark", Z(z0), 0, 0, Z(z1), 0.09, 0.06, 0.01)
      k.box("orange", Z(z0), 0.99, 0, Z(z1), 1.08, 0.04, 0.01)
    }
    for (const z of [0.02, 0.7, 1.58, 2.48]) k.box("dark", Z(z - 0.05), 0, 0, Z(z + 0.05), H, 0.1, 0.02)
    k.cyl("steel", Math.min(Z(0.1), Z(2.4)), 1.04, 0.12, 0.018, 2.3, "x", 8)
    if (s > 0) {
      k.box("dark", Z(0.86), 1.2, 0.05, Z(1.42), 1.78, 0.1, 0.015)
      k.pic("map", Z(1.14), 1.5, 0.104, 0.46, 0.23, 1.4)
      for (let i = 0; i < 4; i++) k.cyl(["ledG", "ledA", "steel", "steel"][i], Z(0.96 + i * 0.12), 1.29, 0.1, 0.016, 0.014, "z", 8)
    } else {
      k.pic("warn", Z(1.14), 1.52, 0.053, 0.5, 0.25)
      k.cyl("red", Math.min(Z(1.9), Z(1.9)), 1.25, 0.06, 0.055, 0.42, "y", 12)
      k.block("black", Z(1.9), 1.67, 0.06, 0.05, 0.06, 0.05)
    }
  })
  // the way in from the room: a hoop that hides the inner door when it is up
  for (const s of [-1, 1]) k.box("dark", s * 0.92, 0, DEEP - 0.16, s * X, H, DEEP + 0.02, 0.02)
  k.box("dark", -0.95, 2.6, DEEP - 0.16, 0.95, H, DEEP + 0.02, 0.02)
  k.box("yellow", -0.9, 2.62, DEEP - 0.175, 0.9, 2.68, DEEP - 0.15, 0.004)
  // the north wall round the far door, and its frame, seen from inside
  for (const s of [-1, 1]) k.box("grey", s * 0.905, 0, -0.3, s * X, H, 0.01, 0.01)
  k.box("grey", -0.95, 2.605, -0.3, 0.95, H, 0.01, 0.01)
  k.at(0, 0, 0.01, 0, () => doorFrame(k, 1.6, 2.5, 0.05))
  root.add(...meshes(k, grime))

  const slab = (w, z) => {
    const g = new THREE.Group()
    const d = new Mesher(() => 0.5)
    bulkhead(d, w, 2.6)
    g.add(...meshes(d, grime))
    g.position.z = z
    root.add(g)
    return g
  }
  const north = slab(1.8, -0.25)
  const south = slab(1.86, DEEP - 0.06)
  // one status bar over each door, inside: red shut, green moving or open
  const bars = [north, south].map((_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff3030, emissiveIntensity: 2.4 }))
    m.position.set(0, 2.74, i ? DEEP - 0.19 : 0.1)
    root.add(m)
    return m
  })
  const lock = {
    root,
    at: [0, 0, 0, 0],
    /** How far each door is up, 0..1. */
    north: 0,
    south: 1,
    place(at) {
      lock.at = at
      root.position.set(at[0], at[1], at[2])
      root.rotation.y = at[3]
    },
    update(cues) {
      const ease = (o) => o * o * (3 - 2 * o)
      north.position.y = ease(lock.north) * 2.58
      south.position.y = ease(lock.south) * 2.58
      south.visible = lock.south < 1
      for (const [i, o] of [lock.north, lock.south].entries()) bars[i].material.emissive.setHex(o > 0.01 ? cues.open : cues.shut)
    },
  }
  return lock
}

/** Where the lock stands for a level: behind its way out. */
export const lockAt = (level) =>
  level.id === "fin" ? [7, 0, 8, Math.PI] : [(level.exit[0] + level.exit[3]) / 2, level.exit[1], level.exit[2] - 0.2, 0]
/** And at its way in: the lock's north door is the door in the room's south wall. */
export const lockIn = (level) => [0, 0, level.bounds.z1 + 0.5, 0]
