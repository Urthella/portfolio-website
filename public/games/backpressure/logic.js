// Backpressure: the rules. A job queue in front of a fragile downstream API.
// Pure and deterministic: same seed, same ticks, same run. No DOM, so node --test can import it.

import { rng } from "../shared/rng.js"

/** What each failure costs from the error budget (100). */
export const COST = { drop: 1, expired: 2, storm: 3, lost: 5 }

export const MAX_ATTEMPTS = 5
export const BACKOFF = 0.5 // seconds before the first retry; doubles each time
export const PROBE_EVERY = 2 // an open breaker sends one probe call this often
export const WAVE_HEAL = 10 // budget restored after each cleared wave
const TRIP_AFTER = 4 // consecutive 5xx before an auto breaker opens

const BASE = {
  workers: 3, // worker slots owned
  queueCap: 12,
  work: 1, // seconds a healthy call takes
  refill: 4, // downstream quota: tokens per second...
  burst: 6, // ...and how many it lets you bank
  jitter: false,
  autodlq: false,
  autobreaker: false,
}

/**
 * The shift. Each wave teaches one failure mode, then the last one throws them all at you.
 * rate: arrivals/s · poison/flaky: chance per job/call · quota: share of your API quota
 * ttl: seconds a job may wait · outage: [from, to] seconds when the API is down
 */
export const WAVES = [
  { key: "monday", duration: 35, rate: 1.3, poison: 0, flaky: 0.03, quota: 1, ttl: 14, outage: null },
  { key: "flaky", duration: 40, rate: 1.6, poison: 0, flaky: 0.22, quota: 1, ttl: 14, outage: null },
  { key: "payloads", duration: 40, rate: 1.8, poison: 0.16, flaky: 0.06, quota: 1, ttl: 14, outage: null },
  { key: "ratelimit", duration: 40, rate: 1.9, poison: 0.06, flaky: 0.05, quota: 0.45, ttl: 14, outage: null },
  { key: "outage", duration: 45, rate: 2, poison: 0.06, flaky: 0.05, quota: 1, ttl: 16, outage: [12, 26] },
  { key: "launch", duration: 50, rate: 2.6, poison: 0.1, flaky: 0.1, quota: 0.8, ttl: 14, outage: [24, 36] },
]

/**
 * Between waves you pick one of three. `max` caps how often one can be taken; `after` is the
 * wave you must clear first: you only get to automate a failure once you've handled it by hand.
 */
export const UPGRADES = {
  worker: { max: 3, after: 0, apply: (r) => ((r.s.workers += 1), (r.concurrency += 1)) },
  queue: { max: 3, after: 0, apply: (r) => (r.s.queueCap += 6) },
  quota: { max: 3, after: 0, apply: (r) => ((r.s.refill += 1.5), (r.s.burst += 2)) },
  speed: { max: 3, after: 0, apply: (r) => (r.s.work *= 0.85) },
  autodlq: { max: 1, after: 2, apply: (r) => (r.s.autodlq = true) },
  jitter: { max: 1, after: 3, apply: (r) => (r.s.jitter = true) },
  breaker: { max: 1, after: 4, apply: (r) => (r.s.autobreaker = true) },
}

export function createRun(seed, { waves = WAVES } = {}) {
  const r = {
    rand: rng(seed),
    waves,
    wave: 0,
    w: waves[0],
    t: 0, // seconds into the current wave
    phase: "play", // play | upgrade | over
    budget: 100,
    stats: { completed: 0, dropped: 0, expired: 0, lost: 0, retries: 0, quarantined: 0, storms: 0, throttled: 0 },
    s: { ...BASE },
    taken: [],
    choices: [],
    concurrency: BASE.workers,
    breaker: false, // open = no calls
    nextProbe: 0,
    streak: 0, // consecutive 5xx, for the auto breaker
    queue: [],
    workers: [], // calls in flight: { job, code, start, doneAt }
    tokens: BASE.burst,
    nextId: 1,
    nextArrival: 0,
    events: [],
  }
  r.nextArrival = gap(r)
  return r
}

const gap = (r) => -Math.log(1 - r.rand()) / r.w.rate // Poisson arrivals

/** Past the scripted waves: the last one, a bit worse every time, with an outage somewhere. */
function overtime(r, k) {
  const last = r.waves[r.waves.length - 1]
  const at = 8 + r.rand() * 20
  return {
    ...last,
    key: "overtime",
    rate: last.rate * (1 + 0.15 * k),
    poison: Math.min(0.2, last.poison + 0.02 * k),
    flaky: Math.min(0.25, last.flaky + 0.02 * k),
    outage: [at, at + 8 + k],
  }
}

export function step(r, dt) {
  r.events = []
  if (r.phase !== "play") return r
  r.t += dt
  const w = r.w
  r.tokens = Math.min(r.s.burst * w.quota, r.tokens + r.s.refill * w.quota * dt)

  // arrivals
  while (r.t >= r.nextArrival && r.nextArrival < w.duration) {
    const job = { id: r.nextId++, born: r.nextArrival, attempts: 0, notBefore: 0, poison: r.rand() < w.poison, revealed: false }
    r.nextArrival += gap(r)
    r.events.push({ type: "arrive", id: job.id })
    enqueue(r, job)
  }

  // deadlines
  for (const job of r.queue.filter((j) => r.t - j.born > w.ttl)) {
    r.queue.splice(r.queue.indexOf(job), 1)
    r.stats.expired++
    hurt(r, COST.expired)
    r.events.push({ type: "expire", id: job.id })
  }

  const down = w.outage && r.t >= w.outage[0] && r.t < w.outage[1]
  if (r.breaker && r.t >= r.nextProbe) {
    r.nextProbe = r.t + PROBE_EVERY
    r.events.push({ type: "probe", ok: !down })
    if (!down && r.s.autobreaker) flipBreaker(r, false)
  }

  // finish calls
  for (const wk of r.workers.filter((x) => x.doneAt <= r.t)) {
    r.workers.splice(r.workers.indexOf(wk), 1)
    if (wk.code === 503) r.streak++
    else if (wk.code !== 429) r.streak = 0
    if (wk.code === 200) {
      r.stats.completed++
      r.events.push({ type: "done", id: wk.job.id })
    } else fail(r, wk.job, wk.code)
  }
  if (r.s.autobreaker && !r.breaker && r.streak >= TRIP_AFTER) flipBreaker(r, true)

  // start calls: the oldest job whose backoff has passed
  while (!r.breaker && r.workers.length < r.concurrency) {
    const i = r.queue.findIndex((j) => j.notBefore <= r.t)
    if (i < 0) break
    const [job] = r.queue.splice(i, 1)
    job.attempts++
    let code, k
    if (r.tokens < 1) [code, k] = [429, 0.15]
    else {
      r.tokens--
      ;[code, k] = down ? [503, 0.3] : job.poison ? [422, 0.3] : r.rand() < w.flaky ? [503, 0.6] : [200, 1]
    }
    r.workers.push({ job, code, start: r.t, doneAt: r.t + r.s.work * k })
    r.events.push({ type: "start", id: job.id })
  }

  // the wave is cleared once arrivals stop and everything has drained
  const drained = !r.queue.length && !r.workers.length
  if (r.phase === "play" && r.t >= w.duration && (drained || r.t > w.duration + 60)) endWave(r)
  return r
}

function enqueue(r, job) {
  if (r.queue.length < r.s.queueCap) return r.queue.push(job)
  r.stats.dropped++
  hurt(r, COST.drop)
  r.events.push({ type: "drop", id: job.id })
}

function fail(r, job, code) {
  r.events.push({ type: "fail", id: job.id, code })
  if (code === 429) r.stats.throttled++
  if (code === 422) {
    job.revealed = true
    if (r.s.autodlq) return deadLetterJob(r, job, "auto")
  }
  if (job.attempts >= MAX_ATTEMPTS) return deadLetterJob(r, job, "exhausted")
  r.stats.retries++
  const b = BACKOFF * 2 ** (job.attempts - 1)
  job.notBefore = r.t + (r.s.jitter ? b / 2 + r.rand() * (b / 2) : b)
  r.events.push({ type: "retry", id: job.id, at: job.notBefore })
  enqueue(r, job)
}

function deadLetterJob(r, job, reason) {
  if (!job.poison) {
    r.stats.lost++
    hurt(r, COST.lost)
  } else if (reason === "exhausted") {
    r.stats.storms++
    hurt(r, COST.storm)
  } else r.stats.quarantined++
  r.events.push({ type: "dlq", id: job.id, reason, poison: job.poison })
}

function hurt(r, n) {
  if (r.phase === "over") return
  r.budget = Math.max(0, r.budget - n)
  if (r.budget === 0) {
    r.phase = "over"
    r.events.push({ type: "over" })
  }
}

function flipBreaker(r, open) {
  setBreaker(r, open)
  r.streak = 0
  r.events.push({ type: "breaker", open })
}

function endWave(r) {
  r.phase = "upgrade"
  r.budget = Math.min(100, r.budget + WAVE_HEAL)
  const pool = Object.keys(UPGRADES).filter(
    (k) => r.wave >= UPGRADES[k].after && r.taken.filter((x) => x === k).length < UPGRADES[k].max,
  )
  r.choices = []
  while (r.choices.length < Math.min(3, pool.length)) {
    const k = pool[Math.floor(r.rand() * pool.length)]
    if (!r.choices.includes(k)) r.choices.push(k)
  }
  r.events.push({ type: "waveEnd", wave: r.wave })
}

/* ------------------------------------------------------------ player */

/** The player drags a queued job to the dead-letter queue. In-flight jobs can't be pulled. */
export function deadLetter(r, id) {
  const i = r.queue.findIndex((j) => j.id === id)
  if (i < 0 || r.phase !== "play") return false
  const [job] = r.queue.splice(i, 1)
  deadLetterJob(r, job, "manual")
  return true
}

/** Open the circuit breaker to stop calling a downstream that is down; probes keep checking it. */
export function setBreaker(r, open) {
  if (open && !r.breaker) r.nextProbe = r.t + PROBE_EVERY
  r.breaker = open
}

/** How many workers may call the downstream at once: the player's backpressure lever. */
export function setConcurrency(r, n) {
  r.concurrency = Math.max(1, Math.min(r.s.workers, Math.round(n)))
}

/** Take one of the offered upgrades and start the next wave. */
export function pickUpgrade(r, key) {
  if (r.phase !== "upgrade" || !r.choices.includes(key)) return false
  UPGRADES[key].apply(r)
  r.taken.push(key)
  r.wave++
  r.w = r.wave < r.waves.length ? r.waves[r.wave] : overtime(r, r.wave - r.waves.length + 1)
  Object.assign(r, { t: 0, phase: "play", choices: [], queue: [], workers: [], breaker: false, streak: 0 })
  r.tokens = r.s.burst * r.w.quota
  r.nextArrival = gap(r)
  return true
}
