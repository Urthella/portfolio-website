// The walk through the air lock, between every pair of rooms: she is never in a wall, and the camera never cuts or leaves.
import assert from "node:assert/strict"
import { test } from "node:test"

import { crossing, farewell, lockBoxes, openSouth } from "../../games-src/loopback/crossing.js"
import { makeCamera } from "../../games-src/loopback/render/camera.js"
import { overlaps } from "../../games-src/loopback/sim/collide.js"
import { LEVELS } from "../../games-src/loopback/sim/levels.js"
import { createWorld, stepWorld } from "../../games-src/loopback/sim/world.js"

const DT = 1 / 60
const inside = (p, b) => [0, 1, 2].every((i) => p[i] > b.min[i] && p[i] < b.max[i])
const exitLock = (L) => [(L.exit[0] + L.exit[3]) / 2, L.exit[1], L.exit[2] - 0.2]

/** Walk from a's way out into b, looking `yaw` as she goes in. Returns what happened, frame by frame. */
function cross(a, b, yaw, { hold = 60, input = { x: 0, z: -1 } } = {}) {
  const cam = makeCamera(16 / 9)
  Object.assign(cam.st, { yaw, pitch: 0.26 })
  let world = createWorld(a)
  let statics = world.statics
  let away = false // in the next room's space
  const c = {
    view: cam.st,
    dist: cam.st.dist,
    walker: { p: [a.exit[0] + 0.5, a.exit[1], a.exit[5] - 0.1], yaw: Math.PI, speed: 4 },
    focus: null,
    lock: { at: exitLock(a), north: 0, south: 1 },
    post: () => {},
    cameraZ: () => cam.cam.position.z,
    door: (d) => events.push(d),
    build() {
      if (away) return true
      away = true
      const to = [0, 0, b.bounds.z1 + 0.5]
      const d = to.map((v, i) => v - c.lock.at[i])
      c.lock.at = to
      c.walker.p = c.walker.p.map((v, i) => v + d[i])
      cam.st.target.x += d[0]
      cam.st.target.y += d[1]
      cam.st.target.z += d[2]
      last = last.map((v, i) => v + d[i])
      world = createWorld(b)
      statics = openSouth(world.statics, b.bounds.z1)
      return false
    },
    hold: () => hold-- > 0,
    go: () => events.push("go"),
    free() {
      events.push("free")
      free = true
      world.player.p = [...c.walker.p]
      world.player.v = [0, 0, -c.walker.speed]
    },
  }
  const events = []
  const jumps = []
  let free = false
  const boxes = () => [...statics, ...world.doors.map((d) => d.box), ...lockBoxes(c.lock)]
  for (let i = 0; i < 120; i++) cam.update(c.walker.p, DT, boxes()) // as she stood in the doorway
  let last = cam.cam.position.toArray()
  const run = crossing(c)
  run.next()
  let n = 0
  for (; n < 3600; n++) {
    const done = run.next(DT).done
    if (free) stepWorld(world, input)
    const p = free ? world.player.p : c.walker.p
    if (!free) for (const s of statics) assert.ok(!overlaps([p[0], p[1] + 0.01, p[2]], s, 0.2), `${a.id} -> ${b.id}: she walks into ${JSON.stringify(s)} at ${p}`)
    if (free) c.focus = p
    cam.update(c.focus ?? p, DT, boxes())
    const at = cam.cam.position.toArray()
    for (const s of boxes()) assert.ok(!inside(at, s), `${a.id} -> ${b.id}: camera in a wall at ${at} (frame ${n})`)
    jumps.push(Math.hypot(...at.map((v, i) => v - last[i])))
    last = at
    if (done) break
  }
  return { events, jumps, n, world, cam }
}

const pairs = LEVELS.slice(0, -1).map((a, i) => [a, LEVELS[i + 1]])

test("the lock takes her from every room to the next, doors in order, and gives the controls back inside it", () => {
  for (const [a, b] of pairs) {
    const { events, n, world, cam } = cross(a, b, 0)
    assert.deepEqual(events, ["south", "north", "go", "free", "north"], `${a.id} -> ${b.id}`)
    assert.ok(n < 60 * 11, `${a.id} -> ${b.id}: over in ${(n / 60).toFixed(1)} s`)
    assert.ok(world.player.p[2] < b.bounds.z1 && cam.cam.position.z < b.bounds.z1, "both of them are in the room")
    assert.equal(cam.st.dist, 4.3, "the camera distance the player chose is back")
  }
})

test("whichever way she looks going in, the camera never jumps", () => {
  for (const [a, b] of pairs)
    for (const yaw of [0, 0.7, -0.7, 2.2, Math.PI]) {
      const { jumps } = cross(a, b, yaw)
      const worst = Math.max(...jumps)
      assert.ok(worst < 0.3, `${a.id} -> ${b.id} from yaw ${yaw}: ${worst.toFixed(2)} m in one frame, at ${jumps.indexOf(worst)}`)
    }
})

test("standing still once inside, the door waits for the camera instead of pushing it", () => {
  const { events, n } = cross(LEVELS[2], LEVELS[3], 0, { input: { x: 0, z: 0 } })
  assert.equal(n, 3600)
  assert.equal(events.at(-1), "free")
})

test("a room opened from the menu starts in the lock with its door shut", () => {
  const seen = []
  const c = {
    view: { yaw: 1, pitch: 0.3, dist: 4 }, dist: 4, inside: true, focus: null,
    walker: { p: [0, 0, 0], yaw: 0, speed: 0 }, lock: { at: [0, 0, 5.5], north: 0, south: 0 },
    post() {}, cameraZ: () => 0, door: (d) => seen.push(d), build: () => true, hold: () => false, go() {}, free: () => seen.push("free"),
  }
  const run = crossing(c)
  while (!run.next(DT).done);
  assert.deepEqual(seen, ["north", "free", "north"])
  assert.ok(c.walker.p[2] < 4.5)
})

test("in the core she stops before the light, faces the crew, and the end comes once they have spoken", () => {
  const fin = LEVELS.at(-1)
  for (const yaw of [0, 1.5, -2.5, 3.1]) {
    let said = false
    let went = 0
    const c = {
      view: { yaw, pitch: 0.26, dist: 3.4 },
      dist: 3.4,
      walker: { p: [1.2, 0, -11.8], yaw, speed: 4.2, look: null },
      post() {},
      hold: () => !said,
      go: () => went++,
    }
    const run = farewell(c)
    run.next()
    for (let i = 0; i < 300; i++) run.next(1 / 60)
    assert.equal(went, 0, "waits for the last line")
    said = true
    for (let i = 0; i < 30; i++) run.next(1 / 60)
    assert.equal(went, 1)
    assert.ok(Math.abs(Math.cos(c.view.yaw) - 1) < 1e-6, "looks north")
    assert.ok(Math.cos(c.walker.yaw - Math.PI) > 0.99, "she faces the core")
    const [x, , z] = c.walker.p
    assert.ok(!fin.solids.some((s) => x > s[0] - 0.25 && x < s[3] + 0.25 && z > s[2] - 0.25 && z < s[5] + 0.25 && s[4] > 0.3 && s[1] < 1.7), "in the open")
  }
})
