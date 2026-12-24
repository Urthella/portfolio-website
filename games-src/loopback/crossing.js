// From room to room in one unbroken shot. Defne walks into the air lock, the door comes down behind the camera, she and
// HALE talk while the next room is built out of sight, and the other door goes up on it.
// Pure of the DOM and the GPU, so the tests can walk every pair of rooms.
const RUN = 4.2 // as in sim/world.js
const DOOR_S = 0.75
/** In the lock's own frame: where she stands, where HALE hovers, and the view that holds them both. */
const SHE = [-0.42, 0, 0.8]
const HALE = [0.6, 1.6, 0.74]
const TWO = { at: [-0.42, 0.05, 0.86], pitch: 0.04, dist: 1.3 } // the camera sits 0.42 right of what it follows

const smooth = (k) => k * k * (3 - 2 * k)
const mix = (a, b, k) => a + (b - a) * k
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/** A level's boxes with the door you came in by open: the south wall in three parts round it. */
export const openSouth = (boxes, z1) =>
  boxes.flatMap((b) =>
    b.min[2] === z1 && b.min[0] < -0.9 && b.max[0] > 0.9 && b.max[1] > 2.6 && b.min[1] < 2
      ? [
          { min: b.min, max: [-0.9, b.max[1], b.max[2]] },
          { min: [0.9, b.min[1], b.min[2]], max: b.max },
          { min: [-0.9, 2.6, b.min[2]], max: [0.9, b.max[1], b.max[2]] },
        ]
      : [b],
  )

/** What the camera must stay clear of in a lock: its walls and roof, and either door until it is well up. */
export function lockBoxes({ at: [x, y, z], north, south }) {
  const box = (x0, y0, z0, x1, y1, z1) => ({ min: [x + x0, y + y0, z + z0], max: [x + x1, y + y1, z + z1] })
  const out = [box(-1.7, 0, 0, -1.12, 3, 2.5), box(1.12, 0, 0, 1.7, 3, 2.5), box(-1.7, 2.8, 0, 1.7, 3.4, 2.5)]
  if (north < 0.95) out.push(box(-1.2, 0, -0.5, 1.2, 3, -0.1))
  if (south < 1) out.push(box(-1.2, 0, 2.36, 1.2, 3, 2.6))
  return out
}

/** One frame of walking towards a spot, slowing down for it if stop. True once there. */
function step(w, to, dt, stop, pace = RUN * 0.62) {
  const [dx, dz] = [to[0] - w.p[0], to[2] - w.p[2]]
  const d = Math.hypot(dx, dz)
  const want = stop ? Math.min(pace, Math.sqrt(8 * d)) : pace
  w.speed += (want - w.speed) * Math.min(1, dt * 9)
  const s = Math.min(d, w.speed * dt)
  if (d > 1e-6) {
    w.p[0] += (dx / d) * s
    w.p[2] += (dz / d) * s
  }
  if (d > 0.12) turn(w, Math.atan2(dx, dz), dt)
  if (d - s < 0.01) w.speed = 0
  return d - s < 0.01
}
const turn = (w, yaw, dt) => (w.yaw += wrap(yaw - w.yaw) * (1 - Math.exp(-7 * dt)))

/**
 * Run with next(dt) once a frame. c, kept up to date by whoever runs it:
 *  view: { yaw, pitch, dist } of the follow camera; dist: the distance to come back to
 *  walker: { p, yaw, speed, look } Defne, until the controls go back; focus: what the camera follows (after free(), her)
 *  lock: the lock she is in, { at, north, south }; it may move (with walker.p) while both its doors are shut
 *  inside: she starts in it, with the door already shut (a room opened from the menu)
 *  post(p): put HALE somewhere, { at, look }, or let it go; cameraZ(): where the camera is
 *  door(which): one starts to move; build(): shut in: do a little of the next room, true when it stands;
 *  hold(): true while there is something to wait for; go(): the walk in begins; free(): the controls go back
 */
export function* crossing(c) {
  const { view, walker: w } = c
  const spot = ([x, y, z]) => [c.lock.at[0] + x, c.lock.at[1] + y, c.lock.at[2] + z]
  const from = { yaw: view.yaw, pitch: view.pitch }
  const swing = wrap(-from.yaw) // the short way round to north
  const frame = (k) => {
    const e = smooth(k)
    view.yaw = from.yaw + swing * e
    view.pitch = mix(from.pitch, TWO.pitch, e)
    view.dist = mix(c.dist, TWO.dist, e)
    const at = spot(TWO.at)
    c.focus = w.p.map((v, i) => mix(v, at[i], e))
  }
  const talk = (dt) => {
    const [h, s] = [spot(HALE), [w.p[0], w.p[1] + 1.6, w.p[2]]]
    c.post({ at: h, look: s })
    w.look = h
    turn(w, Math.PI / 2 + 0.35, dt) // to HALE, open a little to the camera
  }

  let dt = 0
  let k = c.inside ? 1 : 0
  if (!c.inside) {
    // in: the view comes round behind her and closes up as she stops, then the door shuts behind it
    const time = 1.2 + Math.abs(swing) * 0.5
    let shutting = false
    while (c.lock.south > 0) {
      dt = yield
      const floor = c.lock.at[1]
      if (w.p[1] > floor) w.p[1] = Math.max(floor, w.p[1] - 4 * dt)
      const there = step(w, spot(SHE), dt, true)
      k = Math.min(1, k + dt / time)
      frame(k)
      if (there || k > 0.7) talk(dt)
      if (!shutting && k === 1 && there && c.cameraZ() < c.lock.at[2] + 2.2) {
        shutting = true
        c.door("south")
      }
      if (shutting) c.lock.south = Math.max(0, c.lock.south - dt / DOOR_S)
    }
  } else {
    w.p = spot(SHE)
    w.yaw = Math.PI / 2 + 0.35
  }

  // shut in: two people talking, and a room going up next door
  for (let built = false; !built || c.hold(); ) {
    dt = yield
    built ||= c.build() // first: it may move the lock, and everything below is placed by it
    frame(1)
    talk(dt)
  }

  // out: the far door goes up, she turns and walks in, and the view opens out behind her
  c.door("north")
  c.go()
  c.post(null)
  w.look = null
  Object.assign(from, { yaw: 0, pitch: 0.2 })
  const reach = () => Math.max(TWO.dist, Math.min(c.dist, c.lock.at[2] + 2 - c.focus[2])) // no further back than the lock goes
  while (w.p[2] > c.lock.at[2] - 1.15) {
    dt = yield
    c.lock.north = Math.min(1, c.lock.north + dt / DOOR_S)
    turn(w, Math.PI, dt)
    if (c.lock.north > 0.7) step(w, spot([0, 0, -2]), dt, false)
    k = Math.max(0, k - dt / 1.3)
    const e = smooth(k)
    const at = spot(TWO.at)
    view.pitch = mix(from.pitch, TWO.pitch, e)
    c.focus = w.p.map((v, i) => mix(v, at[i], e))
    view.dist = reach()
  }

  // hers again; the door waits until the camera is through it
  c.free()
  while (c.cameraZ() > c.lock.at[2] - 0.62) {
    yield
    view.dist = reach()
  }
  view.dist = c.dist
  c.door("north")
  while (c.lock.north > 0) {
    dt = yield
    c.lock.north = Math.max(0, c.lock.north - dt / DOOR_S)
  }
}

/** In the core: she stops before it, HALE beside her, the crew beyond it (story/stage.js) and the view over her shoulder. */
const CORE = { she: [-0.42, 0, -12.05], hale: [-1.35, 2.2, -12.7], crew: [0.9, 1.5, -15.5], pitch: 0.04, dist: 1.6 }

/** The last shot, run like crossing(). It ends when whoever runs it cuts away. still: no camera move; go(): everything is said. */
export function* farewell(c) {
  const { view, walker: w } = c
  const from = { yaw: view.yaw, pitch: view.pitch }
  const swing = wrap(-from.yaw)
  let k = c.still ? 1 : 0
  for (let said = false; ; ) {
    const e = smooth(k)
    view.yaw = from.yaw + swing * e
    view.pitch = mix(from.pitch, CORE.pitch, e)
    view.dist = mix(c.dist, CORE.dist, e)
    c.focus = w.p
    const dt = yield
    k = Math.min(1, k + dt / 1.8)
    const there = step(w, CORE.she, dt, true)
    if (there) turn(w, Math.PI, dt)
    w.look = CORE.crew
    c.post({ at: CORE.hale, look: CORE.crew })
    if (!said && there && k === 1 && !c.hold()) {
      said = true
      c.go()
    }
  }
}
