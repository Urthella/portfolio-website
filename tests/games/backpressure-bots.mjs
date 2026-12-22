// Two simulated operators, used by the balance test and for tuning WAVES by hand.
import { createRun, deadLetter, pickUpgrade, setBreaker, setConcurrency, step } from "../../public/games/backpressure/logic.js"

const PREFER = ["worker", "speed", "quota", "jitter", "autodlq", "breaker", "queue"]

/** Plays a run to the end (or `maxWaves`) and reports how far it got. */
export function playBot(seed, skilled, maxWaves = 8) {
  const r = createRun(seed)
  const recent = [] // [t, code]
  let think = 0
  for (let i = 0; i < 20 * 60 * 12 && r.phase !== "over" && r.wave < maxWaves; i++) {
    step(r, 0.05)
    for (const e of r.events) if (e.type === "fail") recent.push([r.t, e.code])
    if (r.phase === "upgrade") {
      pickUpgrade(r, skilled ? PREFER.find((k) => r.choices.includes(k)) : r.choices[0])
      recent.length = 0
      think = 0 // the wave clock restarts
      continue
    }
    if (!skilled || r.t < think) continue
    think = r.t + 0.5 // a human-ish reaction time
    while (recent.length && recent[0][0] < r.t - 4) recent.shift()
    const since = (s, code) => recent.filter(([t, c]) => t > r.t - s && c === code).length
    for (const j of r.queue.filter((j) => j.revealed)) deadLetter(r, j.id)
    if (!r.breaker && since(1.5, 503) >= 3) setBreaker(r, true)
    if (r.breaker && r.events.some((e) => e.type === "probe" && e.ok)) setBreaker(r, false)
    if (since(2, 429) >= 2) setConcurrency(r, r.concurrency - 1)
    else if (!since(4, 429) && r.queue.length > 3) setConcurrency(r, r.concurrency + 1)
  }
  return { wave: r.wave, phase: r.phase, budget: r.budget, stats: r.stats }
}
