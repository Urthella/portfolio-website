// When HALE should offer a hint: after a streak of failures in a room, or after a long time stuck in it.
// pace (a setting): off never offers, early offers after fewer failures and half the time
const PACE = { off: [Infinity, Infinity], normal: [3, 150], early: [2, 75] } // [failures, seconds]

/** One per room. fail() on a death, lost take, paradox or wipe; tick() every frame says when to speak. */
export function hintClock(pace = "normal") {
  const [FAILS, STUCK] = PACE[pace] ?? PACE.normal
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
