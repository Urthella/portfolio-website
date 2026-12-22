// Linearize: the rules, the solver and the level generator. No DOM.
//
// A history is what clients of a replicated register saw:
//   { init, end, ops: [{ id, client, kind, inv, res, ... }] }
// Each op ran somewhere inside its bar [inv, res]. kind:
//   "w"   write `value`
//   "r"   read that returned `value`
//   "cas" compare-and-set `from` -> `to`; `ok` says whether it reported success
// An op with res: null timed out: the client never heard back, so it may or
// may not have taken effect (its bar runs to `end`).
// A placement maps op id -> the moment it took effect, or null for "never".

import { rng } from "../shared/rng.js"

/**
 * Apply the ops in placement order and grade each one.
 * Returns { ok, status: { id: "ok" | "bad" | "skip" }, track: [{ at, value }] },
 * where track is the register's value over time (for drawing the step line).
 */
export function check(history, placement) {
  const status = {}
  // no position = "never took effect", which only a timed-out op can claim
  for (const op of history.ops) if (placement[op.id] == null) status[op.id] = op.res == null ? "skip" : "bad"
  const order = history.ops
    .map((op, i) => ({ op, at: placement[op.id], i }))
    .filter(({ at }) => at != null)
    .sort((a, b) => a.at - b.at || a.i - b.i)
  let reg = history.init
  const track = [{ at: 0, value: reg }]
  for (const { op, at } of order) {
    let ok
    if (op.kind === "w") {
      reg = op.value
      track.push({ at, value: reg })
      ok = true
    } else if (op.kind === "r") {
      ok = reg === op.value
    } else {
      ok = op.ok ? reg === op.from : reg !== op.from
      if (op.ok && ok) {
        reg = op.to
        track.push({ at, value: reg })
      }
    }
    status[op.id] = ok && inBar(history, op, at) ? "ok" : "bad"
  }
  return { ok: Object.values(status).every((s) => s !== "bad"), status, track }
}

/** The register after `op` runs on `reg`, or undefined when op's reported result can't happen. */
function apply(op, reg) {
  if (op.kind === "w") return op.value
  if (op.kind === "r") return reg === op.value ? reg : undefined
  if (op.ok) return reg === op.from ? op.to : undefined
  return reg !== op.from ? reg : undefined
}

/**
 * A placement that makes every op ok, or null when the history is not
 * linearizable. Dots land at least `gap` apart (a small gap = room for a finger).
 *
 * Dynamic programming over (ops placed so far, register value): for a fixed
 * order, placing each dot as early as its bar allows is optimal, so per state
 * we only keep the earliest last dot. 2^n states, fine for the dozen ops a
 * level has.
 */
export function solve(history, gap = 0) {
  const ops = history.ops
  const n = ops.length
  gap = Math.max(gap, 1e-6) // strictly increasing, so check() sees the same order
  let required = 0
  ops.forEach((op, i) => op.res != null && (required |= 1 << i))

  let frontier = new Map([[`0|${history.init}`, { mask: 0, reg: history.init, last: -Infinity, op: -1, parent: null }]])
  for (let placed = 0; placed <= n && frontier.size; placed++) {
    for (const s of frontier.values()) if ((s.mask & required) === required) return placementOf(history, s)
    const next = new Map()
    for (const s of frontier.values()) {
      for (let i = 0; i < n; i++) {
        if (s.mask & (1 << i)) continue
        const at = Math.max(ops[i].inv, s.last + gap)
        if (at > barEnd(history, ops[i])) continue
        // a required op whose bar closes before the next free slot can never be placed
        let dead = false
        for (let j = 0; j < n && !dead; j++) {
          if (j !== i && !(s.mask & (1 << j)) && required & (1 << j) && barEnd(history, ops[j]) < at + gap) dead = true
        }
        if (dead) continue
        const reg = apply(ops[i], s.reg)
        if (reg === undefined) continue
        const mask = s.mask | (1 << i)
        const key = `${mask}|${reg}`
        const best = next.get(key)
        if (!best || at < best.last) next.set(key, { mask, reg, last: at, op: i, parent: s })
      }
    }
    frontier = next
  }
  return null
}

/**
 * Why a history is not linearizable, as the ops the player should look at:
 *   { kind: "phantom", ids }  an op saw a value nobody ever wrote
 *   { kind: "conflict", ids } a smallest set of ops that can't all be true
 * null when the history is fine.
 */
export function explain(history) {
  if (solve(history)) return null
  const phantoms = phantomIds(history)
  if (phantoms.length) return { kind: "phantom", ids: phantoms }
  // drop ops one at a time while the rest still breaks; never drop the write
  // a read depends on, or the "explanation" would just be a phantom read
  let core = history.ops
  for (let changed = true; changed; ) {
    changed = false
    for (const op of core) {
      const rest = core.filter((o) => o !== op)
      const h = { ...history, ops: rest }
      if (!phantomIds(h).length && !solve(h)) {
        core = rest
        changed = true
        break
      }
    }
  }
  return { kind: "conflict", ids: core.map((o) => o.id) }
}

/** Ops that observed a value no op in this history (or the initial value) could have produced. */
function phantomIds(history) {
  const produced = new Set([history.init])
  for (const op of history.ops) {
    if (op.kind === "w") produced.add(op.value)
    if (op.kind === "cas" && op.ok) produced.add(op.to)
  }
  return history.ops
    .filter((op) => (op.kind === "r" && !produced.has(op.value)) || (op.kind === "cas" && op.ok && !produced.has(op.from)))
    .map((op) => op.id)
}

function placementOf(history, state) {
  const placement = Object.fromEntries(history.ops.map((op) => [op.id, null]))
  for (let s = state; s.parent; s = s.parent) placement[history.ops[s.op].id] = s.last
  return placement
}

const op = (id, client, kind, inv, res, rest) => ({ id, client, kind, inv, res, ...rest })
const W = (id, client, inv, res, value) => op(id, client, "w", inv, res, { value })
const R = (id, client, inv, res, value) => op(id, client, "r", inv, res, { value })
const CAS = (id, client, inv, res, from, to, ok) => op(id, client, "cas", inv, res, { from, to, ok })

/**
 * The campaign: each level teaches one idea. `bug` is the true verdict
 * (tests hold every level to it). `key` names its strings in the UI.
 */
export const LEVELS = [
  { key: "drag", bug: false, history: { init: 0, end: 9, ops: [W("a", 0, 1, 7, 1), R("b", 1, 2, 5, 1)] } },
  {
    key: "lastWrite",
    bug: false,
    history: { init: 0, end: 11, ops: [W("a", 0, 1, 7, 1), W("b", 1, 2, 6, 2), R("c", 2, 8, 10, 1)] },
  },
  {
    key: "readers",
    bug: false,
    history: { init: 0, end: 11, ops: [W("a", 0, 0.5, 2, 1), W("b", 1, 3, 10, 2), R("c", 2, 4, 7.5, 2), R("d", 0, 5, 9, 1)] },
  },
  {
    key: "phantom",
    bug: true,
    history: { init: 0, end: 10, ops: [W("a", 0, 1, 3, 1), W("b", 1, 2, 6, 2), R("c", 2, 7, 9, 3)] },
  },
  {
    key: "stale",
    bug: true,
    history: {
      init: 0,
      end: 11,
      ops: [W("a", 0, 0.5, 2.5, 1), W("b", 1, 3, 5, 2), R("c", 2, 5.5, 7, 2), R("d", 0, 7.5, 9.5, 1)],
    },
  },
  {
    key: "cas",
    bug: false,
    history: { init: 0, end: 10, ops: [R("a", 2, 0.5, 2, 0), CAS("b", 0, 1, 6, 0, 4, true), CAS("c", 1, 1, 4, 0, 7, false), R("d", 2, 7, 9, 4)] },
  },
  {
    key: "lostUpdate",
    bug: true,
    history: {
      init: 0,
      end: 11,
      ops: [R("a", 2, 0.5, 1.5, 0), CAS("b", 0, 2, 6, 0, 1, true), CAS("c", 1, 3, 7, 0, 2, true), R("d", 2, 8, 9.5, 2)],
    },
  },
  {
    key: "timeout",
    bug: false,
    history: { init: 0, end: 10, ops: [W("a", 0, 1, null, 5), R("b", 1, 2, 4, 0), R("c", 2, 6, 8, 5)] },
  },
  {
    key: "never",
    bug: false,
    history: { init: 0, end: 10, ops: [W("a", 0, 0.5, 2, 1), W("b", 1, 2.5, null, 9), R("c", 2, 4, 6, 1), R("d", 0, 7, 9, 1)] },
  },
  {
    key: "final",
    bug: false,
    history: {
      init: 0,
      end: 10,
      ops: [
        W("a", 0, 0.5, 3, 1),
        W("b", 3, 1, null, 3),
        CAS("c", 1, 2, 5, 1, 2, true),
        R("d", 2, 4, 6.5, 2),
        R("e", 2, 7, 9, 3),
      ],
    },
  },
]

/** How far a timed-out op's bar is drawn solid before it fades out. */
export const TIMEOUT_SPAN = 3

/** Where every dot starts: the middle of its bar (a timed-out bar's solid part). */
export function initialPlacement(history) {
  return Object.fromEntries(
    history.ops.map((op) => [op.id, (op.inv + (op.res ?? Math.min(history.end, op.inv + TIMEOUT_SPAN))) / 2]),
  )
}

const round = (v) => Math.round(v * 20) / 20

/**
 * Deal a history. Fair ones (bug: false) are linearizable with `gap` room
 * between dots and not already solved by the starting dots; buggy ones are
 * a real run with one reply corrupted until no order explains it.
 * opts: { clients, ops, cas (chance an op is a CAS), timeouts, bug, gap }
 */
export function generate(seed, { clients, ops: total, cas = 0, timeouts = 0, bug = false, gap = 0.6 }) {
  const rand = rng(seed)
  for (let attempt = 0; attempt < 500; attempt++) {
    const h = simulate(rand, clients, total, cas, timeouts)
    if (bug) {
      const broken = corrupt(rand, h)
      if (broken) return broken
    } else if (solve(h, gap) && !check(h, initialPlacement(h)).ok) {
      return h
    }
  }
  throw new Error("generate: no history fits these options")
}

/** A correct run of `clients` against one register: each client waits for a reply before its next request. */
function simulate(rand, clients, total, casChance, timeouts) {
  const counts = Array(clients).fill(1)
  for (let i = clients; i < total; i++) counts[rand.int(0, clients - 1)]++
  const lanes = [...Array(clients).keys()].sort(() => rand() - 0.5)
  const timedLanes = new Set(lanes.slice(0, Math.min(timeouts, clients)))

  const ops = []
  for (let c = 0; c < clients; c++) {
    let t = rand.range(0, 1.2)
    for (let k = 0; k < counts[c]; k++) {
      const d = rand.range(1.3, 3.4)
      const timedOut = k === counts[c] - 1 && timedLanes.has(c)
      ops.push({ client: c, inv: round(t), res: timedOut ? null : round(t + d), d })
      t += d + rand.range(0.3, 1.4)
    }
  }
  const end = round(Math.max(...ops.map((o) => (o.res == null ? o.inv + TIMEOUT_SPAN + 0.4 : o.res + 0.8))))

  // where each op really took effect; a timed-out write happened about half the time
  for (const o of ops) {
    if (o.res != null) o.point = o.inv + o.d * rand.range(0.15, 0.85)
    else o.point = rand.chance(0.55) ? o.inv + rand.range(0.2, TIMEOUT_SPAN - 0.2) : null
  }

  // single digits first, they read faster
  const shuffled = (lo, hi) => [...Array(hi - lo + 1).keys()].map((v) => v + lo).sort(() => rand() - 0.5)
  const pool = [...shuffled(10, 15), ...shuffled(1, 9)]
  const fresh = () => pool.pop()
  let reg = 0
  const produced = [0]
  for (const o of ops.filter((o) => o.point != null).sort((a, b) => a.point - b.point)) {
    const roll = rand()
    if (o.res == null || (roll >= casChance && (produced.length === 1 ? rand.chance(0.7) : rand.chance(0.45)))) {
      Object.assign(o, { kind: "w", value: fresh() })
      reg = o.value
      produced.push(reg)
    } else if (roll >= casChance) {
      Object.assign(o, { kind: "r", value: reg })
    } else if (rand.chance(0.55)) {
      Object.assign(o, { kind: "cas", from: reg, to: fresh(), ok: true })
      reg = o.to
      produced.push(reg)
    } else {
      const others = produced.filter((v) => v !== reg)
      Object.assign(o, { kind: "cas", from: others.length ? rand.pick(others) : fresh(), to: fresh(), ok: false })
    }
  }
  for (const o of ops) if (o.point == null) Object.assign(o, { kind: "w", value: fresh() })

  ops.sort((a, b) => a.inv - b.inv)
  return {
    init: 0,
    end,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- d and point are build-only fields, dropped here
    ops: ops.map(({ d: _d, point: _p, ...o }, i) => ({ id: String.fromCharCode(97 + i), ...o })),
  }
}

/** Corrupt one reply of a correct run so that no order explains it, without inventing a value. */
function corrupt(rand, history) {
  const candidates = history.ops.filter((o) => o.kind === "r" || o.kind === "cas")
  if (!candidates.length) return null
  for (let tries = 0; tries < 12; tries++) {
    const broken = structuredClone(history)
    const id = rand.pick(candidates).id
    const op = broken.ops.find((o) => o.id === id)
    if (op.kind === "r") {
      const others = [...new Set([history.init, ...history.ops.filter((o) => o.kind === "w").map((o) => o.value)])].filter(
        (v) => v !== op.value,
      )
      if (!others.length) continue
      op.value = rand.pick(others)
    } else {
      op.ok = !op.ok
    }
    if (!solve(broken) && explain(broken)?.kind === "conflict") return broken
  }
  return null
}

/** Where an op's bar ends: its reply, or the end of the timeline if the reply never came. */
export const barEnd = (history, op) => (op.res == null ? history.end : op.res)

const inBar = (history, op, at) => at >= op.inv && at <= barEnd(history, op)
