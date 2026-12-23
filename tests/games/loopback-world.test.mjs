import assert from "node:assert/strict"
import { test } from "node:test"

import { createWorld, onPlate, stepWorld } from "../../games-src/loopback/sim/world.js"
import { kinds, play } from "./loopback-bot.mjs"

const floor = [-20, -1, -20, 20, 0, 20]
const base = (over) => ({ spawn: [0, 0, 0], port: [0, 0, 0], maxEchoes: 2, takeMax: 12, solids: [floor], ...over })
const near = (a, b, eps = 0.05) => Math.abs(a - b) < eps

test("an echo replays a take from the port and holds a plate, so its door opens", () => {
  const w = createWorld(
    base({
      plates: [{ id: "a", at: [3, 0, 0] }],
      doors: [{ id: "d", box: [-1, 0, -5.2, 1, 2.6, -4.8], open: ["a"] }],
    }),
  )
  const ev = play(w, [["take"], ["go", 3, 0], ["take"]])
  assert.deepEqual(kinds(ev).filter((k) => k !== "plate"), ["takeStart", "takeEnd"])
  assert.deepEqual(w.player.p, [0, 0, 0], "the loop restart puts you back on the port")
  assert.equal(w.echoes.length, 1)
  assert.equal(w.doors[0].o, 0)

  play(w, [["wait", 2]])
  assert.equal(w.plates[0].down, true)
  assert.equal(w.doors[0].o, 1)
  assert.deepEqual(w.player.p, [0, 0, 0], "the live player stayed put")

  play(w, [["restart"]])
  assert.equal(w.doors[0].o, 0, "a restart closes the door again")
  assert.equal(w.loopT, 0)
})

test("a door with a hold stays open for a while after its plate is released", () => {
  const w = createWorld(
    base({
      port: null,
      plates: [{ id: "a", at: [0, 0, 0] }],
      doors: [{ id: "d", box: [-1, 0, -5.2, 1, 2.6, -4.8], open: ["a"], hold: 2 }],
    }),
  )
  play(w, [["wait", 1], ["go", 2, 0], ["wait", 1.2]])
  assert.equal(w.doors[0].o, 1)
  play(w, [["wait", 1.2]])
  assert.equal(w.doors[0].o, 0)
})

test("a closing door desyncs an echo standing in it, a paradox; it is back next loop", () => {
  const w = createWorld(
    base({
      plates: [{ id: "b", at: [3, 0, 0] }],
      doors: [{ id: "d", box: [-1, 0, -3.2, 1, 2.6, -2.8], open: ["!b"] }],
    }),
  )
  play(w, [["take"], ["go", 0, -3], ["take"]])
  const ev = play(w, [["go", 3, 0], ["wait", 1]])
  assert.ok(kinds(ev).includes("paradox"))
  assert.equal(w.echoes[0].alive, false)
  play(w, [["restart"]])
  assert.equal(w.echoes[0].alive, true)
})

test("a laser kills you and sends you back to the port; a projection walks through it and its echo shields the rest", () => {
  const level = base({ lasers: [{ id: "l", from: [-4, 1, -3], to: [4, 1, -3] }] })
  const w = createWorld(level)
  const ev = play(w, [["go", 0, -5]])
  assert.ok(kinds(ev).includes("death"))
  assert.equal(ev.find((e) => e.type === "death").cause, "laser")
  assert.ok(near(w.player.p[2], 0, 0.2), "back at the port")

  play(w, [["take"], ["go", -3.5, -3], ["take"]])
  const ev2 = play(w, [["wait", 2], ["go", 0, -5]])
  assert.ok(!kinds(ev2).includes("death"))
  assert.ok(near(w.lasers[0].end[0], -3.8, 0.15), `beam ends at the echo, x ${w.lasers[0].end[0]}`)
})

test("a lit laser can be switched off by a plate", () => {
  const w = createWorld(
    base({
      port: null,
      plates: [{ id: "p", at: [0, 0, 0] }],
      lasers: [{ id: "l", from: [-4, 1, -3], to: [4, 1, -3], on: ["!p"] }],
    }),
  )
  play(w, [["wait", 0.1]])
  assert.equal(w.lasers[0].on, false)
  play(w, [["go", 2, 0], ["wait", 0.1]])
  assert.equal(w.lasers[0].on, true)
})

test("a drone that sees you catches you; it scans an echo first and ignores you meanwhile", () => {
  const level = base({
    drones: [{ id: "s", path: [[0, -8]], y: 2.4, yaw: 0, fov: 60, range: 6, scan: 2.5 }],
  })
  const w = createWorld(level)
  const ev = play(w, [["go", 0, -3], ["wait", 1]])
  assert.equal(ev.find((e) => e.type === "death")?.cause, "drone")

  play(w, [["take"], ["go", 1, -3], ["take"]])
  const ev2 = play(w, [["wait", 1], ["go", -1, -3], ["wait", 0.5]])
  assert.ok(!kinds(ev2).includes("death"), "busy scanning the echo")
  assert.ok(kinds(ev2).includes("droneScan"))
  const ev3 = play(w, [["go", 6, 0], ["wait", 1.5]])
  assert.ok(kinds(ev3).includes("derez"))
  assert.equal(w.echoes[0].alive, false)
})

test("a drone patrols its path and does not see through walls", () => {
  const w = createWorld(
    base({
      solids: [floor, [-3, 0, -5, 3, 3, -4.5]],
      drones: [{ id: "s", path: [[-4, -9], [4, -9]], y: 2.4, speed: 2, fov: 70, range: 12 }],
    }),
  )
  const ev = play(w, [["wait", 6]])
  assert.ok(!kinds(ev).includes("death"))
  assert.ok(w.drones[0].pos[0] !== -4, "it moved")
})

test("a lift raises its rider while its plate is held", () => {
  const w = createWorld(
    base({
      plates: [{ id: "a", at: [-3, 0, 0] }],
      lifts: [{ id: "l", box: [2, -0.3, -1, 4, 0.1, 1], to: [0, 3, 0], on: ["a"], speed: 2 }],
    }),
  )
  play(w, [["take"], ["wait", 1.2], ["go", -3, 0], ["take"]])
  play(w, [["go", 3, 0], ["wait", 3]])
  assert.ok(near(w.lifts[0].u, 1, 1e-6))
  assert.ok(near(w.player.p[1], 3.1, 1e-6), `rider at y ${w.player.p[1]}`)
  assert.ok(near(w.player.p[0], 3, 0.2))
})

test("story triggers fire once across loops, and reaching the exit ends the level", () => {
  const w = createWorld(
    base({
      triggers: [{ box: [-1, 0, -3, 1, 3, -2], say: "hello" }],
      exit: [-1, 0, -8, 1, 3, -7],
    }),
  )
  const ev = play(w, [["go", 0, -2.5], ["restart"], ["go", 0, -2.5], ["go", 0, -7.5]])
  assert.equal(kinds(ev).filter((k) => k === "say").length, 1)
  assert.ok(kinds(ev).includes("exit"))
  assert.equal(w.done, "exit")
})

test("jumping clears a waist-high box that walking cannot", () => {
  const level = base({ port: null, solids: [floor, [-3, 0, -3, 3, 0.6, -2.4]] })
  const walker = createWorld(level)
  play(walker, [["go", 0, -5]], { maxSeconds: 3 })
  assert.ok(walker.player.p[2] > -2.4)
  const jumper = createWorld(level)
  play(jumper, [["go", 0, -1.2], ["jump", 0, -5], ["go", 0, -5]])
  assert.ok(near(jumper.player.p[2], -5, 0.2), `ended at z ${jumper.player.p[2]}`)
})

test("letting go of jump early cuts the jump short; holding it reaches full height", () => {
  const peak = (holdTicks) => {
    const w = createWorld(base({ port: null }))
    let top = 0
    for (let i = 0; i < 90; i++) {
      stepWorld(w, { x: 0, z: 0, jump: i === 0, jumpHeld: i < holdTicks })
      top = Math.max(top, w.player.p[1])
    }
    return top
  }
  assert.ok(peak(90) > 1.05, `held: ${peak(90).toFixed(2)} m`)
  assert.ok(peak(4) < 0.75, `tapped: ${peak(4).toFixed(2)} m`)
})

const cellRoom = (over) =>
  base({
    cells: [{ id: "c", at: [3, 0, 0] }],
    sockets: [{ id: "s", at: [-3, 0, 0] }],
    doors: [{ id: "d", box: [-1, 0, -5.2, 1, 2.6, -4.8], open: ["s"] }],
    ...over,
  })

test("Defne carries a cell to its socket and the door opens; taking it out closes the door", () => {
  const w = createWorld(cellRoom({ port: null }))
  const ev = play(w, [["go", 3, 0], ["act"], ["go", -3, 0], ["act"], ["wait", 1]])
  assert.deepEqual(kinds(ev).filter((k) => k === "pickup" || k === "socket"), ["pickup", "socket"])
  assert.equal(w.doors[0].o, 1)
  play(w, [["act"], ["go", 0, 2], ["wait", 1]])
  assert.equal(w.doors[0].o, 0)
  assert.ok(Math.abs(w.cells[0].pos[2] - 2) < 0.2, "she carried it away")
})

test("an echo replays carrying a cell to its socket, so the door opens every loop; each loop starts with the cell back", () => {
  const w = createWorld(cellRoom())
  play(w, [["take"], ["go", 3, 0], ["act"], ["go", -3, 0], ["act"], ["take"]])
  assert.deepEqual(w.cells[0].pos, [3, 0, 0], "the loop restart put the cell back")
  assert.equal(w.doors[0].o, 0)
  const ev = play(w, [["wait", 4]])
  assert.ok(kinds(ev).includes("socket"), "the echo seated it")
  assert.equal(w.doors[0].o, 1)
  play(w, [["restart"]])
  assert.deepEqual(w.cells[0].pos, [3, 0, 0])
  assert.equal(w.cells[0].by, null)
})

test("an echo broken by a paradox drops the cell it carries where it stood", () => {
  const w = createWorld(
    base({
      cells: [{ id: "c", at: [1, 0, 0] }],
      plates: [{ id: "b", at: [3, 0, 0] }],
      doors: [{ id: "d", box: [-1, 0, -3.2, 1, 2.6, -2.8], open: ["!b"] }],
    }),
  )
  play(w, [["take"], ["go", 1, 0], ["act"], ["go", 0, -3], ["take"]])
  const ev = play(w, [["go", 3, 0], ["wait", 1]])
  assert.ok(kinds(ev).includes("paradox"))
  assert.equal(w.cells[0].by, null)
  const [x, , z] = w.cells[0].pos
  assert.ok(Math.abs(x) < 0.5 && z > -3.6 && z < -2.4, `dropped in the doorway, not at ${w.cells[0].pos}`)
  assert.equal(w.cells[0].pos[1], 0, "on the floor")
})

test("a cell let go of in mid-air falls to the floor below", () => {
  const w = createWorld(cellRoom({ port: null }))
  play(w, [["go", 3, 0], ["act"], ["go", 0, 0]])
  stepWorld(w, { x: 0, z: 0, jump: true })
  for (let i = 0; i < 20; i++) stepWorld(w, { x: 0, z: 0 })
  assert.ok(w.player.p[1] > 0.5, "she is in the air")
  stepWorld(w, { x: 0, z: 0, act: true })
  stepWorld(w, { x: 0, z: 0 })
  assert.equal(w.cells[0].by, null)
  assert.equal(w.cells[0].pos[1], 0)
})

test("the prompt says what E would do with a cell: take it, seat it, or put it down", () => {
  const w = createWorld(cellRoom({ port: null }))
  play(w, [["go", 3, 0]])
  assert.equal(w.prompt?.kind, "take")
  play(w, [["act"], ["go", 0, 0]])
  assert.equal(w.prompt?.kind, "drop")
  play(w, [["go", -3, 0]])
  assert.equal(w.prompt?.kind, "seat")
})

test("feet are on a plate inside its square and level with it, not over its edge or mid-jump above it", () => {
  const p = { at: [2, 0, -3], size: 1.2 }
  assert.ok(onPlate([2.55, 0.1, -3.55], p))
  assert.ok(!onPlate([2.65, 0, -3], p))
  assert.ok(!onPlate([2, 0.4, -3], p))
})

test("a heavy plate needs two bodies: an echo alone is not enough, an echo and you are", () => {
  const w = createWorld(base({ plates: [{ id: "h", at: [3, 0, 0], need: 2 }], doors: [{ id: "d", box: [-1, 0, -5.2, 1, 2.6, -4.8], open: ["h"] }] }))
  play(w, [["take"], ["go", 3, 0], ["take"], ["wait", 1]])
  assert.equal(w.plates[0].n, 1, "the echo weighs one")
  assert.equal(w.plates[0].down, false)
  play(w, [["go", 3.2, 0], ["wait", 0.5]])
  assert.equal(w.plates[0].n, 2)
  assert.equal(w.plates[0].down, true)
  assert.equal(w.doors[0].o, 1)
})

test("a cell left on a plate weighs on it; a carried one does not", () => {
  const w = createWorld(base({ port: null, plates: [{ id: "p", at: [3, 0, 0] }], cells: [{ id: "c", at: [1, 0, 0] }] }))
  play(w, [["go", 1, 0], ["act"], ["go", 3, 0], ["wait", 0.2]])
  assert.equal(w.plates[0].n, 1, "only you: the cell rides at your chest")
  play(w, [["act"], ["go", 6, 0], ["wait", 0.2]])
  assert.equal(w.cells[0].by, null)
  assert.equal(w.plates[0].down, true, "the cell holds the plate after you walk off")
})

test("a light is gathered once by whoever you steer, a projection too, and stays gathered across loops", () => {
  const w = createWorld(base({ lights: [{ id: 1, at: [3, 0, 0] }, { id: 2, at: [-3, 1.5, 0] }] }))
  const ev = play(w, [["take"], ["go", 3, 0], ["take"], ["wait", 2]])
  assert.deepEqual(ev.filter((e) => e.type === "light").map((e) => e.id), [1], "the projection takes it; the echo replaying that walk does not take it again")
  assert.equal(w.lights[0].got, true)
  play(w, [["restart"], ["go", -3, 0]])
  assert.equal(w.lights[1].got, false, "a light on a ledge above is out of reach from the floor below")
})
