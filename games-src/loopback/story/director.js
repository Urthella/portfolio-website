// Plays lines one after another, never over each other; a new key waits its turn.
import { sfx } from "../audio/audio.js"
import { BARKS, LINES } from "./text.js"

// lines that follow another key on their own
export const CHAIN = { c1a_door: "c1a_ghost", c1c_enter: "c1c_ghost", c3a_figures: null }

export function makeDirector(ui, state) {
  const queue = []
  let busy = false
  let timer = null
  const heard = new Set()
  const listeners = new Set()

  const msFor = (text) => Math.max(1900, Math.min(7000, 900 + text.length * 52))

  function next() {
    if (!queue.length) {
      busy = false
      return
    }
    busy = true
    const [who, en, tr, key] = queue.shift()
    const text = state.lang === "tr" ? tr : en
    const ms = msFor(text)
    sfx.speak(who)
    ui.subtitle(who, text, ms - 250)
    for (const f of listeners) f(key, who, (ms - 250) / 1000)
    timer = setTimeout(next, ms)
  }

  function play(key, { once = true, delay = 0 } = {}) {
    if (once && heard.has(key)) return
    const lines = LINES[key]
    if (!lines) return
    heard.add(key)
    const push = () => {
      for (const l of lines) queue.push([...l, key])
      const chained = CHAIN[key]
      if (chained && !heard.has(chained)) {
        heard.add(chained)
        for (const l of LINES[chained]) queue.push([...l, chained])
      }
      if (!busy) next()
    }
    if (delay) setTimeout(push, delay)
    else push()
  }

  /** A short reaction; dropped if the story is talking. */
  function bark(kind) {
    const b = BARKS[kind]
    if (!b || busy) return
    const [who, en, tr] = b[Math.floor(Math.random() * b.length)]
    queue.push([who, en, tr, kind])
    next()
  }

  /** Let the line being spoken finish and forget the ones behind it. */
  const drop = () => (queue.length = 0)

  function reset() {
    clearTimeout(timer)
    queue.length = 0
    busy = false
    ui.clearSub()
  }

  return {
    play,
    bark,
    drop,
    reset,
    heard,
    onLine: (f) => listeners.add(f),
    busy: () => busy,
  }
}
