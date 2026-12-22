import assert from "node:assert/strict"
import { test } from "node:test"

import {
  BACKOFF,
  COST,
  MAX_ATTEMPTS,
  PROBE_EVERY,
  UPGRADES,
  WAVE_HEAL,
  WAVES,
  createRun,
  deadLetter,
  pickUpgrade,
  setBreaker,
  setConcurrency,
  step,
} from "../../public/games/backpressure/logic.js"
import { playBot } from "./backpressure-bots.mjs"

// A calm wave to build test scenarios from: nothing fails unless a test says so.
const calm = (over = {}) => ({ key: "test", duration: 30, rate: 1, poison: 0, flaky: 0, quota: 1, ttl: 20, outage: null, ...over })

/** The budget after a cleared wave tops it back up. */
const healed = (r, budget) => (r.phase === "upgrade" ? Math.min(100, budget + WAVE_HEAL) : budget)

/** Advance a run by `seconds` in fixed 50 ms ticks, collecting every event. */
function run(r, seconds) {
  const events = []
  for (let i = 0; i < Math.round(seconds / 0.05); i++) {
    step(r, 0.05)
    events.push(...r.events.map((e) => ({ ...e, t: r.t })))
  }
  return events
}

test("a healthy system turns every arrival into a completed job at no cost", () => {
  const r = createRun(1, { waves: [calm({ duration: 8, rate: 2 })] })
  const events = run(r, 12)
  const arrived = events.filter((e) => e.type === "arrive").length
  assert.ok(arrived >= 8, `arrived ${arrived}`)
  assert.equal(r.stats.completed, arrived)
  assert.equal(r.budget, 100)
})

test("a full queue sheds new arrivals, and every drop costs error budget", () => {
  const r = createRun(2, { waves: [calm({ rate: 20 })] })
  const events = run(r, 2)
  const drops = events.filter((e) => e.type === "drop").length
  assert.ok(drops > 10, `drops ${drops}`)
  assert.ok(r.queue.length <= 12)
  assert.equal(r.budget, 100 - drops * COST.drop)
})

test("a 5xx is retried with exponential backoff, and a job out of attempts is lost", () => {
  const r = createRun(3, { waves: [calm({ flaky: 1, duration: 3 })] })
  const events = run(r, 30)
  const mine = events.filter((e) => e.id === 1)
  const starts = mine.filter((e) => e.type === "start").map((e) => e.t)
  const fails = mine.filter((e) => e.type === "fail").map((e) => e.t)
  assert.equal(starts.length, MAX_ATTEMPTS)
  for (let k = 0; k < MAX_ATTEMPTS - 1; k++) {
    const waited = starts[k + 1] - fails[k]
    assert.ok(Math.abs(waited - BACKOFF * 2 ** k) < 0.06, `retry ${k + 1} waited ${waited}`)
  }
  assert.ok(mine.some((e) => e.type === "dlq" && e.reason === "exhausted"))
  const lost = events.filter((e) => e.type === "dlq").length
  assert.equal(r.stats.lost, lost)
  assert.equal(r.budget, healed(r, 100 - lost * COST.lost))
})

test("a 4xx reveals a poison job; dead-lettering it is free, dead-lettering a good job is data loss", () => {
  const r = createRun(4, { waves: [calm({ poison: 1, rate: 3 })] })
  let first
  for (let i = 0; i < 400 && !first; i++) {
    step(r, 0.05)
    first = r.events.find((e) => e.type === "fail")
  }
  assert.ok(first, "no job failed in 20 s")
  assert.equal(first.code, 422)
  const job = r.queue.find((j) => j.id === first.id)
  assert.equal(job.revealed, true)
  assert.equal(deadLetter(r, job.id), true)
  assert.equal(r.budget, 100)
  assert.equal(r.stats.quarantined, 1)
  assert.equal(r.queue.includes(job), false)

  const g = createRun(5, { waves: [calm({ rate: 20 })] })
  run(g, 1)
  const before = g.budget
  assert.equal(deadLetter(g, g.queue[0].id), true)
  assert.equal(g.budget, before - COST.lost)
  assert.equal(g.stats.lost, 1)
})

test("a poison job left to retry burns every attempt and costs a retry storm", () => {
  const r = createRun(6, { waves: [calm({ poison: 1, duration: 1.5 })] })
  const events = run(r, 30)
  const exhausted = events.filter((e) => e.type === "dlq" && e.reason === "exhausted").length
  assert.ok(exhausted >= 1)
  assert.equal(r.budget, healed(r, 100 - exhausted * COST.storm))
  assert.equal(r.stats.lost, 0)
})

test("calls past the downstream's quota get a fast 429, and lower concurrency stops them", () => {
  const tight = calm({ rate: 4, quota: 0.25 }) // 1 call/s, burst 1.5
  const r = createRun(7, { waves: [tight] })
  const events = run(r, 10)
  const throttled = events.filter((e) => e.type === "fail" && e.code === 429).length
  assert.ok(throttled > 5, `throttled ${throttled}`)
  assert.ok(r.stats.completed <= 12, `completed ${r.stats.completed}`)

  const calmer = createRun(7, { waves: [tight] })
  setConcurrency(calmer, 1)
  assert.equal(calmer.concurrency, 1)
  const quiet = run(calmer, 10)
  assert.equal(quiet.filter((e) => e.code === 429).length, 0)
  setConcurrency(calmer, 99)
  assert.equal(calmer.concurrency, calmer.s.workers)
})

test("a job that waits past its deadline expires and costs more than a drop", () => {
  const r = createRun(8, { waves: [calm({ rate: 3, ttl: 3 })] })
  setConcurrency(r, 1)
  const events = run(r, 12)
  const expired = events.filter((e) => e.type === "expire").length
  const drops = events.filter((e) => e.type === "drop").length
  assert.ok(expired > 0, "nothing expired")
  assert.ok(COST.expired > COST.drop)
  assert.equal(r.budget, 100 - expired * COST.expired - drops * COST.drop)
  assert.ok(r.queue.every((j) => r.t - j.born <= 3 + 1e-9))
})

test("during an outage a closed breaker burns attempts into lost jobs", () => {
  const r = createRun(9, { waves: [calm({ rate: 2, outage: [0, 30] })] })
  const events = run(r, 25)
  assert.ok(events.some((e) => e.type === "fail" && e.code === 503))
  assert.ok(r.stats.lost > 0)
})

test("an open breaker stops all calls, and its probes say when the downstream is back", () => {
  const r = createRun(10, { waves: [calm({ rate: 1, ttl: 60, outage: [0, 6] })] })
  setBreaker(r, true)
  const events = run(r, 9)
  const during = events.filter((e) => e.t < 6)
  assert.equal(during.filter((e) => e.type === "start").length, 0)
  const probes = events.filter((e) => e.type === "probe")
  assert.ok(probes.length >= Math.floor(9 / PROBE_EVERY) - 1, `probes ${probes.length}`)
  assert.ok(probes.filter((p) => p.t < 6).every((p) => !p.ok))
  assert.ok(probes.some((p) => p.t > 6 && p.ok))
  assert.equal(r.stats.lost, 0)

  setBreaker(r, false)
  run(r, 5)
  assert.ok(r.stats.completed > 0)
})

test("a wave ends once arrivals stop and the system drains, then offers three upgrades", () => {
  const r = createRun(11, { waves: [calm({ duration: 5, rate: 2, flaky: 0.3 }), calm()] })
  const events = run(r, 15)
  assert.equal(r.phase, "upgrade")
  assert.ok(events.some((e) => e.type === "waveEnd" && e.wave === 0))
  assert.equal(new Set(r.choices).size, 3)
  assert.ok(r.choices.every((k) => UPGRADES[k]))
  const hurtBudget = r.budget
  assert.equal(pickUpgrade(r, "nope"), false)
  const workers = r.s.workers
  assert.equal(pickUpgrade(r, r.choices.includes("worker") ? "worker" : r.choices[0]), true)
  assert.equal(r.phase, "play")
  assert.equal(r.wave, 1)
  assert.equal(r.t, 0)
  assert.ok(r.budget <= 100 && r.budget >= Math.min(100, hurtBudget))
  if (r.taken.includes("worker")) assert.equal(r.s.workers, workers + 1)
  assert.equal(WAVE_HEAL > 0, true)
})

test("the run is over when the error budget hits zero", () => {
  const r = createRun(12, { waves: [calm({ rate: 6, outage: [0, 99], duration: 90 })] })
  const events = run(r, 90)
  assert.equal(r.budget, 0)
  assert.equal(r.phase, "over")
  assert.equal(events.filter((e) => e.type === "over").length, 1)
})

test("jitter spreads out retries that failed together", () => {
  const delays = (jitter) => {
    const r = createRun(13, { waves: [calm({ rate: 8, flaky: 1, duration: 2 })] })
    if (jitter) UPGRADES.jitter.apply(r)
    return run(r, 1.6) // first retries only: a second attempt can't fail this early
      .filter((e) => e.type === "retry")
      .map((e) => +(e.at - e.t).toFixed(3))
  }
  const plain = delays(false)
  assert.ok(plain.every((d) => d === BACKOFF))
  const spread = delays(true)
  assert.ok(spread.every((d) => d >= BACKOFF / 2 - 1e-9 && d <= BACKOFF + 1e-9))
  assert.ok(new Set(spread).size > 3)
})

test("auto-DLQ quarantines a poison job on its first 4xx", () => {
  const r = createRun(14, { waves: [calm({ poison: 1, rate: 2, duration: 6 })] })
  UPGRADES.autodlq.apply(r)
  const events = run(r, 10)
  assert.ok(events.some((e) => e.type === "dlq" && e.reason === "auto"))
  assert.equal(r.stats.storms, 0)
  assert.equal(r.budget, 100)
})

test("an auto breaker trips on a run of 5xx and closes itself on a good probe", () => {
  const r = createRun(15, { waves: [calm({ rate: 2, ttl: 60, outage: [1, 8] })] })
  UPGRADES.breaker.apply(r)
  const events = run(r, 16)
  const flips = events.filter((e) => e.type === "breaker").map((e) => e.open)
  assert.deepEqual(flips.slice(0, 2), [true, false])
  assert.equal(r.breaker, false)
  assert.equal(r.stats.lost, 0)
})

test("the same seed plays the same run", () => {
  const play = () => {
    const r = createRun(99)
    run(r, 60)
    return JSON.stringify([r.stats, r.budget, r.phase])
  }
  assert.equal(play(), play())
  assert.ok(WAVES.length >= 6)
})

test("balance: playing the levers well clears the shift; ignoring them doesn't", () => {
  const reached = (skilled) => Array.from({ length: 30 }, (_, i) => playBot(i + 1, skilled, 7).wave)
  const good = reached(true)
  const idle = reached(false)
  assert.ok(good.filter((w) => w >= WAVES.length).length >= 18, `skilled cleared: ${good}`)
  assert.ok(idle.filter((w) => w >= WAVES.length).length <= 3, `passive cleared: ${idle}`)
})
