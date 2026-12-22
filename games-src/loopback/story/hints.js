// When HALE should offer a hint: after a streak of failures in a room, or after a long time stuck in it.
const FAILS = 3
const STUCK = 150 // seconds

/** One per room. fail() on a death, lost take, paradox or wipe; tick() every frame says when to speak. */
export function hintClock() {
  let fails = 0
  let t = 0
  return {
    fail: () => fails++,
    /** busy: the story is talking, so hold the hint until it stops. */
    tick(dt, busy) {
      t += dt
      if ((fails < FAILS && t < STUCK) || busy) return false
      fails = 0
      t = 0
      return true
    },
  }
}
