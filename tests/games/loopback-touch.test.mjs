// Touch input: the stick, the camera thumb, and what a resting or sliding thumb means.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

import { makeInput } from "../../games-src/loopback/input.js"
import { LINES } from "../../games-src/loopback/story/text.js"

const on = {}
const canvas = { addEventListener: (type, fn) => (on[type] = fn) }
globalThis.addEventListener = () => {}
globalThis.innerWidth = 848 // a real phone's landscape width
const finger = (id, x, y) => ({ changedTouches: [{ identifier: id, clientX: x, clientY: y }], preventDefault() {} })
const settings = { sensitivity: 1, invertY: false, lefty: false, onStick: (o, v) => (stick = o && { o: [...o], v: [...v] }) }
let stick = null
const pad = makeInput(canvas, settings)
const near = (a, b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6, `${a} is not ${b}`)
const move = () => {
  const f = pad.frame()
  return [f.mx, f.my]
}

test("a thumb anywhere on the left half is the stick, right up to the top of the screen", () => {
  for (const y of [12, 120, 200, 380]) {
    on.touchstart(finger(1, 210, y))
    on.touchmove(finger(1, 260, y))
    near(move(), [1, 0])
    on.touchend(finger(1, 260, y))
    near(move(), [0, 0])
    assert.equal(stick, null)
  }
})

test("a thumb that only rests does not walk her", () => {
  on.touchstart(finger(1, 210, 200))
  on.touchmove(finger(1, 214, 203))
  near(move(), [0, 0])
  on.touchend(finger(1, 214, 203))
})

test("the stick follows a thumb that slides past its rim, so turning back answers at once", () => {
  on.touchstart(finger(1, 150, 200))
  on.touchmove(finger(1, 290, 200)) // 140 px: 90 past the rim
  near(move(), [1, 0])
  near(stick.o, [240, 200])
  on.touchmove(finger(1, 190, 200)) // 100 px back
  near(move(), [-1, 0])
  on.touchend(finger(1, 190, 200))
})

test("walking and looking at once: the second thumb turns the camera and nothing else", () => {
  on.touchstart(finger(1, 150, 200))
  on.touchmove(finger(1, 150, 150))
  on.touchstart(finger(2, 600, 200))
  on.touchmove(finger(2, 640, 200))
  const f = pad.frame()
  near([f.mx, f.my], [0, 1])
  assert.ok(f.lookX > 0 && f.lookY === 0)
  on.touchend(finger(1, 150, 150))
  on.touchend(finger(2, 640, 200))
})

test("left-handed: the stick is on the right half", () => {
  settings.lefty = true
  on.touchstart(finger(1, 640, 60))
  on.touchmove(finger(1, 590, 60))
  near(move(), [-1, 0])
  on.touchend(finger(1, 590, 60))
  settings.lefty = false
})

test("a hidden menu never lies over the game: layers let touches through by default", () => {
  const css = readFileSync(new URL("../../games-src/loopback/ui/style.css", import.meta.url), "utf8")
  assert.doesNotMatch(css, /\.layer\s*>\s*\*\s*\{[^}]*pointer-events:\s*auto/) // this once left the title's buttons over half the screen
  for (const id of ["#title.out", "#card", "#touch.off", "#skip.off"]) assert.match(css, new RegExp(`${id.replace(".", "\\.")} \\{[^}]*visibility: hidden`), `${id} still takes touches`)
})

test("HALE names controls, never keys: a phone has no R to press", () => {
  for (const [key, lines] of Object.entries(LINES))
    for (const [, en, tr] of lines) {
      for (const [, c] of `${en} ${tr}`.matchAll(/\{(\w+)\}/g)) assert.ok(["act", "take", "restart", "jump"].includes(c), `${key}: ${c}`)
      assert.doesNotMatch(en, /\b([Pp]ress|[Hh]old) [A-Z]\b/, key)
      assert.doesNotMatch(tr, /(^|\s)[A-Z]('\S+)? (tekrar |basılı )?(bas|tut|ile)/, key)
    }
})
