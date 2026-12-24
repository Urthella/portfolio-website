// The station itself, modelled over the level's plain boxes: wall panelling, ribs, beams and lamps, and a proper
// body for every solid the sim calls crate, metal, console, planter or rail. Nothing here changes where you can walk.
import * as THREE from "three"

import { SCREENS } from "./decals.js"
import { plant } from "./props.js"

const len = (s) => [s[3] - s[0], s[4] - s[1], s[5] - s[2]]
const pick = (k, list) => list[Math.floor(k.rnd() * list.length)]

/** Split a..b into parts of about `size`: fn(from, to, i). */
function split(a, b, size, fn) {
  const n = Math.max(1, Math.round((b - a) / size))
  for (let i = 0; i < n; i++) fn(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, i)
}

/** The four upright faces of a box, each as a frame: fn(width, height) with the face on z 0, centred on x, from y 0. */
function faces(k, s, fn) {
  const [w, h, d] = len(s)
  const [cx, cz] = [(s[0] + s[3]) / 2, (s[2] + s[5]) / 2]
  for (const [x, z, yaw, fw] of [[cx, s[5], 0, w], [cx, s[2], Math.PI, w], [s[3], cz, Math.PI / 2, d], [s[0], cz, -Math.PI / 2, d]]) k.at(x, s[1], z, yaw, () => fn(fw, h, yaw))
}

/** A cargo container: frame, ribbed sides, latches, a stencil. Long boxes become a row of them. */
function crate(k, s, tints) {
  const [w, h, d] = len(s)
  const along = w >= d
  split(along ? s[0] : s[2], along ? s[3] : s[5], 1.25, (a, b) => {
    const c = pick(k, tints)
    const q = along ? [a + 0.006, s[1], s[2], b - 0.006, s[4], s[5]] : [s[0], s[1], a + 0.006, s[3], s[4], b - 0.006]
    k.box(c, q[0] + 0.03, q[1] + 0.03, q[2] + 0.03, q[3] - 0.03, q[4] - 0.012, q[5] - 0.03, 0.01)
    const t = Math.min(0.09, h * 0.12)
    for (const x of [q[0], q[3] - t]) for (const z of [q[2], q[5] - t]) k.box("dark", x, q[1], z, x + t, q[4], z + t, 0.014)
    for (const y of [q[1], q[4] - t]) {
      for (const z of [q[2], q[5] - t]) k.box("dark", q[0] + t, y, z, q[3] - t, y + t, z + t, 0.012)
      for (const x of [q[0], q[3] - t]) k.box("dark", x, y, q[2] + t, x + t, y + t, q[5] - t, 0.012)
    }
    faces(k, q, (fw, fh) => {
      const n = Math.max(2, Math.round((fw - 2 * t) / 0.16))
      const p = (fw - 2 * t) / n
      for (let i = 0; i < n; i++) k.box(c, -fw / 2 + t + (i + 0.2) * p, t + 0.03, -0.035, -fw / 2 + t + (i + 0.8) * p, fh - t - 0.03, -0.008, 0.01)
      if (fw > 0.6) for (const x of [-0.24, 0.24]) k.box("steel", x - 0.03, fh - t - 0.12, -0.01, x + 0.03, fh - t + 0.05, 0.012, 0.006)
      if (fh > 0.6 && k.rnd() < 0.7) k.pic(pick(k, ["label", "cold", "label"]), 0, fh * 0.5, -0.004, 0.42, 0.21)
    })
  })
}

/** A raised deck: plates, a channel round the edge with a painted nosing, joists beneath. */
function deck(k, s, top = true) {
  const [w, h, d] = len(s)
  k.box("dark", s[0] + 0.05, s[1] + 0.05, s[2] + 0.05, s[3] - 0.05, s[4] - 0.03, s[5] - 0.05, 0)
  if (top) split(s[0], s[3], 1.1, (x0, x1) => split(s[2], s[5], 1.1, (z0, z1) => k.box(k.skin.deck, x0 + 0.008, s[4] - 0.05, z0 + 0.008, x1 - 0.008, s[4], z1 - 0.008, 0.01)))
  faces(k, s, (fw, fh) => {
    k.box("grey", -fw / 2, 0, -0.06, fw / 2, fh - 0.07, -0.012, 0.01)
    k.box("yellow", -fw / 2, fh - 0.075, -0.06, fw / 2, fh - 0.002, 0, 0.01)
    for (let x = -fw / 2 + 0.3; x < fw / 2; x += 0.6) k.cyl("steel", x, fh * 0.42, -0.014, 0.02, 0.012, "z", 8)
  })
  const along = w >= d
  for (let u = (along ? s[0] : s[2]) + 0.5; u < (along ? s[3] : s[5]) - 0.2; u += 1)
    k.box("dark", along ? u - 0.04 : s[0] + 0.06, s[1] - 0.12, along ? s[2] + 0.06 : u - 0.04, along ? u + 0.04 : s[3] - 0.06, s[1] + 0.05, along ? s[5] - 0.06 : u + 0.04, 0.006)
}

/** A column: an H section on a bolted shoe, with a bracket under what it carries. */
function post(k, s) {
  const [w, h, d] = len(s)
  k.at((s[0] + s[3]) / 2, s[1], (s[2] + s[5]) / 2, 0, () => {
    for (const z of [-1, 1]) k.box("grey", -w / 2 + 0.05, 0.03, z * (d / 2 - 0.05) - 0.02, w / 2 - 0.05, h, z * (d / 2 - 0.05) + 0.02, 0.006)
    k.box("grey", -0.025, 0.03, -d / 2 + 0.06, 0.025, h, d / 2 - 0.06, 0.004)
    k.block("dark", 0, 0, 0, w, 0.035, d, 0.008)
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl("steel", x * (w / 2 - 0.045), 0.03, z * (d / 2 - 0.045), 0.02, 0.025, "y", 6)
    k.block("yellow", 0, 0.5, 0, w - 0.08, 0.3, d - 0.08, 0.006)
    k.block("dark", 0, h - 0.1, 0, w, 0.1, d, 0.01)
  })
}

/** A low platform or worktop on panelled sides. kitchen: doors, drawers and a steel top. */
function plinth(k, s, kitchen) {
  const [, h] = len(s)
  k.box("dark", s[0] + 0.05, s[1], s[2] + 0.05, s[3] - 0.05, s[4] - 0.03, s[5] - 0.05, 0)
  if (kitchen) k.box("steel", s[0], s[4] - 0.045, s[2], s[3], s[4], s[5], 0.012)
  else split(s[0], s[3], 1.15, (x0, x1) => split(s[2], s[5], 1.15, (z0, z1) => k.box(k.skin.deck, x0 + 0.006, s[4] - 0.045, z0 + 0.006, x1 - 0.006, s[4], z1 - 0.006, 0.012)))
  faces(k, s, (fw) => {
    split(-fw / 2, fw / 2, kitchen ? 0.6 : 1, (a, b, i) => {
      if (!kitchen) {
        k.box(k.skin.body, a + 0.008, 0.1, -0.05, b - 0.008, h - 0.09, -0.012, 0.014)
        if (i % 3 === 1) for (let j = 0; j < 4; j++) k.box("black", a + 0.2, 0.3 + j * 0.06, -0.014, b - 0.2, 0.33 + j * 0.06, -0.009, 0)
        return
      }
      const two = i % 3 === 0
      for (const [y0, y1] of two ? [[0.12, 0.38], [0.39, 0.65], [0.66, h - 0.06]] : [[0.12, h - 0.06]]) {
        k.box(k.skin.body, a + 0.006, y0, -0.05, b - 0.006, y1, -0.012, 0.01)
        k.box("steel", a + 0.12, y1 - 0.06, -0.012, b - 0.12, y1 - 0.045, 0.008, 0.004)
      }
    })
    if (!kitchen) k.box("yellow", -fw / 2, h - 0.085, -0.05, fw / 2, h - 0.03, -0.002, 0.008)
  })
}

/** A machine as big as a room: panels, bands, a dial and a warm window, pipes up the sides. */
function housing(k, s) {
  const [, h] = len(s)
  k.box("dark", s[0] + 0.04, s[1], s[2] + 0.04, s[3] - 0.04, s[4], s[5] - 0.04, 0)
  faces(k, s, (fw, fh, yaw) => {
    split(-fw / 2, fw / 2, 0.85, (a, b) => split(0.18, fh - 0.12, 1.05, (y0, y1) => k.box(k.skin.body, a + 0.012, y0 + 0.012, -0.05, b - 0.012, y1 - 0.012, -0.008, 0.018)))
    k.box("dark", -fw / 2, 0, -0.05, fw / 2, 0.16, 0.015, 0.012)
    k.box(k.skin.accent, -fw / 2, fh * 0.55 - 0.05, -0.05, fw / 2, fh * 0.55 + 0.05, 0.012, 0.012)
    if (Math.abs(yaw) > 1 && Math.abs(yaw) < 2) for (const x of [-fw * 0.28, fw * 0.28]) k.cyl("copper", x, 0.1, 0.05, 0.05, h - 0.1, "y", 12)
    else {
      k.box("black", -0.38, 1.2, -0.02, 0.38, 1.72, 0.02, 0.01)
      k.pic("gauges", 0, 1.46, 0.023, 0.68, 0.42, 1.4)
      k.light(0, 1.46, 0.3, [1, 0.75, 0.4], 0.5, 3)
      for (let i = 0; i < 3; i++) k.cyl(["ledG", "ledA", "ledR"][i], -0.2 + i * 0.2, 1.06, -0.01, 0.028, 0.035, "z", 12)
    }
  })
}

/** Where a log is read: a leaning desk, keys, a hooded screen (its picture is lit by room.js, dimmer once read). */
function lectern(k, s, yaw) {
  k.at((s[0] + s[3]) / 2, s[1], (s[2] + s[5]) / 2, yaw, () => {
    k.box("dark", -0.42, 0, -0.26, 0.42, 0.1, 0.24, 0.02)
    k.box(k.skin.body, -0.36, 0.1, -0.24, 0.36, 0.84, 0.12, 0.03)
    k.box("black", -0.22, 0.2, 0.12, 0.22, 0.7, 0.135, 0.004)
    for (let i = 0; i < 5; i++) k.box([k.skin.glow, 1, 0, 1.6], -0.16, 0.28 + i * 0.08, 0.135, 0.16, 0.285 + i * 0.08, 0.139, 0)
    k.at(0, 0.88, 0.02, 0, () => {
      k.box("dark", -0.58, -0.05, -0.28, 0.58, 0.02, 0.29, 0.02)
      for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) k.box(k.rnd() < 0.08 ? "ledA" : "grey", -0.32 + i * 0.054, 0.02, 0.03 + r * 0.062, -0.28 + i * 0.054, 0.032, 0.075 + r * 0.062, 0.003)
      k.cyl("red", 0.44, 0.02, 0.14, 0.035, 0.03, "y", 14)
      k.cyl("steel", -0.46, 0.02, 0.14, 0.045, 0.02, "y", 16)
    }, 0.28)
    // the hood over the screen room.js hangs at the top
    k.at(0, 1.32, 0, 0, () => {
      k.box("black", -0.36, -0.25, -0.07, 0.36, 0.25, -0.008, 0.02)
      k.box("dark", -0.38, 0.22, -0.07, 0.38, 0.27, 0.1, 0.012)
      for (const x of [-0.38, 0.35]) k.box("dark", x, -0.25, -0.07, x + 0.03, 0.27, 0.05, 0.008)
    }, -0.45)
    k.box("dark", -0.08, 0.9, -0.2, 0.08, 1.24, -0.1, 0.015)
    k.tube("rubber", [[-0.2, 0.9, -0.2], [-0.3, 0.5, -0.27], [-0.25, 0.05, -0.28]], 0.018, { div: 10 })
  })
}

/** A trough of soil with plants under a grow lamp. */
function planter(k, s) {
  const [w] = len(s)
  k.box("white", s[0], s[1] + 0.08, s[2], s[3], s[4] - 0.03, s[5], 0.03)
  k.box("dark", s[0] + 0.05, s[1], s[2] + 0.05, s[3] - 0.05, s[1] + 0.08, s[5] - 0.05)
  k.box("steel", s[0] - 0.01, s[4] - 0.05, s[2] - 0.01, s[3] + 0.01, s[4], s[5] + 0.01, 0.012)
  k.box("soil", s[0] + 0.05, s[4] - 0.02, s[2] + 0.05, s[3] - 0.05, s[4] + 0.012, s[5] - 0.05, 0)
  for (let z = s[2] + 0.28; z < s[5] - 0.15; z += 0.42) for (const x of [0.28, 0.72]) plant(k, s[0] + w * x + (k.rnd() - 0.5) * 0.06, s[4], z + (k.rnd() - 0.5) * 0.12, 0.5 + k.rnd() * 0.45, true)
  k.tube("steel", [[s[0] + w / 2, s[4], s[2] + 0.1], [s[0] + w / 2, s[4] + 1.35, s[2] + 0.1], [s[0] + w / 2, s[4] + 1.35, s[5] - 0.1], [s[0] + w / 2, s[4], s[5] - 0.1]], 0.02, { tight: true, div: 40 })
  k.box("white", s[0] + w * 0.22, s[4] + 1.26, s[2] + 0.2, s[3] - w * 0.22, s[4] + 1.33, s[5] - 0.2, 0.015)
  k.box([0xc58bff, 1, 0, 3.4], s[0] + w * 0.28, s[4] + 1.245, s[2] + 0.25, s[3] - w * 0.28, s[4] + 1.26, s[5] - 0.25, 0)
  for (let z = s[2] + 0.6; z < s[5]; z += 1.3) k.light(s[0] + w / 2, s[4] + 1.2, z, [0.75, 0.42, 1], 1.7, 4.5)
  k.tube("teal", [[s[0] + w / 2 + 0.2, s[4] + 0.03, s[2] + 0.1], [s[0] + w / 2 + 0.2, s[4] + 0.03, s[5] - 0.1]], 0.014, { div: 2 })
}

/** Posts, a top rail and a knee rail in place of the solid guard the sim walks into. */
function railing(k, s) {
  const [w, h, d] = len(s)
  const along = w >= d
  const c = along ? (s[2] + s[5]) / 2 : (s[0] + s[3]) / 2
  const [a, b] = along ? [s[0], s[3]] : [s[2], s[5]]
  const P = (u, y) => (along ? [u, y, c] : [c, y, u])
  split(a, b, 1.4, (u0, u1, i) => {
    for (const u of i ? [u1 - 0.03] : [u0 + 0.03, u1 - 0.03]) {
      const p = P(u, s[1])
      k.cyl("yellow", ...p, 0.024, h, "y", 10)
      k.block("dark", ...p, 0.1, 0.03, 0.1, 0.006)
    }
  })
  for (const [y, r] of [[h - 0.02, 0.026], [h * 0.52, 0.016]]) k.cyl("yellow", ...P(a, s[1] + y), r, b - a, along ? "x" : "z", 10)
  const [t0, t1] = [P(a, s[1]), P(b, s[1] + 0.12)]
  k.box("dark", t0[0] - (along ? 0 : 0.01), t0[1], t0[2] - (along ? 0.01 : 0), t1[0] + (along ? 0 : 0.01), t1[1], t1[2] + (along ? 0.01 : 0), 0.004)
}

/** The pod Defne wakes in: a cradle, a padded bed, a halo of light, hoses to the wall. The lid is room.js's. */
function pod(k, s) {
  const [w, h, d] = len(s)
  k.at((s[0] + s[3]) / 2, s[1], (s[2] + s[5]) / 2, 0, () => {
    k.box("dark", -w / 2 + 0.1, 0, -d / 2 + 0.08, w / 2 - 0.1, 0.2, d / 2 - 0.05, 0.03)
    k.box("white", -w / 2, 0.2, -d / 2, w / 2, h - 0.12, d / 2, 0.09)
    k.box("dark", -w / 2 - 0.01, h * 0.5, -d / 2 - 0.01, w / 2 + 0.01, h * 0.5 + 0.05, d / 2 + 0.01, 0.01)
    k.box([0x7fd4ff, 1, 0, 2.4], -w / 2 + 0.06, h - 0.13, -d / 2 + 0.05, w / 2 - 0.06, h - 0.1, d / 2 - 0.05, 0)
    k.box("white", -w / 2 + 0.02, h - 0.1, -d / 2 + 0.02, w / 2 - 0.02, h - 0.02, d / 2 - 0.02, 0.03)
    k.box("cloth", -w / 2 + 0.16, h - 0.04, -d / 2 + 0.12, w / 2 - 0.16, h, d / 2 - 0.12, 0.02)
    k.at(0, 0, -d / 2, Math.PI, () => {
      k.pic("vitals", 0, 0.88, 0.004, 0.62, 0.31, 1.5)
      for (let i = 0; i < 5; i++) k.cyl(i % 2 ? "ledB" : "ledG", -0.5 + i * 0.05, 0.86, 0, 0.012, 0.012, "z", 8)
      k.box("black", 0.42, 0.72, 0, 0.62, 1.02, 0.012, 0.01)
    })
    for (const x of [-0.5, -0.3, 0.32, 0.5]) k.tube("rubber", [[x, 0.5, d / 2 - 0.02], [x * 1.1, 0.4, d / 2 + 0.25], [x * 1.4, 0.05, d / 2 + 0.55], [x * 2.2, 0.03, d / 2 + 1.2], [x * 2.4, 0.03, d / 2 + 2.9]], 0.028, { div: 22 })
    k.light(0, h + 0.3, 0, [0.5, 0.83, 1], 1.4, 4)
  })
}

const TINTS = { cold: ["white", "navy", "teal"], medbay: ["white", "teal", "white"], galley: ["cream", "red"] }
/** Which solids this file draws; the rest (walls, floors, grating) keep their textured boxes. */
export const MODELLED_MATS = new Set(["crate", "metal", "console", "planter", "rail", "pod", "prop"])

export function models(k, level) {
  const tints = TINTS[level.theme] ?? ["orange", "olive", "teal", "grey"]
  const readers = level.terminals.map((t) => t.at)
  for (const s of level.solids) {
    const [w, h, d] = len(s)
    if (s[6] === "crate") {
      if (level.theme === "spectro") bench(k, s)
      else crate(k, s, tints)
    } else if (s[6] === "rail") railing(k, s)
    else if (s[6] === "planter") planter(k, s)
    else if (s[6] === "pod") pod(k, s)
    else if (s[6] === "console") {
      const [cx, cz] = [(s[0] + s[3]) / 2, (s[2] + s[5]) / 2]
      const at = readers.find((p) => Math.hypot(p[0] - cx, p[2] - cz) < 0.6)
      if (at) lectern(k, s, Math.atan2(at[0] - cx, at[2] - cz))
      else bench(k, s)
    } else if (s[6] === "metal") {
      if (w <= 0.6 && d <= 0.6) post(k, s)
      else if (h > 2) housing(k, s)
      else if (s[1] > 0.5) deck(k, s)
      else plinth(k, s, level.theme === "galley")
    }
  }
  if (level.theme === "galley") hoods(k, level)
}

/** A long lab bench you can climb: a dark top on drawers, its instruments sunk flush. */
function bench(k, s) {
  plinth(k, s, false)
  const [w, , d] = len(s)
  k.at((s[0] + s[3]) / 2, s[4], (s[2] + s[5]) / 2, w >= d ? 0 : Math.PI / 2, () => {
    const L = Math.max(w, d)
    for (let x = -L / 2 + 0.5; x < L / 2 - 0.3; x += 0.9) k.at(x, 0.003, 0, 0, () => k.pic(pick(k, SCREENS), 0, 0, 0, 0.6, 0.3, 0.9), -Math.PI / 2)
  })
}

/** Over the galley's island: a steel hood, warm lamps, pans on hooks. High enough to stand under on the worktop. */
function hoods(k, level) {
  const s = level.solids.find((q) => q[6] === "metal" && q[0] > -3 && q[3] < 3)
  if (!s) return
  const H = level.bounds.h
  const [cx, cz] = [(s[0] + s[3]) / 2, (s[2] + s[5]) / 2]
  k.at(cx, 0, cz, 0, () => {
    const d = s[5] - s[2] - 0.6
    k.box("steel", -0.8, 3.25, -d / 2, 0.8, 3.45, d / 2, 0.02)
    k.box("steel", -0.45, 3.45, -d / 2 + 0.4, 0.45, H, d / 2 - 0.4, 0.03)
    k.box("lit", -0.12, 3.235, -d / 2 + 0.2, 0.12, 3.25, d / 2 - 0.2, 0)
    for (const z of [-1, 0, 1]) k.light(0, 3.2, z, [1, 0.82, 0.55], 5, 6)
    for (const x of [-1, 1]) {
      k.cyl("brass", x * 0.92, 3.2, -d / 2, 0.014, d, "z", 8)
      for (let i = 0; i < 6; i++) {
        const z = -d / 2 + 0.3 + (i * (d - 0.5)) / 5
        const r = 0.09 + k.rnd() * 0.07
        k.cyl("steel", x * 0.92, 3.02, z, 0.006, 0.18, "y", 5)
        k.at(x * 0.92, 2.94 - r, z, x > 0 ? Math.PI / 2 : -Math.PI / 2, () => k.lathe(k.rnd() < 0.6 ? "copper" : "dark", 0, -0.03, 0, [[0, 0], [r, 0], [r, 0.07], [r - 0.01, 0.07], [r - 0.01, 0.01], [0, 0.01]], 16), Math.PI / 2)
      }
    }
  })
  // hobs and a sink, flush with the top
  for (const z of [s[2] + 0.7, s[2] + 1.35]) for (const x of [-0.7, -0.15]) k.cyl("black", cx + x, s[4] - 0.004, z, 0.2, 0.01, "y", 24)
  k.cyl([0xff5a2a, 1, 0, 2.2], cx - 0.7, s[4] + 0.004, s[2] + 0.7, 0.13, 0.004, "y", 24)
  k.light(cx - 0.7, s[4] + 0.25, s[2] + 0.7, [1, 0.4, 0.2], 0.8, 2.5)
}

/** Panelling, ribs, cornice and beams over the outer walls. wallBehind(side, u, y): is there wall to fix to? */
export function walls(k, { B, sides, wallBehind, blocked, windows, th }) {
  const wall = [th.wall, 0.6, 0.12]
  const pale = [new THREE.Color(th.wall).multiplyScalar(1.12).getHex(), 0.5, 0.12]
  const trim = [new THREE.Color(th.wall).multiplyScalar(0.42).getHex(), 0.5, 0.5]
  const box = (s, paint, u0, u1, y0, y1, o0, o1, bevel) => {
    const [a, b] = [s.fixed + s.dir * o0, s.fixed + s.dir * o1]
    if (s.a === "x") k.box(paint, u0, y0, a, u1, y1, b, bevel)
    else k.box(paint, a, y0, u0, b, y1, u1, bevel)
  }
  for (const s of sides) {
    const H = Math.min(B.h, s.top ?? B.h)
    const solid = (u0, u1, y) => [u0 + 0.05, (u0 + u1) / 2, u1 - 0.05].every((u) => wallBehind(s, u, y))
    // bays run from rib to rib: 1.5 m, then every 3 m
    const ribs = [s.from]
    for (let u = s.from + 1.5; u < s.to - 0.4; u += 3) ribs.push(u)
    ribs.push(s.to)
    ribs.slice(0, -1).forEach((r0, i) => {
      const r1 = ribs[i + 1]
      const parts = Math.max(1, Math.round((r1 - r0) / 1.5))
      split(r0, r1, (r1 - r0) / parts, (u0, u1) => {
        if (solid(u0, u1, 0.2)) box(s, trim, u0, u1, 0, 0.24, 0, 0.055, 0.02)
        if (solid(u0, u1, 0.7)) box(s, wall, u0 + 0.012, u1 - 0.012, 0.27, 1.0, 0, 0.03, 0.018)
        if (solid(u0, u1, 1.05)) box(s, [k.skin.line, 0.45, 0.3], u0, u1, 1.03, 1.1, 0, 0.045, 0.01)
        // plates above the rail, in rows; a window takes the place of its row
        const top = H - 0.34
        const rows = Math.max(1, Math.round((top - 1.14) / 1.5))
        for (let j = 0; j < rows; j++) {
          const y0 = 1.14 + ((top - 1.14) * j) / rows
          const y1 = 1.14 + ((top - 1.14) * (j + 1)) / rows
          if (windows.some((w) => w.s === s && w.u + w.w / 2 + 0.15 > u0 && w.u - w.w / 2 - 0.15 < u1 && w.y + w.h / 2 + 0.1 > y0 && w.y - w.h / 2 - 0.2 < y1)) continue
          if (!solid(u0, u1, y0 + 0.1) || !solid(u0, u1, y1 - 0.1) || k.rnd() < 0.1) continue
          box(s, k.rnd() < 0.24 ? pale : wall, u0 + 0.014, u1 - 0.014, y0 + 0.014, y1 - 0.014, 0, 0.03, 0.02)
        }
        if (solid(u0, u1, H - 0.2)) box(s, trim, u0, u1, H - 0.3, H, 0, 0.12, 0.02)
      })
      // the rib itself: a channel with a shoe and a bracket up to the beam
      if (i === 0 || !wallBehind(s, r0, 1.3) || !wallBehind(s, r0, H - 0.5) || !wallBehind(s, r0 - 0.14, 1.3) || !wallBehind(s, r0 + 0.14, 1.3)) return
      box(s, trim, r0 - 0.07, r0 + 0.07, 0, H, 0, 0.09, 0.01)
      for (const q of [-1, 1]) box(s, k.skin.rib, r0 + q * 0.12 - 0.035, r0 + q * 0.12 + 0.035, 0, H, 0, 0.12, 0.014)
      box(s, "dark", r0 - 0.2, r0 + 0.2, 0, 0.3, 0, 0.14, 0.02)
      box(s, trim, r0 - 0.16, r0 + 0.16, H - 0.62, H - 0.3, 0, 0.26, 0.05)
    })
  }
  // beams across the ceiling, rib to rib
  for (let z = B.z0 + 1.5; z < B.z1 - 0.4; z += 3) {
    if (blocked([(B.x0 + B.x1) / 2, B.h - 0.2, z])) continue
    k.box(trim, B.x0, B.h - 0.26, z - 0.13, B.x1, B.h, z + 0.13, 0.02)
    for (const q of [-1, 1]) k.box(k.skin.rib, B.x0, B.h - 0.3, z + q * 0.13 - 0.03, B.x1, B.h - 0.24, z + q * 0.13 + 0.03, 0.01)
  }
}

/** A ceiling lamp at (x, y, z): a housing, two tubes behind a grille; lower ones hang on rods. on: 0..1; blink: beats a second, for a failing one. */
export function lamp(k, x, y, z, H, on, color, blink = 0) {
  k.at(x, y, z, 0, () => {
    k.box("dark", -0.8, 0, -0.2, 0.8, 0.09, 0.2, 0.02)
    k.box("white", -0.76, -0.02, -0.17, 0.76, 0.01, 0.17, 0.006)
    for (const q of [-0.08, 0.08]) k.cyl(on > 0.03 ? [color, 1, 0, 0.6 + 4.2 * on, blink] : "white", -0.7, -0.035, q, 0.024, 1.4, "x", 8)
    for (let i = 0; i < 6; i++) k.box("dark", -0.66 + i * 0.262, -0.075, -0.17, -0.65 + i * 0.262, -0.01, 0.17, 0)
    if (H - y > 0.25) for (const q of [-0.6, 0.6]) k.cyl("dark", q, 0.08, 0, 0.012, H - y - 0.08, "y", 6)
  })
}

/** The frame round a view of the lake: rounded, bolted, sealed. Centre (u, y) on side s; the glass is room.js's. */
export function windowFrame(k, x, y, z, yaw, w, h) {
  k.at(x, y, z, yaw, () => {
    for (const q of [-1, 1]) {
      k.box("dark", -w / 2 - 0.14, q * (h / 2 + 0.07) - 0.08, 0, w / 2 + 0.14, q * (h / 2 + 0.07) + 0.08, 0.13, 0.03)
      k.box("dark", q * (w / 2 + 0.07) - 0.08, -h / 2 - 0.1, 0, q * (w / 2 + 0.07) + 0.08, h / 2 + 0.1, 0.13, 0.03)
      for (const r of [-1, 1]) k.at(q * (w / 2 - 0.05), r * (h / 2 - 0.05), 0.05, 0, () => k.box("dark", -0.16, -0.05, 0, 0.16, 0.05, 0.05, 0.02), 0, (q * r * -Math.PI) / 4)
      for (let i = 0; i < 5; i++) k.cyl("steel", -w / 2 + (i * w) / 4, q * (h / 2 + 0.07), 0.125, 0.026, 0.02, "z", 6)
      for (let i = 0; i < 3; i++) k.cyl("steel", q * (w / 2 + 0.07), -h / 2 + 0.15 + (i * (h - 0.3)) / 2, 0.125, 0.026, 0.02, "z", 6)
    }
    k.box("steel", -w / 2 - 0.1, -h / 2 - 0.2, 0, w / 2 + 0.1, -h / 2 - 0.14, 0.2, 0.01)
  })
}
