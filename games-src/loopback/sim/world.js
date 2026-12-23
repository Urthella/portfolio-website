// LOOPBACK's rules. One fixed-step tick at a time, deterministic, no rendering.
//
// The loop: every room has a port. Standing on it you can start a take. During a take your body
// stays on the port and you steer a projection made of light; ending the take turns the projection
// into an echo and restarts the loop. Every loop replays all echoes from the start, in step with
// you. Echoes press plates, block laser beams and draw a drone's eye. A door closing through an
// echo desyncs it (a paradox); it comes back next loop.

import { bodyBox, moveBody, overlaps, rayBox, rayBoxes } from "./collide.js"

export const TICK = 1 / 60
const RUN = 4.2
const ACC = 50
const AIR = 16
const G = 22
const JUMP_V = Math.sqrt(2 * G * 1.15)
const COYOTE = 0.12
const BUFFER = 0.12
const CUT = 3 // gravity multiplier while rising after jump is let go: a tap is a hop, a hold a full jump
const PORT_R = 0.9
const REACH = 1.2 // how close a cell or socket must be to take or seat it
const CARRY_Y = 1 // a carried cell rides at the carrier's chest
const CATCH = 0.45 // seconds a drone needs to see you before it calls it

const box = (a) => ({ min: [a[0], a[1], a[2]], max: [a[3], a[4], a[5]], mat: a[6] })
const copy = (b) => ({ min: [...b.min], max: [...b.max] })
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const turn = (from, to, max) => {
  const d = wrap(to - from)
  return Math.abs(d) <= max ? to : from + Math.sign(d) * max
}
const approach = (a, b, max) => (Math.abs(b - a) <= max ? b : a + Math.sign(b - a) * max)
const inside = (p, b) =>
  p[0] >= b.min[0] && p[0] <= b.max[0] && p[1] >= b.min[1] && p[1] <= b.max[1] && p[2] >= b.min[2] && p[2] <= b.max[2]

const body = (p, yaw = 0) => ({ p: [...p], v: [0, 0, 0], yaw, grounded: true, ground: null, coyote: 0, jumpBuf: 0 })
const frameOf = (b, act = false) => [b.p[0], b.p[1], b.p[2], b.yaw, Math.hypot(b.v[0], b.v[2]), b.grounded ? 1 : 0, act ? 1 : 0]

export function createWorld(level) {
  const w = {
    level,
    spawn: level.spawn,
    port: level.port ?? null,
    maxEchoes: level.port ? (level.maxEchoes ?? 1) : 0,
    takeTicks: Math.round((level.takeMax ?? 12) / TICK),
    statics: (level.solids ?? []).map(box),
    plates: (level.plates ?? []).map((p) => ({ need: 1, ...p, size: p.size ?? (p.need > 1 ? 1.8 : 1.2), down: false, n: 0 })), // need: bodies it takes
    doors: (level.doors ?? []).map((d) => {
      const base = box(d.box)
      return { speed: 2.5, hold: 0, ...d, base, box: copy(base), o: 0, heldT: 0 }
    }),
    lifts: (level.lifts ?? []).map((l) => {
      const base = box(l.box)
      return { speed: 1.5, pause: 1, ...l, base, box: copy(base), u: 0, dir: 1, pauseT: 0, len: Math.hypot(...l.to) }
    }),
    lasers: (level.lasers ?? []).map((l) => {
      const d = [l.to[0] - l.from[0], l.to[1] - l.from[1], l.to[2] - l.from[2]]
      const len = Math.hypot(...d)
      return { ...l, cond: l.on, dir: d.map((x) => x / len), len, on: !l.on, end: [...l.to] }
    }),
    drones: (level.drones ?? []).map((d) => ({ speed: 2, fov: 70, range: 9, scan: 2.5, sweep: 0, period: 6, ...d })),
    terminals: level.terminals ?? [],
    cells: (level.cells ?? []).map((c) => ({ ...c, pos: [...c.at], by: null, in: null })),
    sockets: level.sockets ?? [],
    triggers: (level.triggers ?? []).map((t) => ({ ...t, zone: box(t.box) })),
    lights: (level.lights ?? []).map((l) => ({ ...l, got: false })), // the crew's memories: gathered once, kept across loops
    exits: (level.exits ?? (level.exit ? [{ id: "exit", box: level.exit }] : [])).map((e) => ({ id: e.id, zone: box(e.box) })),
    killY: level.killY ?? -20,
    echoes: [],
    said: new Set(),
    done: false,
    prompt: null,
  }
  w.player = body(w.spawn, level.yaw ?? Math.PI)
  resetLoop(w, false)
  return w
}

const holds = (w, list) => list.every((id) => (id[0] === "!" ? !w.down[id.slice(1)] : !!w.down[id]))

function setDoor(d, o) {
  const h = (d.base.max[1] - d.base.min[1]) * o
  d.box.min[1] = d.base.min[1] + h
  d.box.max[1] = d.base.max[1] + h
}
function setLift(l, u) {
  for (let i = 0; i < 3; i++) {
    l.box.min[i] = l.base.min[i] + l.to[i] * u
    l.box.max[i] = l.base.max[i] + l.to[i] * u
  }
}

function resetLoop(w, toPort = true) {
  w.loopT = 0
  w.mode = "free"
  w.proj = null
  w.take = null
  w.down = {}
  for (const p of w.plates) Object.assign(p, { down: false, n: 0 })
  for (const d of w.doors) {
    d.o = d.open && holds(w, d.open) ? 1 : 0
    d.heldT = 0
    setDoor(d, d.o)
  }
  for (const l of w.lifts) {
    l.u = 0
    l.dir = 1
    l.pauseT = 0
    setLift(l, 0)
  }
  for (const d of w.drones) {
    d.pos = [d.path[0][0], d.y, d.path[0][1]]
    d.seg = 1 % d.path.length
    d.yaw = d.yaw0 ?? d.yaw ?? (d.path.length > 1 ? Math.atan2(d.path[1][0] - d.path[0][0], d.path[1][1] - d.path[0][1]) : 0)
    d.yaw0 = d.yaw
    d.state = "patrol"
    d.timer = 0
    d.target = null
  }
  for (const c of w.cells) Object.assign(c, { pos: [...c.at], by: null, in: null })
  for (const e of w.echoes) e.alive = true
  if (toPort) w.player = body(w.port ?? w.spawn, w.player.yaw)
}

const echoAt = (e, t) => e.frames[Math.min(t, e.frames.length - 1)]

const reach = (a, p) => Math.hypot(a[0] - p[0], a[2] - p[2]) < REACH && Math.abs(a[1] - p[1]) < 1
/** Feet f on plate p: inside its square and level with it. */
export const onPlate = (f, p) => Math.abs(f[0] - p.at[0]) <= p.size / 2 && Math.abs(f[2] - p.at[2]) <= p.size / 2 && Math.abs(f[1] - p.at[1]) < 0.3

const nearest = (list, at, p) =>
  list.filter((x) => reach(at(x), p)).sort((a, b) => Math.hypot(at(a)[0] - p[0], at(a)[2] - p[2]) - Math.hypot(at(b)[0] - p[0], at(b)[2] - p[2]))[0]
const freeSocket = (w, p) => nearest(w.sockets.filter((s) => !w.cells.some((c) => c.in === s.id)), (s) => s.at, p)
const looseCell = (w, p) => nearest(w.cells.filter((c) => c.by === null), (c) => c.pos, p)

/** The top of the highest solid under p that a loose cell can rest on (a lift rising a little still counts). */
function restOn(p, solids) {
  let y = -Infinity
  for (const b of solids) {
    if (p[0] < b.min[0] || p[0] > b.max[0] || p[2] < b.min[2] || p[2] > b.max[2]) continue
    if (b.max[1] <= p[1] + 0.5 && b.max[1] > y) y = b.max[1]
  }
  return y === -Infinity ? p[1] : y
}

/** A carrier that breaks lets go of its cell where it stood. */
function release(w, who, p) {
  for (const c of w.cells) if (c.by === who) Object.assign(c, { by: null, pos: [p[0], p[1], p[2]] })
}

/** who presses act at p: seat or drop what they carry, or take the nearest cell. Returns whether anything happened. */
function handle(w, who, p, ev) {
  const held = w.cells.find((c) => c.by === who)
  if (held) {
    const s = freeSocket(w, p)
    held.by = null
    held.pos = s ? [...s.at] : [p[0], p[1], p[2]]
    held.in = s ? s.id : null
    ev.push(s ? { type: "socket", id: s.id, on: true } : { type: "drop", cell: held.id })
    return true
  }
  const c = looseCell(w, p)
  if (!c) return false
  if (c.in) ev.push({ type: "socket", id: c.in, on: false })
  Object.assign(c, { by: who, in: null })
  ev.push({ type: "pickup", cell: c.id, by: who })
  return true
}

function stepBody(b, input, solids) {
  const dt = TICK
  let ix = input.x || 0
  let iz = input.z || 0
  const len = Math.hypot(ix, iz)
  if (len > 1) {
    ix /= len
    iz /= len
  }
  const a = (b.grounded ? ACC : AIR) * dt
  const dvx = ix * RUN - b.v[0]
  const dvz = iz * RUN - b.v[2]
  const dl = Math.hypot(dvx, dvz)
  const k = dl > a ? a / dl : 1
  b.v[0] += dvx * k
  b.v[2] += dvz * k
  if (len > 0.1) b.yaw = turn(b.yaw, Math.atan2(ix, iz), 14 * dt)

  b.jumpBuf = input.jump ? BUFFER : Math.max(0, b.jumpBuf - dt)
  b.coyote = b.grounded ? COYOTE : Math.max(0, b.coyote - dt)
  let jumped = false
  if (b.jumpBuf > 0 && b.coyote > 0) {
    b.v[1] = JUMP_V
    b.jumpBuf = 0
    b.coyote = 0
    jumped = true
  }
  // jumpHeld absent means held, so scripted inputs that only press jump still get full jumps
  b.v[1] -= G * dt * (!jumped && b.v[1] > 0 && input.jumpHeld === false ? CUT : 1)
  const r = moveBody(b.p, b.v, dt, solids, b.grounded && !jumped)
  b.p = r.p
  b.v = r.v
  b.grounded = r.grounded
  b.ground = r.ground
  return jumped
}

function sees(w, d, p, solids) {
  const tx = p[0] - d.pos[0]
  const ty = p[1] + 1 - d.pos[1]
  const tz = p[2] - d.pos[2]
  const dist = Math.hypot(tx, ty, tz)
  if (dist > d.range) return false
  if (Math.abs(wrap(Math.atan2(tx, tz) - d.yaw)) > ((d.fov / 2) * Math.PI) / 180) return false
  return !rayBoxes(d.pos, [tx / dist, ty / dist, tz / dist], dist - 0.05, solids)
}

/** Advance the world one tick. Input: { x, z, jump, act, take, restart, clear }, edges for the buttons. */
export function stepWorld(w, input) {
  const ev = []
  if (w.done) return ev
  const dt = TICK

  if (input.clear && w.echoes.length) {
    w.echoes = []
    resetLoop(w)
    ev.push({ type: "clear" })
    return ev
  }
  if (input.restart) {
    if (w.mode === "recording") ev.push({ type: "takeLost", cause: "restart" })
    resetLoop(w)
    ev.push({ type: "restart" })
    return ev
  }
  if (input.take) {
    if (w.mode === "recording") {
      endTake(w, ev, false)
    } else if (!w.maxEchoes) {
      ev.push({ type: "noPort" })
    } else if (!atPort(w)) {
      ev.push({ type: "notAtPort" })
    } else {
      if (w.echoes.length >= w.maxEchoes) {
        w.echoes.shift()
        ev.push({ type: "overwrite" })
      }
      resetLoop(w)
      w.mode = "recording"
      w.proj = body(w.player.p, w.player.yaw)
      w.take = [frameOf(w.proj)]
      ev.push({ type: "takeStart" })
    }
    return ev
  }

  w.loopT++
  const recording = w.mode === "recording"
  const ctrl = recording ? w.proj : w.player
  const echoes = w.echoes.map((e) => (e.alive ? echoAt(e, w.loopT) : null))
  const live = recording ? [w.player, w.proj] : [w.player]

  // plates, from where everyone stands now; a cell left lying on one weighs as much as a body
  const feet = [...live.map((b) => b.p), ...echoes.filter(Boolean), ...w.cells.filter((c) => c.by === null && !c.in).map((c) => c.pos)]
  for (const p of w.plates) {
    p.n = feet.filter((f) => onPlate(f, p)).length
    const down = p.n >= p.need
    if (down !== p.down) ev.push({ type: "plate", id: p.id, down })
    p.down = down
    w.down[p.id] = down
  }
  for (const s of w.sockets) w.down[s.id] = w.cells.some((c) => c.in === s.id)

  // doors slide up when open; they never close on a live body
  for (const d of w.doors) {
    const want = d.open ? holds(w, d.open) : false
    d.heldT = want ? d.hold : Math.max(0, d.heldT - dt)
    const next = approach(d.o, want || d.heldT > 0 ? 1 : 0, d.speed * dt)
    if (next === d.o) continue
    setDoor(d, next)
    if (next < d.o && live.some((b) => overlaps(b.p, d.box))) setDoor(d, d.o)
    else d.o = next
  }

  // lifts carry whoever stands on them and stop for anyone in the way
  const fixed = [...w.statics, ...w.doors.map((d) => d.box)]
  for (const l of w.lifts) {
    let u = l.u
    if (l.on) u = approach(l.u, holds(w, l.on) ? 1 : 0, (l.speed / l.len) * dt)
    else if (l.pauseT > 0) l.pauseT -= dt
    else {
      u = Math.min(1, Math.max(0, l.u + ((l.dir * l.speed) / l.len) * dt))
      if (u === 1 || u === 0) {
        l.dir = u === 1 ? -1 : 1
        l.pauseT = l.pause
      }
    }
    if (u === l.u) continue
    const delta = l.to.map((x) => x * (u - l.u))
    const riders = live.filter((b) => b.ground === l.box)
    setLift(l, u)
    const moved = riders.map((b) => b.p.map((x, i) => x + delta[i]))
    const blocked =
      moved.some((p) => fixed.some((f) => overlaps(p, f))) || live.some((b) => !riders.includes(b) && overlaps(b.p, l.box))
    if (blocked) {
      setLift(l, l.u)
      continue
    }
    riders.forEach((b, i) => (b.p = moved[i]))
    l.u = u
  }

  const solids = [...fixed, ...w.lifts.map((l) => l.box)]
  if (stepBody(ctrl, input, solids)) ev.push({ type: "jump" })
  if (recording) stepBody(w.player, {}, solids)
  if (w.player.p[1] < w.killY) return die(w, ev, "fall")
  if (recording && w.proj.p[1] < w.killY) {
    ev.push({ type: "takeLost", cause: "fall" })
    resetLoop(w)
    return ev
  }

  // a door or lift moving through an echo desyncs it
  const moving = [...w.doors.map((d) => d.box), ...w.lifts.map((l) => l.box)]
  w.echoes.forEach((e, i) => {
    if (!echoes[i] || !moving.some((b) => overlaps(echoes[i], b))) return
    release(w, i, echoes[i])
    e.alive = false
    echoes[i] = null
    ev.push({ type: "paradox", echo: i })
  })

  // lasers: light bodies (echoes, the projection) and doors cut the beam; the live body dies in it
  const shields = [...echoes.filter(Boolean).map(bodyBox), ...(recording ? [bodyBox(w.proj.p)] : []), ...moving]
  for (const l of w.lasers) {
    l.on = l.cond ? holds(w, l.cond) : true
    if (!l.on) {
      l.end = [...l.from]
      continue
    }
    let t = l.len
    for (const s of shields) {
      const h = rayBox(l.from, l.dir, s)
      if (h !== null && h < t) t = h
    }
    l.end = l.from.map((x, i) => x + l.dir[i] * t)
    const hit = rayBox(l.from, l.dir, bodyBox(w.player.p))
    if (hit !== null && hit <= t) return die(w, ev, "laser")
  }

  // drones: echoes and the projection draw their eye first; seeing you for a moment is enough
  for (const d of w.drones) {
    const target = () => (d.target === "proj" ? (recording ? w.proj.p : null) : d.target === "you" ? w.player.p : echoes[d.target])
    if (d.state === "patrol") {
      if (d.path.length > 1) {
        const [tx, tz] = d.path[d.seg]
        const dx = tx - d.pos[0]
        const dz = tz - d.pos[2]
        const dist = Math.hypot(dx, dz)
        const want = Math.atan2(dx, dz)
        if (dist > 1e-6) d.yaw = turn(d.yaw, want, 3 * dt)
        if (dist <= d.speed * dt) {
          d.pos[0] = tx
          d.pos[2] = tz
          d.seg = (d.seg + 1) % d.path.length
        } else if (Math.abs(wrap(want - d.yaw)) < 0.45) {
          d.pos[0] += (dx / dist) * d.speed * dt
          d.pos[2] += (dz / dist) * d.speed * dt
        }
      } else {
        const sweep = d.sweep * Math.sin((w.loopT * dt * 2 * Math.PI) / d.period)
        d.yaw = turn(d.yaw, d.yaw0 + sweep, 2 * dt) // eases back after a scan
      }
      const lights = [...echoes.map((p, i) => (p ? i : null)).filter((i) => i !== null), ...(recording ? ["proj"] : [])]
      const seen = lights.find((i) => sees(w, d, i === "proj" ? w.proj.p : echoes[i], solids))
      if (seen !== undefined) {
        Object.assign(d, { state: "scan", target: seen, timer: 0 })
        ev.push({ type: "droneScan", drone: d.id })
      } else if (sees(w, d, w.player.p, solids)) {
        Object.assign(d, { state: "alert", target: "you", timer: 0 })
        ev.push({ type: "droneAlert", drone: d.id })
      }
      continue
    }
    const p = target()
    if (!p || !sees(w, d, p, solids)) {
      Object.assign(d, { state: "patrol", target: null, timer: 0 })
      continue
    }
    d.yaw = turn(d.yaw, Math.atan2(p[0] - d.pos[0], p[2] - d.pos[2]), 4 * dt)
    d.timer += dt
    if (d.state === "alert" && d.timer >= CATCH) return die(w, ev, "drone")
    if (d.state === "scan" && d.timer >= d.scan) {
      ev.push({ type: "derez", drone: d.id, echo: d.target })
      Object.assign(d, { state: "patrol", target: null, timer: 0 })
      if (p === w.proj?.p) {
        ev.push({ type: "takeLost", cause: "drone" })
        resetLoop(w)
        return ev
      }
      const j = w.echoes.findIndex((_, i) => echoes[i] === p)
      release(w, j, p)
      w.echoes[j].alive = false
    }
  }

  // cells: echoes repeat the act presses of their take, then the live body acts; carried cells follow
  w.echoes.forEach((e, i) => {
    if (echoes[i] && w.loopT < e.frames.length && e.frames[w.loopT][6]) handle(w, i, echoes[i], ev)
  })
  const me = recording ? "proj" : "you"
  const usedCell = input.act && handle(w, me, ctrl.p, ev)
  for (const c of w.cells) {
    const p = c.by === me ? ctrl.p : typeof c.by === "number" ? echoes[c.by] : null
    if (p) c.pos = [p[0], p[1] + CARRY_Y, p[2]]
    else if (c.by === null && !c.in) c.pos[1] = restOn(c.pos, solids) // loose cells fall, and ride lifts
  }

  if (recording) {
    w.take.push(frameOf(w.proj, input.act))
    if (w.take.length - 1 >= w.takeTicks) endTake(w, ev, true)
  }

  for (const t of w.triggers) {
    if (w.said.has(t) || !inside(ctrl.p, t.zone)) continue
    w.said.add(t)
    ev.push({ type: "say", key: t.say })
  }
  for (const l of w.lights) {
    const dy = ctrl.p[1] - l.at[1]
    if (l.got || Math.hypot(ctrl.p[0] - l.at[0], ctrl.p[2] - l.at[2]) > 0.8 || dy < -0.4 || dy > 1) continue
    l.got = true
    ev.push({ type: "light", id: l.id })
  }
  const exit = w.exits.find((e) => inside(w.player.p, e.zone))
  if (exit) {
    w.done = exit.id
    ev.push({ type: "exit", id: exit.id })
  }

  const term = w.mode === "free" && w.terminals.find((t) => Math.hypot(t.at[0] - w.player.p[0], t.at[2] - w.player.p[2]) < 1.4)
  const carried = w.cells.some((c) => c.by === me)
  const cellAct = carried ? (freeSocket(w, ctrl.p) ? "seat" : "drop") : looseCell(w, ctrl.p) && "take"
  w.prompt = cellAct // E acts on a cell before a terminal, so the prompt does too
    ? { kind: cellAct }
    : term
      ? { kind: "log", id: term.id, log: term.log }
      : w.mode === "recording"
        ? { kind: "recording" }
        : atPort(w)
          ? { kind: "port" }
          : null
  if (input.act && term && !usedCell) ev.push({ type: "log", key: term.log })
  return ev
}

function atPort(w) {
  if (!w.port) return false
  return Math.hypot(w.player.p[0] - w.port[0], w.player.p[2] - w.port[2]) <= PORT_R && Math.abs(w.player.p[1] - w.port[1]) < 0.5
}

function endTake(w, ev, auto) {
  w.echoes.push({ frames: w.take, alive: true })
  resetLoop(w)
  ev.push({ type: "takeEnd", auto })
}

function die(w, ev, cause) {
  if (w.mode === "recording") ev.push({ type: "takeLost", cause })
  ev.push({ type: "death", cause })
  resetLoop(w)
  return ev
}

/** Where echo i stands this tick, or null if it has desynced. [x, y, z, yaw, speed, grounded, act] */
export const echoFrame = (w, i) => (w.echoes[i].alive ? echoAt(w.echoes[i], w.loopT) : null)
