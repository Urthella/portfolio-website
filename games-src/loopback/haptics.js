// Haptics through Capacitor's native bridge when the game runs as the Android app; silent in a browser.
// The bridge injects window.Capacitor (no @capacitor/core needed); @capacitor/haptics is the native side.
const cap = globalThis.Capacitor
export const native = !!cap?.isNativePlatform?.()
const call = (method, opts) => cap.nativePromise("Haptics", method, opts)
let on = true

export const setHaptics = (v) => (on = v)

const KINDS = {
  tap: () => call("impact", { style: "LIGHT" }),
  bump: () => call("impact", { style: "MEDIUM" }),
  thud: () => call("impact", { style: "HEAVY" }),
  fail: () => call("notification", { type: "ERROR" }),
  warn: () => call("notification", { type: "WARNING" }),
  done: () => call("notification", { type: "SUCCESS" }),
}

/** kind: tap (a press), bump (a take starts), thud (a hard landing), fail (a death), warn (a paradox), done (a room cleared). */
export function buzz(kind) {
  if (native && on) KINDS[kind]?.().catch(() => {}) // a phone without a vibrator says no: fine
}
