// Collision for an upright body against axis-aligned boxes. Pure: no three.js, so node --test runs it.
// A body is a box around its feet point: half-width r, height h. Boxes are { min: [x,y,z], max: [x,y,z] }.

export const BODY = { r: 0.3, h: 1.7, step: 0.35 }
const EPS = 1e-7 // touching faces do not count as overlap

export function overlaps(p, b, r = BODY.r, h = BODY.h) {
  return (
    p[0] - r < b.max[0] - EPS &&
    p[0] + r > b.min[0] + EPS &&
    p[1] < b.max[1] - EPS &&
    p[1] + h > b.min[1] + EPS &&
    p[2] - r < b.max[2] - EPS &&
    p[2] + r > b.min[2] + EPS
  )
}

const hitsAt = (p, boxes) => boxes.filter((b) => overlaps(p, b))

/**
 * Move a body by vel*dt, one axis at a time. Horizontal moves climb boxes up to BODY.step high
 * when grounded. Returns the new position and velocity, whether it stands on something, and on what.
 */
export function moveBody(pos, vel, dt, boxes, grounded) {
  const p = [...pos]
  const v = [...vel]
  for (const axis of [0, 2]) {
    const d = v[axis] * dt
    if (!d) continue
    p[axis] += d
    const hits = hitsAt(p, boxes)
    if (!hits.length) continue
    const top = Math.max(...hits.map((b) => b.max[1]))
    const raised = [p[0], top, p[2]]
    if (grounded && top - p[1] <= BODY.step && !hitsAt(raised, boxes).length) {
      p[1] = top
      continue
    }
    p[axis] = d > 0 ? Math.min(...hits.map((b) => b.min[axis])) - BODY.r : Math.max(...hits.map((b) => b.max[axis])) + BODY.r
    v[axis] = 0
  }

  p[1] += v[1] * dt
  let ground = null
  const hits = hitsAt(p, boxes)
  if (hits.length) {
    if (v[1] <= 0) {
      ground = hits.reduce((a, b) => (b.max[1] > a.max[1] ? b : a))
      p[1] = ground.max[1]
    } else {
      p[1] = Math.min(...hits.map((b) => b.min[1])) - BODY.h
    }
    v[1] = 0
  }
  return { p, v, grounded: !!ground, ground }
}

/** Distance along a unit ray to a box, or null. Starts inside count as 0. r: the ray is a ball this big. */
export function rayBox(o, d, b, r = 0) {
  let t0 = 0
  let t1 = Infinity
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-12) {
      if (o[i] < b.min[i] - r || o[i] > b.max[i] + r) return null
      continue
    }
    let a = (b.min[i] - r - o[i]) / d[i]
    let c = (b.max[i] + r - o[i]) / d[i]
    if (a > c) [a, c] = [c, a]
    t0 = Math.max(t0, a)
    t1 = Math.min(t1, c)
    if (t0 > t1) return null
  }
  return t0
}

/** The nearest box a unit ray hits within maxT: { box, t }, or null. */
export function rayBoxes(o, d, maxT, boxes, r = 0) {
  let best = null
  for (const box of boxes) {
    const t = rayBox(o, d, box, r)
    if (t !== null && t <= maxT && (!best || t < best.t)) best = { box, t }
  }
  return best
}

/** A body's box at feet point p. */
export const bodyBox = (p) => ({
  min: [p[0] - BODY.r, p[1], p[2] - BODY.r],
  max: [p[0] + BODY.r, p[1] + BODY.h, p[2] + BODY.r],
})
