// The furniture, modelled in code: one function a kind (sim/furniture.js says what stands where). Each works in
// its own frame: feet at y 0, back at z = -d / 2, front towards +z, and stays inside its footprint, which is solid.
import * as THREE from "three"

import { KINDS } from "../sim/furniture.js"
import { SCREENS } from "./decals.js"

const pick = (k, list) => list[Math.floor(k.rnd() * list.length)]

/** Four round legs under a w x d top. */
const legs = (k, paint, w, d, h, r = 0.022) => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl(paint, x * (w / 2 - r - 0.03), 0, z * (d / 2 - r - 0.03), r, h, "y", 8)
}
/** A front panel at z split into drawers, x0..x1 by y0..y1, with a pull on each. */
const drawers = (k, paint, x0, x1, y0, y1, z, cols, rows) => {
  const [w, h] = [(x1 - x0) / cols, (y1 - y0) / rows]
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = x0 + i * w
      const y = y0 + j * h
      k.box(paint, x + 0.008, y + 0.008, z - 0.01, x + w - 0.008, y + h - 0.008, z + 0.012, 0.008)
      k.box("steel", x + w / 2 - Math.min(0.09, w * 0.25), y + h - 0.05, z + 0.012, x + w / 2 + Math.min(0.09, w * 0.25), y + h - 0.035, z + 0.03, 0.004)
    }
}
/** A monitor in a bezel, screen centre at (x, y, z), tilted back by pitch. */
const monitor = (k, x, y, z, w, h, pitch = -0.12, name = pick(k, SCREENS), glow = 1.5) =>
  k.at(x, y, z, 0, () => {
    k.box("black", -w / 2 - 0.018, -h / 2 - 0.018, -0.035, w / 2 + 0.018, h / 2 + 0.018, 0, 0.008)
    k.pic(name, 0, 0, 0.002, w, h, glow)
    k.light(0, 0, 0.12, [0.45, 0.85, 1], 0.12, 2)
  }, pitch)
const mug = (k, x, y, z, paint) => {
  k.lathe(paint, x, y, z, [[0, 0], [0.036, 0], [0.04, 0.09], [0.034, 0.09], [0.032, 0.012], [0, 0.012]], 10)
}
const bottle = (k, x, y, z, paint, h = 0.2) => k.lathe(paint, x, y, z, [[0, 0], [0.03, 0], [0.03, h * 0.6], [0.013, h * 0.78], [0.013, h * 0.94], [0.017, h * 0.94], [0.017, h], [0, h]], 9)
/** Tins, jars and boxes standing along a shelf from x0 to x1 at height y. */
const stock = (k, x0, x1, y, z, max = 0.24, d = 0.26) => {
  for (let x = x0 + 0.05; x < x1 - 0.08; ) {
    const w = 0.08 + k.rnd() * 0.13
    if (x + w > x1) break
    const c = pick(k, ["cream", "red", "green", "navy", "orange", "white", "steel", "teal", "yellow"])
    const h = Math.min(max, 0.1 + k.rnd() * 0.16)
    const zz = z + (k.rnd() - 0.5) * 0.05
    if (k.rnd() < 0.45) k.cyl(c, x + w / 2, y, zz, w / 2, h, "y", 10)
    else k.box(c, x, y, zz - Math.min(d, w * 1.4) / 2, x + w, y + h, zz + Math.min(d, w * 1.4) / 2, 0.006)
    x += w + 0.02 + (k.rnd() < 0.2 ? 0.14 : 0)
  }
}
const pillow = (k, paint, x, y, z, w, h, d) => {
  const g = new THREE.SphereGeometry(1, 12, 8)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)].map((c) => Math.sign(c) * Math.abs(c) ** 0.55)
    p.setXYZ(i, x + (v[0] * w) / 2, y + (v[1] * h) / 2, z + (v[2] * d) / 2)
  }
  g.computeVertexNormals()
  k.geo(paint, g)
}
const mattress = (k, x0, x1, y, z0, z1, blanket) => {
  pillow(k, "sheet", (x0 + x1) / 2, y + 0.07, (z0 + z1) / 2, x1 - x0, 0.17, z1 - z0)
  const turn = x0 + (x1 - x0) * 0.36
  k.box(blanket, turn, y + 0.02, z0 + 0.01, x1 - 0.02, y + 0.175, z1 - 0.01, 0.05)
  k.box("sheet", turn - 0.1, y + 0.06, z0 + 0.012, turn + 0.03, y + 0.185, z1 - 0.012, 0.04)
  pillow(k, "white", x0 + 0.26, y + 0.19, (z0 + z1) / 2, 0.36, 0.14, (z1 - z0) * 0.72)
}
const wheel = (k, paint, x, y, z, r, axis = "z") => {
  k.at(x, y, z, axis === "x" ? Math.PI / 2 : 0, () => {
    k.ring(paint, 0, 0, 0, r, r * 0.11, 20)
    for (const a of [0, 1]) k.at(0, 0, 0, (a * Math.PI) / 2, () => k.cyl(paint, -r, 0, 0, r * 0.06, r * 2, "x", 6))
    k.cyl("steel", 0, -0.03, 0, r * 0.18, 0.06, "y", 10)
  }, Math.PI / 2)
}
/** A round dial on a front at (x, y, z). */
const dial = (k, x, y, z, r = 0.05) => {
  k.cyl("steel", x, y, z, r, 0.03, "z", 14)
  k.cyl("white", x, y, z + 0.03, r * 0.82, 0.004, "z", 14)
  k.at(x, y, z + 0.036, 0, () => k.box("red", -0.003, 0, 0, 0.003, r * 0.7, 0.002, 0), 0, (k.rnd() - 0.5) * 3)
}
/** Stacked equipment for a rack, x -w/2..w/2, from y0 up to y1, faces at z. */
const units = (k, w, y0, y1, z) => {
  for (let y = y0; y < y1 - 0.08; ) {
    const h = Math.min(y1 - y, pick(k, [0.09, 0.09, 0.135, 0.18, 0.27]))
    k.box(pick(k, ["dark", "black", "dark", "grey"]), -w / 2, y + 0.004, z - 0.03, w / 2, y + h - 0.004, z + 0.004, 0.005)
    const kind = k.rnd()
    if (h > 0.25 && kind < 0.6) k.pic(pick(k, SCREENS), 0, y + h / 2, z + 0.007, h * 1.7, h * 0.85, 1.2)
    else if (kind < 0.7) for (let i = 0; i < 9; i++) k.box(k.rnd() < 0.62 ? pick(k, ["ledG", "ledG", "ledB", "ledA", "ledR"]) : "black", -w / 2 + 0.05 + i * 0.05, y + h * 0.4, z + 0.004, -w / 2 + 0.068 + i * 0.05, y + h * 0.4 + 0.014, z + 0.01, 0)
    else for (let i = 0; i < 6; i++) k.box("steel", -w / 2 + 0.06 + (i * (w - 0.12)) / 6, y + h * 0.25, z + 0.004, -w / 2 + 0.06 + ((i + 0.7) * (w - 0.12)) / 6, y + h * 0.75, z + 0.009, 0.002)
    y += h
  }
}

/** One plant: a stem with leaves folded down their middle, springing up and out; tomatoes if fruit. */
export function plant(k, x, y, z, h, fruit) {
  const n = 7 + Math.floor(k.rnd() * 4)
  k.cyl("leafDark", x, y, z, 0.009, h * 0.8, "y", 5, 0.005)
  for (let i = 0; i < n; i++) {
    const t = 0.2 + (i / n) * 0.75
    const len = h * (0.55 - t * 0.22) * (0.8 + k.rnd() * 0.5)
    k.at(x, y + h * 0.8 * t, z, i * 2.4 + k.rnd(), () => {
      const w = len * 0.24
      const pts = [[0, 0, 0], [w, len * 0.05, len * 0.42], [0, -0.02 * len, len * 0.46], [-w, len * 0.05, len * 0.42], [0, -len * 0.22, len]]
      const g = new THREE.BufferGeometry()
      const tri = [[0, 1, 2], [0, 2, 3], [2, 1, 4], [3, 2, 4]].flatMap((f) => [...f, ...[...f].reverse()])
      g.setAttribute("position", new THREE.Float32BufferAttribute(tri.flatMap((i) => pts[i]), 3))
      g.computeVertexNormals()
      k.geo(k.rnd() < 0.6 ? "leaf" : "leafDark", g)
    }, -0.55 + k.rnd() * 0.5)
    if (fruit && k.rnd() < 0.45) k.geo("tomato", new THREE.SphereGeometry(0.032, 8, 6).translate(x + Math.sin(i * 2.4) * 0.09, y + h * 0.75 * t, z + Math.cos(i * 2.4) * 0.09))
  }
}

const MODELS = {
  bed(k, w, d, h) {
    for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) {
      k.tube("steel", [[x, 0, -d / 2 + 0.05], [x, x < 0 ? h : h * 0.72, -d / 2 + 0.05], [x, x < 0 ? h : h * 0.72, d / 2 - 0.05], [x, 0, d / 2 - 0.05]], 0.02, { tight: true, div: 24 })
      k.box(k.skin.accent, x - 0.012, 0.42, -d / 2 + 0.08, x + 0.012, x < 0 ? h - 0.07 : h * 0.62, d / 2 - 0.08, 0.008)
    }
    k.box("steel", -w / 2 + 0.03, 0.33, -d / 2 + 0.05, w / 2 - 0.03, 0.42, d / 2 - 0.05)
    mattress(k, -w / 2 + 0.05, w / 2 - 0.05, 0.42, -d / 2 + 0.05, d / 2 - 0.05, k.skin.soft)
    k.tube("steel", [[-0.1, 0.45, d / 2 - 0.03], [-0.1, 0.72, d / 2 - 0.03], [0.5, 0.72, d / 2 - 0.03], [0.5, 0.45, d / 2 - 0.03]], 0.012, { tight: true, div: 20 })
    k.box("dark", -0.5, 0.12, -0.2, 0.5, 0.33, 0.2)
  },
  bunk(k, w, d, h) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("dark", x * (w / 2) - x * 0.06, 0, z * (d / 2) - z * 0.06, (x * w) / 2, h, (z * d) / 2)
    for (const y of [0.32, 1.32]) {
      k.box(k.skin.body, -w / 2, y, -d / 2, w / 2, y + 0.1, d / 2)
      mattress(k, -w / 2 + 0.07, w / 2 - 0.07, y + 0.1, -d / 2 + 0.06, d / 2 - 0.05, y < 1 ? k.skin.soft : "cloth")
      k.box("lit", -w / 2 + 0.2, y + 0.52, -d / 2 + 0.01, -w / 2 + 0.5, y + 0.55, -d / 2 + 0.05, 0.004)
      k.light(-w / 2 + 0.35, y + 0.48, -d / 2 + 0.15, [1, 0.8, 0.55], 0.35, 2.2)
    }
    k.pic("crew", 0.25, 0.92, -d / 2 + 0.012, 0.34, 0.17)
    k.pic("station", 0.5, 1.72, -d / 2 + 0.012, 0.4, 0.2)
    k.box(k.skin.body, -w / 2, 0.32, -d / 2, w / 2, h, -d / 2 + 0.01, 0)
    for (let y = 0.3; y < 1.4; y += 0.27) k.cyl("steel", w / 2 - 0.42, y, d / 2 + 0.0, 0.012, 0.34, "x", 6)
    k.tube("steel", [[w / 2 - 0.42, 0, d / 2], [w / 2 - 0.42, 1.6, d / 2]], 0.014, { div: 2 })
    k.tube("steel", [[w / 2 - 0.08, 0, d / 2], [w / 2 - 0.08, 1.6, d / 2]], 0.014, { div: 2 })
    k.block("red", -0.5, 0, d / 2 - 0.2, 0.5, 0.26, 0.34, 0.03)
  },
  sofa(k, w, d, h) {
    const c = k.skin.soft
    k.box("dark", -w / 2 + 0.05, 0.06, -d / 2 + 0.05, w / 2 - 0.05, 0.16, d / 2 - 0.05)
    k.box(c, -w / 2 + 0.02, 0.14, -d / 2 + 0.02, w / 2 - 0.02, 0.3, d / 2 - 0.03, 0.03)
    for (const x of [-1, 1]) k.box(c, x * (w / 2 - 0.19), 0.16, -d / 2 + 0.03, (x * w) / 2, 0.58, d / 2 - 0.02, 0.05)
    for (const x of [-1, 1]) {
      pillow(k, c, x * (w / 4 - 0.09), 0.36, 0.06, w / 2 - 0.2, 0.2, d - 0.28)
      k.at(x * (w / 4 - 0.09), 0.62, -d / 2 + 0.2, 0, () => pillow(k, c, 0, 0, 0, w / 2 - 0.2, 0.42, 0.24), -0.16)
    }
    k.at(-w / 2 + 0.42, 0.56, 0.02, 0.4, () => pillow(k, k.skin.accent, 0, 0, 0, 0.36, 0.34, 0.14), -0.5)
    k.box("blanket", w / 2 - 0.62, 0.45, -0.1, w / 2 - 0.2, 0.475, d / 2 - 0.02, 0.01)
  },
  table(k, w, d, h) {
    // a table with a bench each side
    const td = 0.8
    k.box("wood", -w / 2, h - 0.045, -td / 2, w / 2, h, td / 2, 0.015)
    k.box("dark", -w / 2 + 0.1, h - 0.1, -td / 2 + 0.08, w / 2 - 0.1, h - 0.045, td / 2 - 0.08)
    for (const x of [-1, 1]) {
      k.block("dark", x * (w / 2 - 0.25), 0, 0, 0.08, h - 0.1, 0.1)
      k.block("dark", x * (w / 2 - 0.25), 0, 0, 0.1, 0.035, 0.66)
    }
    for (const z of [-1, 1]) {
      k.box(k.skin.soft, -w / 2 + 0.06, 0.42, z * (d / 2 - 0.34), w / 2 - 0.06, 0.47, z * (d / 2 - 0.02), 0.015)
      for (const x of [-1, 1]) k.block("dark", x * (w / 2 - 0.3), 0, z * (d / 2 - 0.18), 0.05, 0.42, 0.24)
    }
    for (const [x, z, c] of [[-0.6, 0.2, "white"], [0.1, -0.22, "white"], [0.62, 0.16, "white"]]) {
      k.lathe(c, x, h, z, [[0, 0], [0.08, 0], [0.12, 0.018], [0.112, 0.018], [0.075, 0.008], [0, 0.008]], 14)
      k.box("steel", x + 0.15, h, z - 0.08, x + 0.165, h + 0.004, z + 0.08, 0)
    }
    mug(k, -0.3, h, -0.15, "red")
    mug(k, 0.38, h, 0.2, "teal")
    bottle(k, 0, h, 0.05, "glass", 0.26)
  },
  desk(k, w, d, h) {
    k.box(k.skin.body, -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, 0.01)
    k.box("dark", -w / 2 + 0.03, 0, -d / 2 + 0.05, -w / 2 + 0.07, h - 0.04, d / 2 - 0.08)
    k.box(k.skin.body, w / 2 - 0.5, 0.04, -d / 2 + 0.05, w / 2 - 0.03, h - 0.04, d / 2 - 0.06)
    drawers(k, k.skin.body, w / 2 - 0.5, w / 2 - 0.03, 0.05, h - 0.05, d / 2 - 0.06, 1, 3)
    monitor(k, -0.42, h + 0.3, -d / 2 + 0.22, 0.56, 0.28, -0.08)
    monitor(k, 0.24, h + 0.3, -d / 2 + 0.2, 0.56, 0.28, -0.08)
    for (const x of [-0.42, 0.24]) k.block("black", x, h, -d / 2 + 0.17, 0.2, 0.14, 0.12)
    k.box("black", -0.42, h, 0.08, 0.02, h + 0.02, 0.22, 0.006)
    mug(k, 0.52, h, 0.16, "orange")
    k.block("white", 0.72, h, 0, 0.21, 0.03, 0.29, 0.004)
  },
  counter(k, w, d, h) {
    k.box("dark", -w / 2 + 0.02, 0, -d / 2, w / 2 - 0.02, 0.09, d / 2 - 0.07)
    k.box(k.skin.body, -w / 2, 0.09, -d / 2, w / 2, h - 0.04, d / 2 - 0.03)
    drawers(k, k.skin.body, -w / 2, w / 2, 0.1, h - 0.05, d / 2 - 0.03, 4, 2)
    k.box("steel", -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2, 0.008)
    k.box("black", 0.3, h - 0.002, -0.16, 0.85, h + 0.003, 0.18, 0)
    k.tube("steel", [[0.58, h, -0.22], [0.58, h + 0.26, -0.22], [0.58, h + 0.3, -0.12], [0.58, h + 0.22, -0.06]], 0.012, { div: 14 })
    stock(k, -w / 2 + 0.05, 0.1, h, -0.12, 0.2, 0.18)
    k.box("white", -0.95, h, 0.06, -0.62, h + 0.02, 0.24, 0.004)
  },
  bench(k, w, d, h) {
    k.box("white", -w / 2, h - 0.045, -d / 2, w / 2, h, d / 2, 0.01)
    legs(k, "steel", w, d, h - 0.045, 0.025)
    k.box("steel", -w / 2 + 0.05, 0.2, -d / 2 + 0.05, w / 2 - 0.05, 0.225, d / 2 - 0.05, 0.006)
    stock(k, -w / 2 + 0.1, w / 2 - 0.1, 0.225, 0, 0.3, 0.3)
    k.box(k.skin.body, w / 2 - 0.62, 0.26, -d / 2 + 0.06, w / 2 - 0.05, h - 0.05, d / 2 - 0.05)
    drawers(k, k.skin.body, w / 2 - 0.62, w / 2 - 0.05, 0.27, h - 0.06, d / 2 - 0.05, 1, 3)
    // a microscope, tubes in a stand, a beaker, a screen
    k.block("black", -0.8, h, -0.05, 0.18, 0.03, 0.24)
    k.box("white", -0.83, h + 0.03, -0.16, -0.77, h + 0.32, -0.1)
    k.at(-0.8, h + 0.34, -0.06, 0, () => k.cyl("black", 0, -0.16, 0, 0.028, 0.3, "y", 10), 0.5)
    k.block("white", -0.35, h, 0.08, 0.32, 0.05, 0.09)
    for (let i = 0; i < 6; i++) k.cyl(pick(k, ["ledB", "glass", "ledA", "glass", "tomato"]), -0.48 + i * 0.05, h + 0.04, 0.08, 0.011, 0.11, "y", 7)
    k.lathe("glass", 0.02, h, 0.16, [[0, 0], [0.055, 0], [0.055, 0.12], [0.05, 0.12], [0.05, 0.008], [0, 0.008]], 12)
    monitor(k, 0.55, h + 0.24, -0.18, 0.5, 0.25)
    k.block("black", 0.55, h, -0.22, 0.2, 0.1, 0.12)
  },
  workbench(k, w, d, h) {
    k.box("wood", -w / 2, h - 0.07, -d / 2, w / 2, h, d / 2, 0.012)
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.block("olive", x * (w / 2 - 0.07), 0, z * (d / 2 - 0.07), 0.09, h - 0.07, 0.09)
    k.box("olive", -w / 2 + 0.05, 0.18, -d / 2 + 0.05, w / 2 - 0.05, 0.21, d / 2 - 0.05)
    k.block("red", -0.7, 0.21, 0, 0.5, 0.26, 0.4, 0.02)
    k.block("yellow", 0.1, 0.21, 0.05, 0.44, 0.2, 0.36, 0.02)
    // vice, grinder, scattered tools
    k.block("navy", w / 2 - 0.3, h, d / 2 - 0.18, 0.16, 0.12, 0.2, 0.015)
    k.box("steel", w / 2 - 0.38, h + 0.06, d / 2 - 0.08, w / 2 - 0.22, h + 0.16, d / 2 - 0.05)
    k.cyl("steel", w / 2 - 0.3, h + 0.09, d / 2 - 0.05, 0.012, 0.05, "z", 8)
    k.cyl("dark", 0.05, h + 0.13, -0.18, 0.09, 0.34, "x", 14)
    for (const x of [0.02, 0.37]) k.cyl("grey", x, h + 0.13, -0.18, 0.11, 0.03, "x", 18)
    k.block("dark", 0.22, h, -0.18, 0.22, 0.06, 0.16)
    k.at(-0.6, h + 0.012, 0.12, 0.5, () => {
      k.box("steel", -0.15, -0.008, -0.012, 0.12, 0.008, 0.012, 0.004)
      k.ring("steel", 0.14, 0, 0, 0.026, 0.01, 12)
    })
    k.at(-0.2, h + 0.014, 0.2, -0.3, () => {
      k.cyl("red", -0.1, 0, 0, 0.014, 0.1, "x", 8)
      k.cyl("steel", 0, 0, 0, 0.005, 0.16, "x", 6)
    })
  },
  optable(k, w, d, h) {
    // an optical table: a honeycomb slab on air legs, mirrors, and a beam bouncing between them
    k.box("steel", -w / 2, h - 0.17, -d / 2, w / 2, h, d / 2, 0.01)
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("dark", x * (w / 2 - 0.25), 0, z * (d / 2 - 0.2), 0.1, h - 0.17, "y", 14)
    const m = [[-1, 0.25], [-0.25, -0.3], [0.4, 0.28], [0.98, -0.25]]
    m.forEach(([x, z], i) => {
      k.cyl("dark", x, h, z, 0.028, 0.02, "y", 12)
      k.cyl("steel", x, h, z, 0.008, 0.12, "y", 8)
      k.at(x, h + 0.14, z, i * 1.3, () => k.cyl("glass", 0, 0, -0.008, 0.035, 0.016, "z", 14))
      const n = m[i + 1]
      if (!n) return
      const l = Math.hypot(n[0] - x, n[1] - z)
      k.at(x, h + 0.14, z, Math.atan2(n[0] - x, n[1] - z), () => k.box([k.skin.beam, 1, 0, 4], -0.003, -0.003, 0, 0.003, 0.003, l, 0))
    })
    k.block("black", -1.02, h, 0.02, 0.2, 0.12, 0.36, 0.01)
    k.block("dark", 0.75, h, 0.3, 0.42, 0.18, 0.26, 0.01)
    k.pic("spectrum", 0.75, h + 0.09, 0.436, 0.3, 0.14, 1.2)
    k.light(0, h + 0.3, 0, new THREE.Color(k.skin.beam).toArray(), 0.25, 2.5)
  },
  cabinet(k, w, d, h) {
    k.box(k.skin.body, -w / 2, 0.06, -d / 2, w / 2, h, d / 2 - 0.02)
    k.box("dark", -w / 2 + 0.03, 0, -d / 2 + 0.02, w / 2 - 0.03, 0.06, d / 2 - 0.05)
    for (const x of [-1, 1]) {
      // glass-fronted above, panelled below
      const [a, b] = x < 0 ? [-w / 2 + 0.01, -0.004] : [0.004, w / 2 - 0.01]
      k.box(k.skin.body, a, 0.08, d / 2 - 0.02, b, 0.86, d / 2, 0.01)
      k.box("black", a + 0.03, 0.92, d / 2 - 0.022, b - 0.03, h - 0.05, d / 2 - 0.012, 0)
      for (const y of [0.92, 1.3, 1.68]) stock(k, a + 0.04, b - 0.03, y, d / 2 - 0.03, 0.24, 0.03)
      for (const y of [1.28, 1.66]) k.box("steel", a + 0.03, y, d / 2 - 0.02, b - 0.03, y + 0.015, d / 2, 0.003)
      for (const [x0, x1] of [[a, a + 0.035], [b - 0.035, b]]) k.box(k.skin.body, x0, 0.88, d / 2 - 0.02, x1, h - 0.01, d / 2 + 0.004, 0.006)
      k.box("steel", x * 0.05 - 0.008, 1.02, d / 2, x * 0.05 + 0.008, 1.24, d / 2 + 0.025, 0.005)
      k.box("steel", x * 0.05 - 0.008, 0.55, d / 2, x * 0.05 + 0.008, 0.75, d / 2 + 0.025, 0.005)
    }
    k.pic("cross", -w / 4, 0.5, d / 2 + 0.003, 0.2, 0.2)
  },
  shelf(k, w, d, h) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("steel", x * (w / 2) - x * 0.04, 0, z * (d / 2) - z * 0.04, (x * w) / 2, h, (z * d) / 2, 0.006)
    const rows = [0.12, 0.6, 1.08, 1.56, 2.02]
    rows.forEach((y, i) => {
      k.box("steel", -w / 2 + 0.01, y, -d / 2 + 0.01, w / 2 - 0.01, y + 0.025, d / 2 - 0.01, 0.005)
      if (i === 4) return
      if (k.rnd() < 0.35) k.pic("books", 0, y + 0.18, 0.05, w - 0.16, 0.31)
      else stock(k, -w / 2 + 0.05, w / 2 - 0.05, y + 0.025, 0, 0.34, d - 0.12)
    })
    k.block(k.skin.accent, -w / 4, 2.045, 0, 0.5, 0.05, 0.3, 0.02)
  },
  lockers(k, w, d, h) {
    const n = 4
    k.box(k.skin.body, -w / 2, 0.05, -d / 2, w / 2, h, d / 2 - 0.025)
    k.box("dark", -w / 2 + 0.02, 0, -d / 2 + 0.02, w / 2 - 0.02, 0.05, d / 2 - 0.05)
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + (i * w) / n
      const x1 = x0 + w / n
      const c = i === 2 ? k.skin.accent : k.skin.body
      k.box(c, x0 + 0.008, 0.07, d / 2 - 0.025, x1 - 0.008, h - 0.02, d / 2, 0.01)
      for (let j = 0; j < 5; j++) k.box("black", x0 + 0.1, h - 0.24 - j * 0.035, d / 2, x1 - 0.1, h - 0.225 - j * 0.035, d / 2 + 0.003, 0)
      k.box("steel", x1 - 0.075, 0.95, d / 2, x1 - 0.05, 1.12, d / 2 + 0.028, 0.006)
      k.box("cream", x0 + 0.13, 1.5, d / 2, x1 - 0.13, 1.56, d / 2 + 0.004, 0)
    }
    k.pic("crew", -w / 2 + w / 8, 1.32, d / 2 + 0.004, 0.24, 0.12)
  },
  fridge(k, w, d, h) {
    k.box("steel", -w / 2, 0.05, -d / 2, w / 2, h, d / 2 - 0.05, 0.02)
    k.box("dark", -w / 2 + 0.03, 0, -d / 2 + 0.03, w / 2 - 0.03, 0.05, d / 2 - 0.08)
    for (const [y0, y1] of [[0.08, 0.98], [1, h - 0.16]]) {
      k.box("white", -w / 2 + 0.01, y0, d / 2 - 0.05, w / 2 - 0.01, y1, d / 2 - 0.005, 0.02)
      k.box("steel", w / 2 - 0.12, y0 + 0.2, d / 2 - 0.005, w / 2 - 0.08, y1 - 0.2, d / 2 + 0.035, 0.01)
    }
    k.box("black", -w / 2 + 0.05, h - 0.13, d / 2 - 0.05, w / 2 - 0.05, h - 0.03, d / 2 - 0.02)
    k.box("ledB", -0.1, h - 0.1, d / 2 - 0.02, 0.1, h - 0.065, d / 2 - 0.012, 0)
    k.pic("menu", -0.14, 1.5, d / 2 + 0.001, 0.44, 0.22)
    k.pic("notes", -0.1, 0.76, d / 2 + 0.001, 0.36, 0.18)
  },
  suits(k, w, d, h) {
    // the dive suits, hung up: helmets on the shelf, boots below
    k.box("dark", -w / 2, 0, -d / 2, w / 2, 0.08, d / 2 - 0.05)
    k.box(k.skin.body, -w / 2, 0.08, -d / 2, w / 2, h, -d / 2 + 0.05)
    k.box("dark", -w / 2, h - 0.38, -d / 2, w / 2, h - 0.34, d / 2 - 0.1)
    for (const x of [-1, 1]) k.box("dark", x * (w / 2 - 0.05), 0.08, -d / 2, (x * w) / 2, h, d / 2 - 0.08)
    k.cyl("steel", -w / 2 + 0.05, h - 0.46, 0, 0.014, w - 0.1, "x", 8)
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 0.33 + i * 0.58
      const c = i === 1 ? "yellow" : "orange"
      if (i === 3) continue // one is missing: Ozan's
      pillow(k, c, x, 1.32, 0.0, 0.44, 0.64, 0.26)
      for (const s of [-1, 1]) {
        k.at(x + s * 0.23, 1.55, 0, 0, () => pillow(k, c, 0, -0.27, 0, 0.14, 0.62, 0.16), 0.05, s * 0.12)
        pillow(k, c, x + s * 0.1, 0.72, 0, 0.18, 0.78, 0.2)
        k.block("black", x + s * 0.1, 0.08, 0.06, 0.12, 0.14, 0.28, 0.03)
      }
      k.box("black", x - 0.05, 1.05, 0.12, x + 0.05, 1.5, 0.135, 0.004)
      k.geo("white", new THREE.SphereGeometry(0.15, 14, 10).translate(x, h - 0.2, 0))
      k.geo("glass", new THREE.SphereGeometry(0.115, 12, 8).scale(1, 0.8, 1).translate(x, h - 0.2, 0.055))
    }
    k.pic("label", w / 2 - 0.33, 1.5, -d / 2 + 0.052, 0.34, 0.17)
  },
  rack(k, w, d, h) {
    k.box("black", -w / 2, 0, -d / 2, w / 2, 0.07, d / 2)
    for (const x of [-1, 1]) k.box("dark", x * (w / 2 - 0.035), 0.05, -d / 2, (x * w) / 2, h, d / 2 - 0.01)
    k.box("dark", -w / 2, h - 0.05, -d / 2, w / 2, h, d / 2 - 0.01)
    k.box("black", -w / 2 + 0.03, 0.05, -d / 2, w / 2 - 0.03, h - 0.05, d / 2 - 0.1, 0)
    units(k, w - 0.1, 0.09, h - 0.06, d / 2 - 0.05)
    k.box([k.skin.glow, 1, 0, 2.5], -w / 2 + 0.008, 0.1, d / 2 - 0.012, -w / 2 + 0.018, h - 0.08, d / 2 - 0.004, 0)
    k.light(0, 1.2, d / 2 + 0.15, new THREE.Color(k.skin.glow).toArray(), 0.15, 2)
  },
  radio(k, w, d, h) {
    k.box(k.skin.body, -w / 2, 0, -d / 2, w / 2, 0.75, d / 2 - 0.05)
    drawers(k, k.skin.body, -w / 2, w / 2, 0.06, 0.62, d / 2 - 0.05, 2, 2)
    k.box("dark", -w / 2, 0.72, -d / 2, w / 2, 0.76, d / 2, 0.01)
    k.box(k.skin.body, -w / 2, 0.76, -d / 2, w / 2, h, d / 2 - 0.35)
    const z = d / 2 - 0.35
    k.pic("radar", -0.42, 1.68, z + 0.004, 0.56, 0.28, 1.5)
    k.pic("wave", 0.32, 1.68, z + 0.004, 0.56, 0.28, 1.5)
    for (let i = 0; i < 5; i++) dial(k, -0.62 + i * 0.2, 1.36, z, 0.055)
    for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) k.cyl(k.rnd() < 0.3 ? pick(k, ["ledA", "ledG", "ledR"]) : "steel", -0.66 + i * 0.13, 0.92 + r * 0.11, z, 0.016, 0.025, "z", 8)
    k.tube("rubber", [[0.5, 1.2, z + 0.02], [0.62, 1, z + 0.1], [0.56, 0.82, z + 0.18], [0.44, 0.78, z + 0.2]], 0.009, { div: 14 })
    k.box("black", 0.36, 0.765, z + 0.16, 0.46, 0.8, z + 0.3, 0.01)
    k.light(0, 1.6, z + 0.3, [0.5, 0.95, 0.75], 0.35, 2.6)
  },
  corerack(k, w, d, h) {
    // ice cores on cradles, every one labelled by hand
    for (const x of [-1, 0, 1]) {
      k.box("dark", x * (w / 2 - 0.03) - 0.025, 0, -d / 2, x * (w / 2 - 0.03) + 0.025, h, -d / 2 + 0.06)
      for (let r = 0; r < 6; r++) k.box("dark", x * (w / 2 - 0.03) - 0.02, 0.22 + r * 0.37, -d / 2 + 0.05, x * (w / 2 - 0.03) + 0.02, 0.25 + r * 0.37, d / 2 - 0.03, 0.005)
    }
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 3; c++) {
        if (k.rnd() < 0.16) continue
        const y = 0.31 + r * 0.37
        const z = -d / 2 + 0.13 + c * 0.125
        const len = w * (0.7 + k.rnd() * 0.26)
        k.cyl("ice", -len / 2, y, z, 0.055, len, "x", 10)
        k.cyl(pick(k, ["orange", "teal", "white", "yellow"]), -len / 2 - 0.004, y, z, 0.058, 0.03, "x", 10)
      }
    k.pic("label", w / 4, 1.27, d / 2 - 0.028, 0.22, 0.11)
    k.pic("label", -w / 4, 2.0, d / 2 - 0.028, 0.22, 0.11)
    k.light(0, 1.2, d / 2 + 0.1, [0.6, 0.85, 1], 0.12, 1.8)
  },
  coldshelf(k, w, d, h) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("steel", x * (w / 2) - x * 0.045, 0, z * (d / 2) - z * 0.045, (x * w) / 2, h, (z * d) / 2, 0.006)
    for (const y of [0.14, 0.78, 1.42, 2.1]) {
      for (let i = 0; i < 7; i++) k.box("steel", -w / 2 + 0.02, y, -d / 2 + 0.03 + i * 0.085, w / 2 - 0.02, y + 0.012, -d / 2 + 0.05 + i * 0.085, 0)
      if (y > 2) continue
      for (let x = -w / 2 + 0.08; x < w / 2 - 0.3; ) {
        const bw = 0.28 + k.rnd() * 0.24
        if (x + bw > w / 2 - 0.05) break
        const bh = 0.22 + k.rnd() * 0.26
        k.box(pick(k, ["white", "white", "navy", "cream", "teal"]), x, y + 0.014, -d / 2 + 0.07, x + bw, y + bh, d / 2 - 0.08, 0.02)
        if (k.rnd() < 0.7) k.pic(k.rnd() < 0.5 ? "cold" : "label", x + bw / 2, y + bh * 0.55, d / 2 - 0.077, 0.2, 0.1)
        x += bw + 0.03 + (k.rnd() < 0.2 ? 0.2 : 0)
      }
    }
    // the blue thermos, found
    k.lathe("navy", w / 2 - 0.16, 1.434, 0.12, [[0, 0], [0.045, 0], [0.045, 0.2], [0.03, 0.23], [0.03, 0.29], [0, 0.29]], 12)
  },
  drawers(k, w, d, h) {
    k.box(k.skin.body, -w / 2, 0.04, -d / 2, w / 2, h, d / 2 - 0.02, 0.015)
    drawers(k, k.skin.body, -w / 2 + 0.01, w / 2 - 0.01, 0.06, h - 0.06, d / 2 - 0.02, 3, 5)
    k.block("white", -0.35, h, 0, 0.36, 0.16, 0.3, 0.02)
    k.block("steel", 0.25, h, -0.05, 0.4, 0.05, 0.3)
    bottle(k, 0.55, h, 0.1, "teal")
  },
  iv(k, w, d, h) {
    for (let i = 0; i < 5; i++) k.at(0, 0.05, 0, (i / 5) * Math.PI * 2, () => {
      k.box("steel", -0.015, -0.01, 0, 0.015, 0.015, 0.22, 0.004)
      k.cyl("rubber", -0.012, -0.022, 0.21, 0.026, 0.024, "x", 10)
    })
    k.cyl("steel", 0, 0.04, 0, 0.014, h - 0.1, "y", 8)
    k.tube("steel", [[-0.12, h - 0.1, 0], [-0.12, h - 0.05, 0], [0.12, h - 0.05, 0], [0.12, h - 0.1, 0]], 0.008, { tight: true, div: 14 })
    pillow(k, "glass", -0.12, h - 0.24, 0, 0.13, 0.26, 0.05)
    k.tube("glass", [[-0.12, h - 0.36, 0], [-0.1, 1.1, 0.06], [0.05, 0.8, 0.1], [0.12, 0.95, 0.04]], 0.005, { div: 16, seg: 5 })
    k.block("white", 0.02, 1.1, 0.05, 0.16, 0.24, 0.1, 0.015)
    k.box("ledG", -0.03, 1.25, 0.1, 0.07, 1.3, 0.105, 0)
  },
  toolchest(k, w, d, h) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("rubber", x * (w / 2 - 0.1) - 0.02, 0.05, z * (d / 2 - 0.08), 0.05, 0.04, "x", 12)
    k.box("red", -w / 2, 0.1, -d / 2, w / 2, h, d / 2 - 0.02, 0.018)
    drawers(k, "red", -w / 2 + 0.02, w / 2 - 0.02, 0.12, h - 0.06, d / 2 - 0.02, 1, 6)
    k.box("rubber", -w / 2 + 0.02, h, -d / 2 + 0.02, w / 2 - 0.02, h + 0.008, d / 2 - 0.04, 0)
    k.box("steel", w / 2 + 0.02, h - 0.13, -0.16, w / 2 + 0.035, h - 0.11, 0.16, 0.004)
    for (const z of [-0.15, 0.13]) k.box("steel", w / 2 - 0.01, h - 0.13, z, w / 2 + 0.03, h - 0.11, z + 0.02, 0)
  },
  drill(k, w, d, h) {
    k.box("dark", -w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, 0.08, d / 2 - 0.05, 0.02)
    k.cyl("steel", 0, 0.08, -d / 2 + 0.2, 0.05, h - 0.3, "y", 14)
    k.cyl("grey", 0, 0.82, 0.08, 0.2, 0.05, "y", 20)
    k.box("grey", -0.05, 0.82, -0.15, 0.05, 0.88, 0.05)
    k.box("green", -0.16, h - 0.5, -d / 2 + 0.08, 0.16, h - 0.08, 0.2, 0.04)
    k.cyl("steel", 0, h - 0.68, 0.1, 0.035, 0.2, "y", 12, 0.05)
    k.cyl("steel", 0, h - 0.92, 0.1, 0.008, 0.26, "y", 8)
    k.cyl("dark", 0, h - 0.1, -d / 2 + 0.2, 0.1, 0.1, "y", 16)
    for (let i = 0; i < 3; i++) k.at(0.17, h - 0.3, 0.02, 0, () => {
      k.cyl("steel", 0, 0, 0, 0.008, 0.2, "y", 6)
      k.geo("black", new THREE.SphereGeometry(0.018, 8, 6).translate(0, 0.2, 0))
    }, (i * Math.PI * 2) / 3)
  },
  engine(k, w, d, h) {
    // a snowcat engine on its stand, half taken apart
    k.box("yellow", -w / 2 + 0.05, 0.1, -d / 2 + 0.08, -w / 2 + 0.13, 0.5, d / 2 - 0.08)
    k.box("yellow", w / 2 - 0.13, 0.1, -d / 2 + 0.08, w / 2 - 0.05, 0.5, d / 2 - 0.08)
    for (const z of [-1, 1]) k.box("yellow", -w / 2 + 0.03, 0.04, z * (d / 2 - 0.12) - 0.04, w / 2 - 0.03, 0.12, z * (d / 2 - 0.12) + 0.04)
    k.box("grey", -0.46, 0.42, -0.2, 0.46, 0.86, 0.2, 0.03)
    k.box("dark", -0.4, 0.3, -0.16, 0.4, 0.42, 0.16, 0.03)
    for (const s of [-1, 1]) {
      k.at(0, 0.86, s * 0.12, 0, () => k.box("red", -0.42, 0, -0.08, 0.42, 0.14, 0.08, 0.02), s * 0.5)
      for (let i = 0; i < 4; i++) k.tube("copper", [[-0.33 + i * 0.22, 0.72, s * 0.2], [-0.33 + i * 0.22, 0.7, s * 0.31], [-0.33 + i * 0.22, 0.5, s * 0.34]], 0.032, { div: 8 })
      k.cyl("copper", -0.45, 0.48, s * 0.34, 0.042, 0.9, "x", 10)
    }
    k.cyl("steel", 0.46, 0.62, 0, 0.17, 0.05, "x", 20)
    k.cyl("rubber", 0.51, 0.62, 0, 0.1, 0.03, "x", 16)
    k.cyl("dark", -0.16, 1.0, 0, 0.17, 0.12, "y", 18)
    k.block("steel", 0.42, 0.02, 0.32, 0.3, 0.05, 0.16)
  },
  reel(k, w, d, h) {
    for (const x of [-1, 1]) {
      k.cyl("wood", x > 0 ? w / 2 - 0.2 : -w / 2 + 0.14, h / 2 + 0.02, 0, h / 2 - 0.02, 0.06, "x", 26)
      k.cyl("steel", x > 0 ? w / 2 - 0.14 : -w / 2 + 0.11, h / 2 + 0.02, 0, 0.07, 0.03, "x", 12)
    }
    for (let i = 0; i < 7; i++) k.at(-w / 2 + 0.25 + i * 0.095, h / 2 + 0.02, 0, 0, () => k.ring(i % 3 ? "rubber" : "orange", 0, 0, 0, h * 0.3 + (i % 2) * 0.03, 0.045, 20), 0, Math.PI / 2)
    k.tube("rubber", [[0.2, h * 0.3, d / 2 - 0.12], [0.25, 0.08, d / 2 - 0.02], [0.1, 0.03, d / 2 + 0.05], [-0.2, 0.03, d / 2 + 0.02]], 0.035, { div: 16 })
    for (const z of [-1, 1]) k.block("wood", 0, 0, z * 0.32, w - 0.25, 0.07, 0.08)
  },
  tanks(k, w, d, h) {
    k.box("dark", -w / 2, 0, -d / 2, w / 2, 0.06, d / 2)
    for (const y of [0.5, 1.05]) k.box("dark", -w / 2, y, -d / 2, w / 2, y + 0.05, -d / 2 + 0.05)
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 0.17 + i * 0.29
      const c = ["yellow", "white", "yellow", "teal"][i]
      k.lathe(c, x, 0.06, 0, [[0, 0], [0.1, 0], [0.115, 0.03], [0.115, 1.08], [0.09, 1.18], [0.04, 1.23], [0.04, 1.27], [0, 1.27]], 16)
      k.block("steel", x, 1.33, 0, 0.07, 0.07, 0.07)
      wheel(k, "black", x, 1.44, 0, 0.04)
      k.box("black", x - 0.12, 0.72, -0.12, x + 0.12, 0.76, 0.12, 0.004)
    }
    k.tube("steel", [[-w / 2 + 0.17, 1.36, 0.04], [-w / 2 + 0.17, 1.36, 0.16], [w / 2 - 0.16, 1.36, 0.16], [w / 2 - 0.16, 1.36, 0.04]], 0.012, { tight: true, div: 20 })
  },
  watertank(k, w, d, h) {
    const r = w / 2 - 0.04
    for (let i = 0; i < 3; i++) k.at(0, 0, 0, (i / 3) * Math.PI * 2, () => k.block("dark", 0, 0, r - 0.1, 0.1, 0.24, 0.1))
    k.lathe(k.skin.tank, 0, 0.2, 0, [[0, 0], [r * 0.7, 0.02], [r, 0.12], [r, h - 0.42], [r * 0.7, h - 0.26], [0.14, h - 0.22], [0.14, h - 0.2], [0, h - 0.2]], 26)
    for (const y of [0.55, 1.1, 1.65]) k.ring("steel", 0, y, 0, r + 0.004, 0.014, 26)
    k.tube("steel", [[0.12, 0.42, r - 0.02], [0.12, 0.42, r + 0.07], [0.12, 1.75, r + 0.07], [0.12, 1.75, r - 0.02]], 0.016, { tight: true, div: 20 })
    k.cyl("ledB", 0.12, 0.44, r + 0.07, 0.011, 0.9, "y", 6)
    k.cyl("steel", -0.12, 0.36, r - 0.02, 0.035, 0.12, "z", 10)
    wheel(k, "red", -0.12, 0.36, r + 0.1, 0.06)
  },
  barrels(k, w, d) {
    for (const [x, z, c] of [[-0.32, 0.02, k.skin.tank], [0.32, -0.02, "orange"]])
      k.lathe(c, x, 0, z, [[0, 0], [0.27, 0], [0.285, 0.02], [0.285, 0.3], [0.3, 0.315], [0.3, 0.33], [0.285, 0.345], [0.285, 0.6], [0.3, 0.615], [0.3, 0.63], [0.285, 0.645], [0.285, 0.93], [0.27, 0.95], [0.255, 0.95], [0.25, 0.925], [0, 0.925]], 22)
    k.cyl("steel", -0.2, 0.925, 0.1, 0.03, 0.02, "y", 10)
    k.at(0.32, 0.46, 0.266, 0, () => k.pic("volt", 0, 0, 0.022, 0.18, 0.18))
  },
  generator(k, w, d, h) {
    k.box("dark", -w / 2, 0, -d / 2, w / 2, 0.16, d / 2, 0.02)
    k.box(k.skin.body, -w / 2 + 0.05, 0.16, -d / 2 + 0.08, 0.35, h - 0.12, d / 2 - 0.08, 0.04)
    k.cyl("grey", 0.35, 0.85, 0, 0.56, 0.75, "x", 26)
    for (let i = 0; i < 6; i++) k.at(0.42 + i * 0.12, 0.85, 0, 0, () => k.ring("dark", 0, 0, 0, 0.57, 0.018, 26), 0, Math.PI / 2)
    k.cyl("copper", 1.1, 0.85, 0, 0.2, 0.12, "x", 18)
    // louvres, a panel, an exhaust with a warm joint, and the hum of a status bar
    for (let i = 0; i < 9; i++) k.at(-0.75, 0.42 + i * 0.085, d / 2 - 0.08, 0, () => k.box("dark", -0.38, 0, 0, 0.38, 0.05, 0.02, 0.004), 0.5)
    k.box("dark", -0.2, 0.5, d / 2 - 0.08, 0.25, 1.35, d / 2 - 0.05, 0.01)
    k.pic("power", 0.025, 1.18, d / 2 - 0.046, 0.38, 0.19, 1.4)
    for (let i = 0; i < 4; i++) k.cyl(["ledG", "ledG", "ledA", "steel"][i], -0.12 + i * 0.1, 0.95, d / 2 - 0.05, 0.02, 0.02, "z", 10)
    k.box("red", -0.03, 0.62, d / 2 - 0.05, 0.08, 0.78, d / 2 - 0.0, 0.01)
    k.tube("steel", [[-0.8, h - 0.14, -0.2], [-0.8, h + 0.25, -0.2], [-0.8, h + 0.5, -0.5], [-0.8, h + 0.6, -0.68]], 0.09, { div: 12, seg: 12 })
    k.ring("copper", -0.8, h - 0.02, -0.2, 0.1, 0.025, 16)
    k.box("ledG", -w / 2 + 0.04, h - 0.2, -0.3, -w / 2 + 0.05, h - 0.17, 0.3, 0)
    k.light(0, 1.2, d / 2 + 0.2, [0.4, 1, 0.6], 0.4, 3)
  },
  transformer(k, w, d, h) {
    k.box("dark", -w / 2, 0, -d / 2, w / 2, 0.1, d / 2)
    k.box(k.skin.body, -w / 2 + 0.08, 0.1, -d / 2 + 0.05, w / 2 - 0.08, h - 0.35, d / 2 - 0.12, 0.02)
    for (let i = 0; i < 11; i++) k.box(k.skin.body, -w / 2 + 0.13 + i * 0.107, 0.25, d / 2 - 0.13, -w / 2 + 0.16 + i * 0.107, h - 0.55, d / 2 - 0.02, 0.004)
    for (let i = 0; i < 3; i++) {
      const x = -0.4 + i * 0.4
      k.lathe("cream", x, h - 0.36, 0, [[0, 0], [0.07, 0], [0.04, 0.05], [0.07, 0.07], [0.04, 0.12], [0.07, 0.14], [0.035, 0.2], [0.035, 0.26], [0, 0.26]], 14)
      k.tube("copper", [[x, h - 0.1, 0], [x, h + 0.2, 0], [x, h + 0.35, -0.3]], 0.016, { div: 10 })
    }
    k.pic("volt", 0, h - 0.47, d / 2 - 0.116, 0.16, 0.16)
  },
  pump(k, w, d, h) {
    k.box("dark", -w / 2, 0, -d / 2, w / 2, 0.14, d / 2, 0.02)
    k.cyl(k.skin.accent, -w / 2 + 0.12, 0.62, 0, 0.32, 0.75, "x", 24)
    for (let i = 0; i < 12; i++) k.at(-w / 2 + 0.5, 0.62, 0, 0, () => k.box(k.skin.accent, -0.32, 0.3, -0.012, 0.32, 0.37, 0.012, 0.003), (i / 12) * Math.PI * 2)
    k.cyl("steel", -0.05, 0.62, 0, 0.07, 0.22, "x", 12)
    k.lathe("grey", 0.45, 0.2, 0, [[0, 0], [0.3, 0], [0.4, 0.16], [0.4, 0.66], [0.3, 0.84], [0, 0.84]], 24)
    k.cyl("grey", 0.45, 1.02, 0, 0.17, h - 1.02 - 0.1, "y", 18)
    for (const y of [1.06, h - 0.14]) k.cyl("steel", 0.45, y, 0, 0.23, 0.04, "y", 18)
    k.cyl("grey", 0.45, 0.6, 0.3, 0.16, d / 2 - 0.36, "z", 18)
    k.cyl("steel", 0.45, 0.6, d / 2 - 0.08, 0.22, 0.04, "z", 18)
    wheel(k, "red", 0.45, 1.3, 0.24, 0.15)
    dial(k, 0.2, 1.24, 0.1, 0.06)
    k.box("ledA", -w / 2 + 0.3, 0.98, 0.14, -w / 2 + 0.44, 1.0, 0.17, 0)
    k.block(k.skin.body, -w / 2 + 0.5, 0.92, 0, 0.3, 0.12, 0.26)
  },
  pipes(k, w, d, h) {
    // a manifold: three mains, risers, valves
    for (const [y, r, c] of [[0.35, 0.13, "steel"], [0.78, 0.1, k.skin.accent], [1.15, 0.07, "copper"]]) {
      k.cyl(c, -w / 2, y, -0.05, r, w, "x", 16)
      for (const x of [-1.05, 0, 1.05]) k.cyl("dark", x - 0.03, y, -0.05, r + 0.035, 0.06, "x", 16)
    }
    for (const x of [-0.6, 0.55]) {
      k.cyl("steel", x, 0.35, -0.05, 0.07, h - 0.35, "y", 12)
      wheel(k, "red", x, 0.98, 0.12, 0.13)
      k.cyl("steel", x, 0.98, -0.02, 0.018, 0.14, "z", 8)
    }
    for (const x of [-1.3, 1.3]) k.box("dark", x - 0.04, 0, -d / 2 + 0.02, x + 0.04, 1.3, d / 2 - 0.25)
    dial(k, 0, 1.3, -0.04, 0.09)
    dial(k, 0.26, 1.3, -0.04, 0.06)
  },
  winch(k, w, d, h) {
    for (const x of [-1, 1]) {
      k.at(x * (w / 2 - 0.1), 0, 0, 0, () => {
        k.box("yellow", -0.05, 0, -d / 2 + 0.05, 0.05, 0.12, d / 2 - 0.05)
        k.at(0, 0.1, -0.24, 0, () => k.box("yellow", -0.045, 0, -0.05, 0.045, h - 0.25, 0.05), 0.34)
        k.at(0, 0.1, 0.24, 0, () => k.box("yellow", -0.045, 0, -0.05, 0.045, h - 0.25, 0.05), -0.34)
      })
    }
    k.cyl("dark", -w / 2 + 0.12, 0.78, 0, 0.34, 0.05, "x", 24)
    k.cyl("dark", w / 2 - 0.17, 0.78, 0, 0.34, 0.05, "x", 24)
    for (let i = 0; i < 10; i++) k.at(-w / 2 + 0.24 + i * 0.1, 0.78, 0, 0, () => k.ring("steel", 0, 0, 0, 0.22, 0.05, 20), 0, Math.PI / 2)
    k.tube("steel", [[0, 0.98, 0.1], [0, 1.2, 0.5], [0, 1.26, 0.6]], 0.02, { div: 6 })
    k.block("grey", 0, 0.12, -0.3, 0.6, 0.3, 0.3, 0.02)
  },
  telescope(k, w, d, h) {
    for (let i = 0; i < 3; i++) k.at(0, 1.1, 0, (i / 3) * Math.PI * 2 + 0.5, () => k.box("wood", -0.03, -1.2, -0.02, 0.03, 0, 0.02, 0.008), -0.45)
    k.cyl("brass", 0, 1.05, 0, 0.07, 0.14, "y", 16)
    k.at(0, 1.36, 0, 0, () => {
      k.cyl("white", 0, 0, -0.55, 0.13, 1.1, "z", 24)
      for (const z of [-0.56, 0.5]) k.cyl("brass", 0, 0, z, 0.14, 0.06, "z", 24)
      k.cyl("glass", 0, 0, 0.55, 0.115, 0.014, "z", 20)
      k.cyl("brass", 0, 0, -0.7, 0.045, 0.16, "z", 14)
      k.cyl("dark", 0, 0.17, -0.35, 0.03, 0.42, "z", 12)
    }, -0.65)
  },
  dish(k, w, d, h) {
    k.cyl("dark", 0, 0, 0, 0.45, 0.08, "y", 24)
    k.cyl("grey", 0, 0.08, 0, 0.11, 1, "y", 16, 0.08)
    k.at(0, 1.3, 0, 0, () => {
      const prof = Array.from({ length: 8 }, (_, i) => [(i / 7) * 0.72, (i / 7) ** 2 * 0.26])
      k.lathe("white", 0, 0, 0, prof, 28)
      k.lathe("grey", 0, -0.012, 0, [...prof].reverse(), 28)
      for (let i = 0; i < 3; i++) k.at(0, 0, 0, (i / 3) * Math.PI * 2, () => k.tube("steel", [[0, 0.2, 0.6], [0, 0.62, 0.02]], 0.01, { div: 2 }))
      k.cyl("red", 0, 0.56, 0, 0.05, 0.12, "y", 12)
    }, 0.75)
  },
  display(k, w, d, h) {
    // a plinth with one of the crew's small things under glass, lit from above
    k.box("dark", -w / 2 + 0.08, 0, -d / 2 + 0.08, w / 2 - 0.08, 0.9, d / 2 - 0.08, 0.02)
    k.box([k.skin.glow, 1, 0, 2], -w / 2 + 0.1, 0.885, d / 2 - 0.085, w / 2 - 0.1, 0.9, d / 2 - 0.074, 0)
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.box("steel", x * (w / 2 - 0.1) - 0.012, 0.9, z * (d / 2 - 0.1) - 0.012, x * (w / 2 - 0.1) + 0.012, h - 0.14, z * (d / 2 - 0.1) + 0.012, 0.003)
    k.box("dark", -w / 2 + 0.06, h - 0.14, -d / 2 + 0.06, w / 2 - 0.06, h, d / 2 - 0.06, 0.02)
    k.box("lit", -0.16, h - 0.15, -0.16, 0.16, h - 0.14, 0.16, 0)
    k.light(0, 1.6, 0, [1, 0.85, 0.65], 1.1, 2.6)
    const y = 0.92
    k.show = (k.show ?? -1) + 1
    ;[
      () => { // Baran's ladle and pot
        k.lathe("copper", 0, y, 0, [[0, 0], [0.13, 0], [0.15, 0.03], [0.15, 0.17], [0.142, 0.17], [0.142, 0.03], [0, 0.02]], 20)
        k.tube("steel", [[0.05, y + 0.06, 0], [0.14, y + 0.3, 0.02], [0.2, y + 0.42, 0.02]], 0.01, { div: 8 })
      },
      () => { // Leyla's tape
        k.block("black", 0, y, 0, 0.34, 0.1, 0.24, 0.02)
        for (const x of [-0.08, 0.08]) k.cyl("steel", x, y + 0.1, 0, 0.055, 0.015, "y", 16)
        k.pic("tape", 0, y + 0.05, 0.122, 0.2, 0.08)
      },
      () => { // Kerem's spanner, and a cell called Mehmet
        k.cyl("ledA", 0.12, y + 0.05, 0, 0.05, 0.2, "y", 14)
        for (const q of [0, 0.25]) k.cyl("steel", 0.12, y + q, 0, 0.075, 0.05, "y", 14)
        k.at(-0.1, y + 0.02, 0, 0.7, () => {
          k.box("steel", -0.014, 0, -0.14, 0.014, 0.012, 0.12, 0.004)
          k.ring("steel", 0, 0.006, 0.15, 0.03, 0.012, 12)
        })
      },
      () => { // Sevim's cap
        k.lathe("navy", 0, y + 0.02, 0, [[0.12, 0], [0.13, 0.04], [0.16, 0.1], [0.12, 0.13], [0, 0.14]], 20)
        k.at(0, y + 0.02, 0.08, 0, () => k.cyl("black", 0, 0, 0, 0.11, 0.01, "y", 18), 0.25)
        k.block("brass", 0, y + 0.07, 0.145, 0.05, 0.04, 0.02, 0.006)
      },
      () => { // Ozan's helmet, for a colour with no name
        k.geo("brass", new THREE.SphereGeometry(0.17, 20, 14).translate(0, y + 0.19, 0))
        k.cyl("brass", 0, y, 0, 0.17, 0.06, "y", 20, 0.14)
        k.cyl("dark", 0, y + 0.2, 0.13, 0.085, 0.05, "z", 18)
        k.cyl([0x2a7dff, 0.15, 0, 0.8], 0, y + 0.2, 0.18, 0.07, 0.006, "z", 18)
      },
      () => k.pic("crew", 0, y + 0.24, 0.02, 0.5, 0.25), // Aslı's photograph
      () => { // Hakan's last tomato plant
        k.lathe("orange", 0, y, 0, [[0, 0], [0.09, 0], [0.12, 0.15], [0.11, 0.15], [0.1, 0.13], [0, 0.13]], 16)
        plant(k, 0, y + 0.13, 0, 0.55, true)
      },
      () => { // Barış's telescope lens
        k.at(0, y + 0.18, 0, 0.3, () => {
          k.ring("brass", 0, 0, 0, 0.13, 0.022, 24)
          k.cyl("glass", 0, -0.006, 0, 0.12, 0.012, "y", 24)
        }, Math.PI / 2 - 0.3)
        k.block("wood", 0, y, 0, 0.26, 0.05, 0.12, 0.01)
      },
      () => { // Naz's prism
        const g = new THREE.CylinderGeometry(0.11, 0.11, 0.26, 3).rotateX(Math.PI / 2).translate(0, y + 0.075, 0).toNonIndexed()
        g.computeVertexNormals()
        k.geo("glass", g)
        ;[0xff4040, 0xffb030, 0x50ff70, 0x40a0ff, 0xa060ff].forEach((c, i) => k.at(0, y + 0.06, 0.02, -0.9 + i * 0.12, () => k.box([c, 1, 0, 2.5], -0.006, 0, 0.1, 0.006, 0.004, 0.3, 0)))
      },
    ][k.show % 9]()
  },
}

/** Model every piece of furniture in the room into k. */
export function furniture(k, props) {
  for (const p of props) {
    const [w, d, h] = KINDS[p.kind]
    k.at(...p.at, p.yaw, () => MODELS[p.kind](k, w, d, h))
  }
}
export const MODELLED = Object.keys(MODELS)
