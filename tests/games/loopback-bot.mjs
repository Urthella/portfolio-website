// Drives a LOOPBACK world with a short script, the way a player would: steer, wait, record.
import { TICK, stepWorld } from "../../games-src/loopback/sim/world.js"

const idle = () => ({ x: 0, z: 0, jump: false, act: false, take: false, restart: false, clear: false })

/**
 * Commands: ["go", x, z] steer there; ["jump", x, z] jump while steering; ["wait", s];
 * ["take"] start or end a take; ["restart"]; ["act"]. A death ends the current walk.
 * Returns every event with its tick.
 */
export function play(w, script, { maxSeconds = 20 } = {}) {
  const events = []
  let ticks = 0
  let died = false
  const tick = (input) => {
    for (const e of stepWorld(w, input)) {
      events.push({ ...e, tick: ticks })
      if (e.type === "death") died = true
    }
    ticks++
  }
  for (const [cmd, ...a] of script) {
    if (cmd === "wait") {
      for (let i = 0; i < Math.round(a[0] / TICK); i++) tick(idle())
    } else if (cmd === "go" || cmd === "jump") {
      let first = true
      died = false
      for (let i = 0; i < maxSeconds / TICK; i++) {
        const me = w.mode === "recording" ? w.proj : w.player
        const dx = a[0] - me.p[0]
        const dz = a[1] - me.p[2]
        const d = Math.hypot(dx, dz)
        if (d < 0.12 && cmd === "go") break
        if (cmd === "jump" && !first && me.grounded) break
        const k = Math.min(1, d / 0.6) / (d || 1)
        tick({ ...idle(), x: dx * k, z: dz * k, jump: cmd === "jump" && first })
        first = false
        if (died) break // a player who dies stops walking
      }
    } else {
      tick({ ...idle(), [cmd]: true })
    }
    if (w.done) break
  }
  return events
}

export const kinds = (events) => events.map((e) => e.type)
