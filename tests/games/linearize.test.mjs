import assert from "node:assert/strict"
import { test } from "node:test"

import { LEVELS, check, explain, generate, initialPlacement, solve } from "../../public/games/linearize/logic.js"

// A history is what the clients saw: each op ran somewhere inside [inv, res].
const w = (id, client, inv, res, value) => ({ id, client, kind: "w", inv, res, value })
const r = (id, client, inv, res, value) => ({ id, client, kind: "r", inv, res, value })

test("a read that sees the latest write is ok, one that misses it is bad", () => {
  const h = { init: 0, end: 10, ops: [w("a", 0, 1, 6, 1), r("b", 1, 2, 4, 1)] }
  assert.equal(check(h, { a: 2, b: 3 }).ok, true)
  const late = check(h, { a: 3.5, b: 3 })
  assert.equal(late.ok, false)
  assert.equal(late.status.b, "bad")
  assert.equal(late.status.a, "ok")
})

const cas = (id, client, inv, res, from, to, ok) => ({ id, client, kind: "cas", inv, res, from, to, ok })

test("compare-and-set succeeds only on the expected value, and a failed one changes nothing", () => {
  const h = {
    init: 0,
    end: 10,
    ops: [cas("a", 0, 1, 5, 0, 4, true), cas("b", 1, 1, 5, 0, 7, false), r("c", 2, 6, 8, 4)],
  }
  assert.equal(check(h, { a: 2, b: 3, c: 7 }).ok, true)
  // b first: it would have seen 0, so a "failed" CAS is a lie, and a then fails too
  const swapped = check(h, { a: 3, b: 2, c: 7 })
  assert.equal(swapped.status.b, "bad")
})

test("a dot outside its own bar never counts", () => {
  const h = { init: 0, end: 10, ops: [w("a", 0, 1, 3, 1), r("b", 1, 4, 6, 1)] }
  assert.equal(check(h, { a: 3.5, b: 5 }).status.a, "bad")
})

test("a write whose reply never came may have happened or not", () => {
  // the client gave up waiting: no res. A later read decides which story is true.
  const h = { init: 0, end: 10, ops: [{ id: "a", client: 0, kind: "w", inv: 1, res: null, value: 5 }, r("b", 1, 6, 8, 0)] }
  assert.equal(check(h, { a: null, b: 7 }).ok, true)
  assert.equal(check(h, { a: null, b: 7 }).status.a, "skip")
  assert.equal(check(h, { a: 9, b: 7 }).ok, true) // took effect after the read
  assert.equal(check(h, { a: 2, b: 7 }).ok, false)
})

test("only a timed-out op may be left out", () => {
  const h = { init: 0, end: 10, ops: [w("a", 0, 1, 3, 1)] }
  assert.equal(check(h, { a: null }).status.a, "bad")
})

const timedOut = (id, client, inv, value) => ({ id, client, kind: "w", inv, res: null, value })

test("solve finds an order that explains a linearizable history", () => {
  const h = { init: 0, end: 12, ops: [w("a", 0, 1, 7, 1), w("b", 1, 2, 6, 2), r("c", 2, 8, 10, 1)] }
  const p = solve(h)
  assert.ok(p)
  assert.equal(check(h, p).ok, true)
  assert.ok(p.b < p.a, "the read saw 1, so 2 was written first")
})

test("solve proves a stale read and a lost update impossible", () => {
  const stale = { init: 0, end: 8, ops: [w("a", 0, 0, 1, 1), w("b", 1, 2, 3, 2), r("c", 2, 4, 5, 1)] }
  assert.equal(solve(stale), null)
  const lost = { init: 0, end: 8, ops: [cas("a", 0, 0, 4, 0, 1, true), cas("b", 1, 1, 5, 0, 2, true)] }
  assert.equal(solve(lost), null)
})

test("solve decides whether a timed-out write happened", () => {
  const happened = { init: 0, end: 10, ops: [timedOut("a", 0, 1, 5), r("b", 1, 6, 8, 5)] }
  assert.equal(check(happened, solve(happened)).ok, true)
  const later = { init: 0, end: 10, ops: [timedOut("a", 0, 1, 5), r("b", 1, 2, 4, 0), r("c", 2, 6, 8, 5)] }
  assert.equal(check(later, solve(later)).ok, true)
  const cannotUndo = { init: 0, end: 10, ops: [timedOut("a", 0, 1, 5), r("b", 1, 3, 4, 5), r("c", 2, 6, 8, 0)] }
  assert.equal(solve(cannotUndo), null)
})

test("solve with a gap only accepts orders with room between the dots", () => {
  const tight = { init: 0, end: 3, ops: [w("a", 0, 0, 1, 1), w("b", 1, 0.8, 1.1, 2), r("c", 2, 0.9, 1.2, 2)] }
  assert.ok(solve(tight))
  assert.equal(solve(tight, 0.5), null)
  const roomy = solve(tight, 0.05)
  assert.ok(roomy.b - roomy.a >= 0.05 && roomy.c - roomy.b >= 0.05)
})

test("explain names a read of a value nobody wrote", () => {
  const h = { init: 0, end: 8, ops: [w("a", 0, 0, 2, 1), r("b", 1, 3, 5, 7)] }
  assert.deepEqual(explain(h), { kind: "phantom", ids: ["b"] })
})

test("explain shrinks a violation to the ops that can't all be true", () => {
  const stale = {
    init: 0,
    end: 9,
    ops: [w("a", 0, 0, 1, 1), w("b", 1, 2, 3, 2), r("c", 2, 4, 5, 1), r("d", 0, 6, 7, 2)],
  }
  assert.deepEqual(explain(stale), { kind: "conflict", ids: ["a", "b", "c"] })
  const lost = {
    init: 0,
    end: 9,
    ops: [r("z", 2, 0, 1, 0), cas("a", 0, 2, 6, 0, 1, true), cas("b", 1, 3, 7, 0, 2, true)],
  }
  assert.deepEqual(explain(lost), { kind: "conflict", ids: ["a", "b"] })
})

test("explain has nothing to say about a correct history", () => {
  const h = { init: 0, end: 8, ops: [w("a", 0, 0, 2, 1), r("b", 1, 3, 5, 1)] }
  assert.equal(explain(h), null)
})

const GAP = 0.6

test("generated fair histories are solvable with room for fingers, and not by the starting dots", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const h = generate(seed, { clients: 3, ops: 7, cas: 0.3, timeouts: 1, bug: false, gap: GAP })
    assert.ok(solve(h, GAP), `seed ${seed} needs room`)
    assert.equal(check(h, initialPlacement(h)).ok, false, `seed ${seed} starts solved`)
  }
})

test("generated buggy histories have no explanation, and the bug is not a made-up value", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const h = generate(seed, { clients: 3, ops: 7, cas: 0.3, timeouts: 1, bug: true, gap: GAP })
    assert.equal(solve(h), null, `seed ${seed}`)
    assert.equal(explain(h).kind, "conflict", `seed ${seed}`)
  }
})

test("generated histories look like real clients: one request at a time, timeouts last", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const h = generate(seed, { clients: 4, ops: 10, cas: 0.3, timeouts: 2, bug: seed % 2 === 0, gap: GAP })
    assert.equal(h.ops.length, 10)
    for (let c = 0; c < 4; c++) {
      const lane = h.ops.filter((o) => o.client === c).sort((a, b) => a.inv - b.inv)
      lane.forEach((o, i) => {
        assert.ok(o.inv >= 0 && (o.res == null || (o.res > o.inv && o.res <= h.end)))
        if (i > 0) assert.ok(lane[i - 1].res != null && lane[i - 1].res < o.inv, `seed ${seed} lane ${c} overlaps`)
      })
    }
  }
})

test("the same seed deals the same history", () => {
  const opts = { clients: 3, ops: 6, cas: 0.2, timeouts: 0, bug: false, gap: GAP }
  assert.deepEqual(generate(42, opts), generate(42, opts))
})

test("every campaign level has the verdict it claims, room to solve, and starts unsolved", () => {
  for (const { key, bug, history } of LEVELS) {
    if (bug) {
      assert.equal(solve(history), null, `${key} should be a bug`)
    } else {
      assert.ok(solve(history, GAP), `${key} needs a comfortable solution`)
      assert.equal(check(history, initialPlacement(history)).ok, false, `${key} starts solved`)
    }
  }
})
