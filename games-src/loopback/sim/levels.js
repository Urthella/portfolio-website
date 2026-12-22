// The rooms of Ayaz Station. Plain data plus a few builders; the renderer dresses them by `theme`.
// Units are metres. North is -z; every room is entered from the south.

const T = 0.5 // outer wall thickness
const DOOR = { w: 1.8, h: 2.6 }

/** A wall along `axis` ("x" or "z") from a0 to a1, thickness t0..t1 on the other axis, with door gaps. */
function wallRun(s, axis, t0, t1, a0, a1, y, h, gaps = [], mat = "wall") {
  const seg = (u0, u1, v0, v1) => s.push(axis === "x" ? [u0, v0, t0, u1, v1, t1, mat] : [t0, v0, u0, t1, v1, u1, mat])
  let a = a0
  for (const g of [...gaps].sort((p, q) => p.c - q.c)) {
    const w = g.w ?? DOOR.w
    const gy = y + (g.y ?? 0)
    const gh = g.h ?? DOOR.h
    if (g.c - w / 2 > a) seg(a, g.c - w / 2, y, y + h)
    if (gy > y) seg(g.c - w / 2, g.c + w / 2, y, gy)
    if (gy + gh < y + h) seg(g.c - w / 2, g.c + w / 2, gy + gh, y + h)
    a = g.c + w / 2
  }
  if (a < a1) seg(a, a1, y, y + h)
}

/** Floor, ceiling and four walls around the interior x0..x1, z0..z1. */
function shell(s, x0, z0, x1, z1, h, gaps = []) {
  s.push([x0 - T, -0.5, z0 - T, x1 + T, 0, z1 + T, "floor"])
  s.push([x0 - T, h, z0 - T, x1 + T, h + 0.4, z1 + T, "ceil"])
  const side = (k) => gaps.filter((g) => g.side === k)
  wallRun(s, "x", z0 - T, z0, x0 - T, x1 + T, 0, h, side("n"))
  wallRun(s, "x", z1, z1 + T, x0 - T, x1 + T, 0, h, side("s"))
  wallRun(s, "z", x0 - T, x0, z0, z1, 0, h, side("w"))
  wallRun(s, "z", x1, x1 + T, z0, z1, 0, h, side("e"))
  return { x0, z0, x1, z1, h }
}

/** An inner wall across the room at z, with gaps. */
const partition = (s, z, x0, x1, h, gaps) => wallRun(s, "x", z - 0.2, z + 0.2, x0, x1, 0, h, gaps, "wall")

/** A door filling a gap centred at c in a wall across x at depth z. */
const doorAt = (id, c, z, open, more = {}) => ({
  id,
  box: [c - DOOR.w / 2, more.y ?? 0, z - 0.1, c + DOOR.w / 2, (more.y ?? 0) + DOOR.h, z + 0.1],
  open,
  ...more,
})

/** The exit alcove behind a north gap at x = c; returns the exit zone. */
function alcove(s, c, zWall, y = 0) {
  const z = zWall - T
  const d = 2.5
  s.push([c - 1.7, y - 0.5, z - d - T, c + 1.7, y, z, "floor"])
  s.push([c - 1.7, y, z - d, c - 1.2, y + 3, z, "wall"])
  s.push([c + 1.2, y, z - d, c + 1.7, y + 3, z, "wall"])
  s.push([c - 1.7, y, z - d - T, c + 1.7, y + 3, z - d, "wall"])
  s.push([c - 1.7, y + 3, z - d - T, c + 1.7, y + 3.4, z, "ceil"])
  return [c - 1.2, y, z - d + 0.2, c + 1.2, y + 3, z - 0.6]
}

/** Four beams across a gap, from (xa) to (xb) at depth z: nothing living gets through. */
const curtain = (id, xa, xb, z, on) =>
  [0.3, 0.7, 1.1, 1.5].map((y, i) => ({ id: `${id}${i}`, group: id, from: [xa, y, z], to: [xb, y, z], ...(on ? { on } : {}) }))

/** A waist-high console against a wall, facing (fx, fz); returns the spot it is read from. */
function console_(s, x, z, [fx, fz], y = 0) {
  const hx = fx ? 0.3 : 0.6
  const hz = fz ? 0.3 : 0.6
  s.push([x - hx, y, z - hz, x + hx, y + 1.1, z + hz, "console"])
  return [x + fx * 0.3, y, z + fz * 0.3]
}

function room(id, fn) {
  const s = []
  const level = { id, solids: s, plates: [], doors: [], lifts: [], lasers: [], drones: [], terminals: [], triggers: [], yaw: Math.PI }
  fn(level, s)
  return level
}

export const LEVELS = [
  // PROLOGUE --------------------------------------------------------------
  room("p1", (L, s) => {
    Object.assign(L, { chapter: 0, theme: "medbay", spawn: [0, 0, 0.3], port: null, hintAt: [0, 0, -11.5] })
    L.bounds = shell(s, -4, -14, 4, 5, 3.6, [{ side: "n", c: 0 }])
    s.push([-0.8, 0, 1.0, 0.8, 1.3, 2, "pod"])
    s.push([-4, 0, -6.6, 2.4, 0.6, -6, "crate"])
    s.push([2.4, 0, -7, 4, 1.8, -5.6, "crate"])
    L.terminals.push({ id: "t1", at: console_(s, -3.7, -9.5, [1, 0]), log: "medbay" })
    L.plates.push({ id: "p1", at: [0, 0, -11.5] })
    L.doors.push(doorAt("d1", 0, -14.25, ["p1"], { hold: 3 }))
    L.exit = alcove(s, 0, -14)
    L.triggers.push(
      { box: [-4, 0, -1, 4, 3, 2], say: "p1_wake" },
      { box: [-4, 0, -5.4, 4, 3, -3.6], say: "p1_jump" },
      { box: [-4, 0, -10.8, 4, 3, -7.6], say: "p1_plate" },
    )
  }),

  room("p2", (L, s) => {
    Object.assign(L, { chapter: 0, theme: "lab", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 1, takeMax: 12, hintAt: [-3.5, 0, -4] })
    L.bounds = shell(s, -6, -12, 6, 5, 4, [{ side: "n", c: 0 }])
    partition(s, -7, -6, 6, 4, [{ c: 3 }])
    L.plates.push({ id: "p1", at: [-3.5, 0, -4] })
    L.doors.push(doorAt("d1", 3, -7, ["p1"]))
    L.terminals.push({ id: "t1", at: console_(s, 5.7, -3, [-1, 0]), log: "port_manual" })
    L.exit = alcove(s, 0, -12)
    L.triggers.push(
      { box: [-6, 0, -0.2, 6, 3, 2], say: "p2_enter" },
      { box: [-1, 0, -2, 1, 3, 0], say: "p2_port" },
      { box: [-6, 0, -12, 6, 3, -7.6], say: "p2_through" },
    )
  }),

  // CHAPTER 1: ECHOES ------------------------------------------------------
  room("c1a", (L, s) => {
    Object.assign(L, { chapter: 1, theme: "habitat", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 2, takeMax: 12, hintAt: [6.25, 1.4, -8] })
    L.bounds = shell(s, -8, -14, 8, 5, 4.5, [{ side: "n", c: 0 }])
    s.push([4.5, 0, -9.5, 8, 1.4, -6.5, "metal"])
    s.push([2.8, 0, -8.6, 3.8, 0.7, -7.4, "crate"])
    L.plates.push({ id: "p1", at: [-6, 0, -8] }, { id: "p2", at: [6.25, 1.4, -8] })
    L.doors.push(doorAt("d1", 0, -14.25, ["p1", "p2"]))
    L.terminals.push({ id: "t1", at: console_(s, -7.7, -12, [1, 0]), log: "commons" })
    L.exit = alcove(s, 0, -14)
    L.triggers.push({ box: [-8, 0, -0.2, 8, 3, 2], say: "c1a_enter" }, { box: [-8, 0, -13.5, 8, 3, -11.5], say: "c1a_door" })
  }),

  room("c1b", (L, s) => {
    Object.assign(L, { chapter: 1, theme: "airlock", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 2, takeMax: 12, hintAt: [3.5, 0, -10] })
    L.bounds = shell(s, -5, -20, 5, 5, 4, [{ side: "n", c: 0 }])
    partition(s, -7, -5, 5, 4, [{ c: 0 }])
    partition(s, -13, -5, 5, 4, [{ c: 0 }])
    L.plates.push({ id: "p1", at: [-3.5, 0, -4] }, { id: "p2", at: [3.5, 0, -10] })
    L.doors.push(doorAt("d1", 0, -7, ["p1"]), doorAt("d2", 0, -13, ["p2"]))
    L.terminals.push({ id: "t1", at: console_(s, 4.7, -17, [-1, 0]), log: "airlock" })
    L.exit = alcove(s, 0, -20)
    L.triggers.push({ box: [-5, 0, -0.2, 5, 3, 2], say: "c1b_enter" }, { box: [-5, 0, -19, 5, 3, -13.6], say: "c1b_through" })
  }),

  room("c1c", (L, s) => {
    Object.assign(L, { chapter: 1, theme: "hydro", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 2, takeMax: 12, hintAt: [-4, 0, -5] })
    L.bounds = shell(s, -7, -16, 7, 5, 8, [{ side: "n", c: 0, y: 4 }])
    s.push([-7, 3.6, -16, 7, 4, -10, "grate"])
    s.push([-7, 4, -10.12, 3, 5, -9.98, "rail"], [5, 4, -10.12, 7, 5, -9.98, "rail"])
    s.push([-5.2, 0, -10.4, -4.8, 3.6, -10, "metal"], [1.3, 0, -10.4, 1.7, 3.6, -10, "metal"], [5.6, 0, -10.4, 6, 3.6, -10, "metal"])
    s.push([-7, 0, -8.4, -6.2, 0.8, -1.6, "planter"], [6.2, 0, -7, 7, 0.8, -1.6, "planter"])
    L.lifts.push({ id: "l1", box: [3, -0.3, -10, 5, 0.1, -8], to: [0, 3.9, 0], on: ["p1"], speed: 1.6 })
    L.plates.push({ id: "p1", at: [-4, 0, -5] }, { id: "p2", at: [-4.5, 0, -13] })
    L.doors.push(doorAt("d1", 0, -16.25, ["p2"], { y: 4 }))
    L.terminals.push({ id: "t1", at: console_(s, 6.7, -14, [-1, 0], 4), log: "hydro" })
    L.exit = alcove(s, 0, -16, 4)
    L.triggers.push({ box: [-7, 0, -0.2, 7, 3, 2], say: "c1c_enter" }, { box: [2.5, 0, -10.5, 5.5, 3, -7.5], say: "c1c_lift" })
  }),

  room("c1d", (L, s) => {
    Object.assign(L, { chapter: 1, theme: "power", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 1, takeMax: 12, hintAt: [5.5, 3.2, -10] })
    L.bounds = shell(s, -7, -18, 7, 5, 6, [{ side: "n", c: 0 }])
    // the east gantry, reached only by the lift; the cell waits on it
    s.push([3.5, 2.8, -12, 7, 3.2, -3, "metal"], [3.5, 0, -12, 3.9, 2.8, -11.6, "metal"], [3.5, 0, -3.4, 3.9, 2.8, -3, "metal"])
    L.lifts.push({ id: "l1", box: [1.5, -0.3, -6, 3.5, 0.1, -4], to: [0, 3.1, 0], on: ["p1"], speed: 1.6 })
    L.plates.push({ id: "p1", at: [-5.5, 0, -12] })
    L.cells = [{ id: "c1", at: [5.5, 3.2, -10] }]
    L.sockets = [{ id: "s1", at: [-2.5, 0, -16.5] }]
    L.doors.push(doorAt("d1", 0, -18.25, ["s1"]))
    L.terminals.push({ id: "t1", at: console_(s, -6.7, -6, [1, 0]), log: "power" })
    L.exit = alcove(s, 0, -18)
    L.triggers.push({ box: [-7, 0, -0.2, 7, 3, 2], say: "c1d_enter" }, { box: [0.5, 0, -7, 4, 3, -3], say: "c1d_cell" })
  }),

  // CHAPTER 2: INTERFERENCE -------------------------------------------------
  room("c2a", (L, s) => {
    Object.assign(L, { chapter: 2, theme: "optics", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 1, takeMax: 12, hintAt: [-3.4, 0, -8] })
    L.bounds = shell(s, -4, -24, 4, 5, 4, [{ side: "n", c: 0 }])
    L.lasers.push(...curtain("a", -4, 4, -8), ...curtain("b", 4, -4, -16))
    L.terminals.push({ id: "t1", at: console_(s, -3.7, -20, [1, 0]), log: "optics" })
    L.exit = alcove(s, 0, -24)
    L.triggers.push({ box: [-4, 0, -0.2, 4, 3, 2], say: "c2a_enter" }, { box: [-4, 0, -6.5, 4, 3, -4.5], say: "c2a_beams" })
  }),

  room("c2b", (L, s) => {
    Object.assign(L, { chapter: 2, theme: "vault", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 1, takeMax: 10, hintAt: [0, 0, -7.6] })
    L.bounds = shell(s, -6, -18, 6, 5, 5, [{ side: "n", c: -4 }])
    partition(s, -6, -6, 6, 5, [{ c: 0, w: 2.4, h: 3 }])
    s.push([3.6, 0, -9.2, 5.6, 1.4, -7.6, "crate"], [-0.8, 0, -16.8, 0.8, 1.6, -15.2, "crate"], [3.8, 0, -17.6, 5.8, 2.4, -16, "crate"])
    L.drones.push({ id: "s1", path: [[3.5, -13]], y: 2.8, yaw: Math.atan2(-3.5, 7), fov: 90, range: 11, scan: 4.5, sweep: 0.35, period: 4 })
    L.terminals.push({ id: "t1", at: console_(s, 5.7, -2, [-1, 0]), log: "vault" })
    L.exit = alcove(s, -4, -18)
    L.triggers.push({ box: [-6, 0, -0.2, 6, 3, 2], say: "c2b_enter" }, { box: [-3, 0, -5.5, 3, 3, -3.5], say: "c2b_drone" })
  }),

  room("c2c", (L, s) => {
    Object.assign(L, { chapter: 2, theme: "crossfire", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 2, takeMax: 12, hintAt: [-4, 0, -12.5] })
    L.bounds = shell(s, -6, -24, 6, 5, 5, [{ side: "n", c: 0 }])
    partition(s, -8, -6, 6, 5, [{ c: 0, w: 2.4, h: 3 }])
    partition(s, -17, -6, 6, 5, [{ c: 0, w: 2.4, h: 3 }])
    L.lasers.push(...curtain("a", -1.2, 1.2, -8, ["!p1"]), ...curtain("b", 1.2, -1.2, -17, ["!p1"]))
    L.plates.push({ id: "p1", at: [-4, 0, -12.5] })
    L.drones.push({ id: "s1", path: [[5.4, -12.5]], y: 3.2, yaw: -Math.PI / 2, fov: 110, range: 13, scan: 3 })
    L.terminals.push({ id: "t1", at: console_(s, -5.7, -21, [1, 0]), log: "crossfire" })
    L.exit = alcove(s, 0, -24)
    L.triggers.push({ box: [-6, 0, -0.2, 6, 3, 2], say: "c2c_enter" }, { box: [-6, 0, -7.6, 6, 3, -5], say: "c2c_gate" })
  }),

  room("c2d", (L, s) => {
    Object.assign(L, { chapter: 2, theme: "relay", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 2, takeMax: 14, hintAt: [-3.25, 0, -8] })
    L.bounds = shell(s, -6, -18, 6, 5, 5, [{ side: "n", c: 3 }])
    // the north-west vault: one way in, through a curtain no living body survives
    partition(s, -8, -6, -0.5, 5, [{ c: -3.25, w: 2.4, h: 3 }])
    wallRun(s, "z", -0.7, -0.3, -18, -8.2, 0, 5)
    L.lasers.push(...curtain("a", -4.45, -2.05, -8), ...curtain("b", -0.3, 6, -12, ["!p1"]))
    L.plates.push({ id: "p1", at: [-4.5, 0, -2] })
    L.cells = [{ id: "c1", at: [-3.25, 0, -14] }]
    L.sockets = [{ id: "s1", at: [4.5, 0, -5] }]
    L.doors.push(doorAt("d1", 3, -18.25, ["s1"]))
    L.terminals.push({ id: "t1", at: console_(s, 5.7, -9, [-1, 0]), log: "relay" })
    L.exit = alcove(s, 3, -18)
    L.triggers.push({ box: [-6, 0, -0.2, 6, 3, 2], say: "c2d_enter" }, { box: [-6, 0, -7.6, -0.5, 3, -5], say: "c2d_light" })
  }),

  // CHAPTER 3: FEEDBACK --------------------------------------------------------
  room("c3a", (L, s) => {
    Object.assign(L, { chapter: 3, theme: "antechamber", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 3, takeMax: 16, hintAt: [4, 0, -12.5] })
    L.bounds = shell(s, -9, -18, 9, 5, 7, [{ side: "n", c: 0 }])
    s.push([-3, 2.8, -14, 3, 3.2, -11, "metal"])
    s.push([-3, 0, -14, -2.6, 2.8, -13.6, "metal"], [2.6, 0, -14, 3, 2.8, -13.6, "metal"], [-3, 0, -11.4, -2.6, 2.8, -11, "metal"])
    L.lifts.push({ id: "l1", box: [3, -0.3, -13.5, 5, 0.1, -11.5], to: [0, 3.1, 0], speed: 1.2, pause: 2 })
    L.plates.push({ id: "p1", at: [-7, 0, -6] }, { id: "p2", at: [7, 0, -6] }, { id: "p3", at: [0, 3.2, -12.5] })
    L.doors.push(doorAt("d1", 0, -18.25, ["p1", "p2", "p3"]))
    L.terminals.push({ id: "t1", at: console_(s, -8.7, -16, [1, 0]), log: "attempts" })
    L.exit = alcove(s, 0, -18)
    L.triggers.push(
      { box: [-9, 0, -0.2, 9, 3, 2], say: "c3a_enter" },
      { box: [-9, 0, -9, 9, 3, -6.5], say: "c3a_figures" },
      { box: [-9, 0, -17.6, 9, 3, -15.5], say: "c3a_truth" },
    )
  }),

  room("c3b", (L, s) => {
    Object.assign(L, { chapter: 3, theme: "well", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 3, takeMax: 14, killY: -4, hintAt: [-6, 0, -4] })
    L.bounds = { x0: -8, z0: -24, x1: 8, z1: 5, h: 7 }
    // the floor is split by the well: south part, north part
    s.push([-8.5, -0.5, -7, 8.5, 0, 5.5, "floor"], [-8.5, -0.5, -24.5, 8.5, 0, -13, "floor"])
    s.push([-8.5, 7, -24.5, 8.5, 7.4, 5.5, "ceil"])
    wallRun(s, "x", -24.5, -24, -8.5, 8.5, 0, 7, [{ c: 0 }])
    wallRun(s, "x", 5, 5.5, -8.5, 8.5, 0, 7)
    wallRun(s, "z", -8.5, -8, -24, 5, -10, 17)
    wallRun(s, "z", 8, 8.5, -24, 5, -10, 17)
    s.push([-8.5, -10, -7.4, 8.5, -0.5, -7, "pit"], [-8.5, -10, -13, 8.5, -0.5, -12.6, "pit"], [-8.5, -10.5, -13, 8.5, -10, -7, "pit"])
    L.lifts.push({ id: "b1", box: [-1.2, -6, -13, 1.2, -5.6, -7], to: [0, 5.6, 0], on: ["p1"], speed: 5 })
    L.plates.push({ id: "p1", at: [-6, 0, -4] }, { id: "p2", at: [-6.5, 0, -22] })
    L.doors.push(doorAt("d1", 0, -24.25, ["p2"]))
    L.drones.push({ id: "s1", path: [[-6, -16], [6, -16]], y: 2.6, speed: 1.6, fov: 70, range: 9, scan: 3 })
    L.terminals.push({ id: "t1", at: console_(s, -7.7, -2, [1, 0]), log: "well" })
    L.exit = alcove(s, 0, -24)
    L.triggers.push({ box: [-8, 0, -0.2, 8, 3, 2], say: "c3b_enter" }, { box: [-8, 0, -6.9, 8, 3, -5], say: "c3b_well" })
  }),

  room("c3c", (L, s) => {
    Object.assign(L, { chapter: 3, theme: "cold", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 3, takeMax: 16, hintAt: [-5.25, 0, -9] })
    L.bounds = shell(s, -8, -20, 8, 5, 6, [{ side: "n", c: 0 }])
    // north-west vault behind a curtain; an east shelf served by a lift; a curtain across the exit lobby
    partition(s, -9, -8, -2.5, 6, [{ c: -5.25, w: 2.4, h: 3 }])
    wallRun(s, "z", -2.7, -2.3, -15.2, -9.2, 0, 6)
    wallRun(s, "x", -15.2, -14.8, -8, -2.3, 0, 6)
    s.push([4.5, 2.8, -14, 8, 3.2, -8, "metal"], [4.5, 0, -14, 4.9, 2.8, -13.6, "metal"], [4.5, 0, -8.4, 4.9, 2.8, -8, "metal"])
    L.lifts.push({ id: "l1", box: [2.5, -0.3, -12, 4.5, 0.1, -10], to: [0, 3.1, 0], speed: 1.6, pause: 1.5 })
    L.lasers.push(...curtain("a", -6.45, -4.05, -9), ...curtain("b", -8, 8, -16.5, ["!p1"]))
    L.plates.push({ id: "p1", at: [-6.5, 0, -3] })
    L.cells = [{ id: "c1", at: [-5.25, 0, -13] }, { id: "c2", at: [6.5, 3.2, -11] }]
    L.sockets = [{ id: "s1", at: [-1, 0, -6] }, { id: "s2", at: [5, 0, -18.5] }]
    L.doors.push(doorAt("d1", 0, -20.25, ["s1", "s2"]))
    L.terminals.push({ id: "t1", at: console_(s, 7.7, -3, [-1, 0]), log: "cold" })
    L.exit = alcove(s, 0, -20)
    L.triggers.push({ box: [-8, 0, -0.2, 8, 3, 2], say: "c3c_enter" }, { box: [-8, 0, -8.5, 8, 3, -6.5], say: "c3c_two" })
  }),

  // FINALE ------------------------------------------------------------------------
  room("fin", (L, s) => {
    Object.assign(L, { chapter: 4, theme: "core", spawn: [0, 0, 1], port: [0, 0, -1], maxEchoes: 3, takeMax: 16, hintAt: [0, 0, -11] })
    L.bounds = shell(s, -10, -24, 10, 5, 12, [{ side: "s", c: 7, w: 2.4, h: 3 }])
    // the core's chamber, opened from the south
    wallRun(s, "x", -11.2, -10.8, -3.4, 3.4, 0, 6, [{ c: 0 }])
    wallRun(s, "x", -17.4, -17, -3.4, 3.4, 0, 6)
    wallRun(s, "z", -3.4, -3, -17, -11.2, 0, 6)
    wallRun(s, "z", 3, 3.4, -17, -11.2, 0, 6)
    s.push([-3.4, 6, -17.4, 3.4, 6.4, -10.8, "ceil"])
    // west ledge, reached from a crate
    s.push([-10, 0, -17, -6.5, 1.4, -11, "metal"], [-6.2, 0, -12.6, -5.2, 0.7, -11.6, "crate"])
    // east platform, served by a lift
    s.push([6.5, 2.8, -17, 10, 3.2, -11, "metal"], [9.6, 0, -17, 10, 2.8, -16.6, "metal"], [9.6, 0, -11.4, 10, 2.8, -11, "metal"])
    L.lifts.push({ id: "l1", box: [4.5, -0.3, -15, 6.5, 0.1, -13], to: [0, 3.1, 0], speed: 1.2, pause: 2 })
    L.plates.push({ id: "b1", at: [-8.25, 1.4, -14] }, { id: "b2", at: [8.25, 3.2, -14] }, { id: "b3", at: [0, 0, -21] })
    L.doors.push(doorAt("core", 0, -11, ["b1", "b2", "b3"]))
    // the lift home, in its own alcove south-east
    s.push([5.3, -0.5, 5.5, 8.7, 0, 8.5, "floor"], [5.3, 0, 5.5, 5.8, 3, 8, "wall"], [8.2, 0, 5.5, 8.7, 3, 8, "wall"])
    s.push([5.3, 0, 8, 8.7, 3, 8.5, "wall"], [5.3, 3, 5.5, 8.7, 3.4, 8.5, "ceil"])
    L.doors.push({ id: "home", box: [5.8, 0, 5.15, 8.2, 3, 5.35], open: ["b1", "b2", "b3"] })
    L.exits = [
      { id: "release", box: [-1.5, 0, -16, 1.5, 4, -12.6] },
      { id: "stay", box: [5.8, 0, 6.4, 8.2, 3, 7.8] },
    ]
    L.terminals.push({ id: "t1", at: console_(s, -9.7, -3, [1, 0]), log: "core" })
    L.triggers.push(
      { box: [-10, 0, -0.2, 10, 3, 2], say: "fin_enter" },
      { box: [-3, 0, -10.8, 3, 3, -8.5], say: "fin_door" },
      { box: [-1.5, 0, -12.6, 1.5, 3, -11.2], say: "fin_inside" },
    )
  }),
]

export const levelById = (id) => LEVELS.find((l) => l.id === id)
