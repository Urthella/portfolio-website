// Keyboard + mouse, gamepad and touch, folded into one intent per frame.

const MOVE = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
}
const BUTTONS = { Space: "jump", KeyE: "act", KeyF: "act", KeyR: "take", KeyQ: "restart", Escape: "pause", KeyP: "pause" }

export function makeInput(canvas, settings) {
  const held = new Set()
  const edges = new Set()
  let lookX = 0
  let lookY = 0
  let qDown = 0
  let qFired = false
  const touch = { move: [0, 0], look: [0, 0], active: false }

  const onKey = (down) => (e) => {
    if (e.repeat) return
    const b = BUTTONS[e.code]
    if (MOVE[e.code] || b === "jump") e.preventDefault()
    if (down) {
      held.add(e.code)
      if (b && b !== "restart") edges.add(b)
      if (e.code === "KeyQ") {
        qDown = performance.now()
        qFired = false
      }
    } else {
      held.delete(e.code)
      if (e.code === "KeyQ" && !qFired) edges.add("restart")
      if (e.code === "KeyQ") qDown = 0
    }
  }
  addEventListener("keydown", onKey(true))
  addEventListener("keyup", onKey(false))
  addEventListener("blur", () => held.clear())

  addEventListener("mousemove", (e) => {
    if (document.pointerLockElement !== canvas) return
    lookX += e.movementX
    lookY += e.movementY
  })
  addEventListener("wheel", (e) => edges.add(e.deltaY > 0 ? "zoomOut" : "zoomIn"), { passive: true })

  const lock = () => {
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) canvas.requestPointerLock()?.catch?.(() => {})
  }

  // touch: left half is a stick, right half drags the camera; buttons call press()
  let stickId = null
  let lookId = null
  let stickO = [0, 0]
  let lookP = [0, 0]
  canvas.addEventListener(
    "touchstart",
    (e) => {
      touch.active = true
      for (const t of e.changedTouches) {
        if (t.clientX < innerWidth / 2 && stickId === null) {
          stickId = t.identifier
          stickO = [t.clientX, t.clientY]
          settings.onStick?.(stickO, [0, 0])
        } else if (lookId === null) {
          lookId = t.identifier
          lookP = [t.clientX, t.clientY]
        }
      }
      e.preventDefault()
    },
    { passive: false },
  )
  canvas.addEventListener(
    "touchmove",
    (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === stickId) {
          const dx = (t.clientX - stickO[0]) / 50
          const dy = (t.clientY - stickO[1]) / 50
          const l = Math.hypot(dx, dy)
          touch.move = l > 1 ? [dx / l, -dy / l] : [dx, -dy]
          settings.onStick?.(stickO, touch.move)
        } else if (t.identifier === lookId) {
          lookX += (t.clientX - lookP[0]) * 2.2
          lookY += (t.clientY - lookP[1]) * 2.2
          lookP = [t.clientX, t.clientY]
        }
      }
      e.preventDefault()
    },
    { passive: false },
  )
  const end = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        stickId = null
        touch.move = [0, 0]
        settings.onStick?.(null)
      }
      if (t.identifier === lookId) lookId = null
    }
  }
  canvas.addEventListener("touchend", end)
  canvas.addEventListener("touchcancel", end)

  let padPrev = []
  /** Read and clear this frame's intent. */
  function frame() {
    let mx = 0
    let my = 0
    for (const c of held) {
      const m = MOVE[c]
      if (m) {
        mx += m[0]
        my += m[1]
      }
    }
    mx += touch.move[0]
    my += touch.move[1]
    let lx = lookX
    let ly = lookY
    lookX = lookY = 0

    const pad = navigator.getGamepads?.().find((g) => g && g.connected)
    if (pad) {
      const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v)
      mx += dz(pad.axes[0])
      my -= dz(pad.axes[1])
      lx += dz(pad.axes[2]) * 14
      ly += dz(pad.axes[3]) * 14
      const map = { 0: "jump", 2: "act", 3: "take", 1: "take", 8: "restart", 9: "pause" }
      const menu = { 0: "padA", 9: "padStart", 12: "up", 13: "down" } // pad-only, so Space/Esc don't press a menu twice
      pad.buttons.forEach((b, i) => {
        if (!b.pressed || padPrev[i]) return
        if (map[i]) edges.add(map[i])
        if (menu[i]) edges.add(menu[i])
      })
      padPrev = pad.buttons.map((b) => b.pressed)
    }
    const jumpHeld = held.has("Space") || held.has("TouchJump") || !!pad?.buttons[0]?.pressed

    let clear = false
    if (qDown && !qFired && performance.now() - qDown > 800) {
      qFired = true
      clear = true
    }
    const l = Math.hypot(mx, my)
    if (l > 1) {
      mx /= l
      my /= l
    }
    const out = {
      mx,
      my,
      lookX: lx * settings.sensitivity,
      lookY: ly * settings.sensitivity * (settings.invertY ? -1 : 1),
      jump: edges.has("jump"),
      jumpHeld,
      act: edges.has("act"),
      take: edges.has("take"),
      restart: edges.has("restart"),
      clear: clear || edges.has("clear"),
      pause: edges.has("pause"),
      nav: edges.has("up") ? -1 : edges.has("down") ? 1 : 0,
      padA: edges.has("padA"),
      padStart: edges.has("padStart"),
      zoom: edges.has("zoomOut") ? 1 : edges.has("zoomIn") ? -1 : 0,
      holdingQ: qDown && !qFired ? Math.min(1, (performance.now() - qDown) / 800) : 0,
    }
    edges.clear()
    return out
  }

  const press = (b) => edges.add(b)
  /** Touch buttons that matter while held (jump height) report up and down here. */
  const hold = (code, on) => (on ? held.add(code) : held.delete(code))
  return { frame, lock, press, hold, touch, unlock: () => document.exitPointerLock?.() }
}
