// Graphics settings: a preset, or each knob by hand. The presets come from phone measurements
// (scripts/bench.mjs): on a phone the CPU pays per draw and per post pass, the GPU per pixel.

export const DETAILS = ["low", "medium", "high", "ultra"]
export const PRESET_ORDER = ["battery", "balanced", "quality", "ultra"]
/** shadows: 0 off, 1 characters only, 2 everything. aa: 0 off, 1 FXAA, 2 TAA. fps: 0 = as fast as the screen. */
export const PRESETS = {
  battery: { detail: "low", res: 0.85, fps: 30, shadows: 0, ao: false, ssr: false, bloom: false, aa: 1 },
  balanced: { detail: "medium", res: 1, fps: 60, shadows: 1, ao: false, ssr: false, bloom: true, aa: 1 },
  quality: { detail: "high", res: 1, fps: 60, shadows: 2, ao: true, ssr: false, bloom: true, aa: 2 },
  ultra: { detail: "ultra", res: 1, fps: 0, shadows: 2, ao: true, ssr: true, bloom: true, aa: 2 },
}
export const DEFAULT_GFX = { preset: "auto", custom: { ...PRESETS.balanced }, showFps: false }

/** Render height each detail level aims for: a dense phone screen draws fewer pixels than it has. */
const HEIGHT = { low: 540, medium: 720, high: 1080, ultra: 1440 }

/** The knobs in force. auto: the preset picked for this device (or stepped down to). */
export const resolve = (g, auto) => (g.preset === "custom" ? { ...PRESETS.balanced, ...g.custom } : { ...PRESETS[g.preset === "auto" ? auto : g.preset] })

/** Device pixels per CSS pixel: the detail's target height, times the resolution setting and dynamic resolution. */
export const pixelRatio = (f, k, dpr, cssHeight) => Math.min(dpr, HEIGHT[f.detail] / Math.max(1, cssHeight)) * f.res * k

/** A starting preset from what the device says about itself. */
export function autoPreset(gpu, touch) {
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return "battery"
  if (touch) return "balanced" // phones and tablets; dynamic resolution and the monitor take it from there
  if (/qualcomm|arm|mali|adreno|powervr|img-tec|intel|apple gpu|radeon\(tm\) graphics|radeon \d{3}m\b|vega \d+ graphics/i.test(gpu)) return "balanced"
  // the website starts even big GPUs at quality: ultra dips under 60 fps in full screen on an RTX 4060 laptop; ultra is in settings
  return "quality"
}

/**
 * Frame cap: whether to draw at `now` (ms) under a cap of `fps` (0: every frame). A deadline, not a minimum gap between
 * draws, so the average lands on the cap at any refresh rate: a gap test skips every other frame on a 75 or 100 Hz screen.
 */
export function makeCap() {
  let next = 0
  return (now, fps) => {
    if (!fps) return true
    if (now < next - 1) return false // up to 1 ms early counts as on time
    // early: count from now, or a 60.2 Hz screen would run ahead until a frame is dropped; far behind: start again from now
    next = Math.max(Math.min(now, next) + 1000 / fps, now)
    return true
  }
}

/**
 * Dynamic resolution as a hill climb on frame time, judged once per window. Too slow: draw fewer pixels.
 * If that did not help, the CPU is the limit: undo it and hold. With room to spare: creep back up.
 * The slowest tenth of a window is left out: the few frames in which a new room compiles its shaders say nothing about pixels.
 */
export function makeDrs({ min = 0.55, max = 1, window = 0.75 } = {}) {
  const s = { k: max, t: 0, all: [], tried: null, hold: 0, since: 0 }
  const set = (k, hold = 0) => {
    s.k = k
    s.hold = hold
    s.since = 0
    return true
  }
  return {
    get k() {
      return s.k
    },
    /** The climb has stopped: at the floor, or holding because pixels are not the problem. */
    get settled() {
      return s.k <= min || s.hold > 0
    },
    reset() {
      Object.assign(s, { k: max, t: 0, all: [], tried: null, hold: 0, since: 0 })
    },
    /** ms: this frame's interval; budget: ms per frame wanted; dt: seconds. Returns whether k changed. */
    frame(ms, budget, dt) {
      s.all.push(ms)
      s.t += dt
      s.since += dt
      s.hold = Math.max(0, s.hold - dt)
      if (s.t < window) return false
      const kept = s.all.sort((a, b) => a - b).slice(0, Math.max(1, Math.floor(s.all.length * 0.9)))
      const avg = kept.reduce((a, b) => a + b, 0) / kept.length
      s.t = 0
      s.all = []
      const tried = s.tried
      s.tried = null
      if (tried?.dir < 0 && avg > tried.avg * 0.95) return set(tried.k, 12) // fewer pixels, no faster
      if (tried?.dir > 0 && avg > budget * 1.1) return set(tried.k, 8) // more pixels broke the budget
      if (s.hold) return false
      if (avg > budget * 1.12 && s.k > min) {
        s.tried = { k: s.k, avg, dir: -1 }
        return set(Math.max(min, s.k * 0.85))
      }
      if (avg < budget * 1.04 && s.k < max && s.since > 3) {
        s.tried = { k: s.k, avg, dir: 1 }
        return set(Math.min(max, s.k * 1.08))
      }
      return false
    },
  }
}
