// Browser helpers shared by the games: language, accent, storage, sound,
// icons and the in-stage sheets. Language and accent follow the site:
// they live in localStorage, and a game framed inside utkuOS hears the
// desktop change them through the `storage` event.

/* ---------- storage ---------- */

export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(`games:${key}`)
      return v == null ? fallback : JSON.parse(v)
    } catch {
      return fallback
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`games:${key}`, JSON.stringify(value))
    } catch {
      // private mode or full storage: progress just won't persist
    }
  },
}

/* ---------- language ---------- */

const langListeners = new Set()

function readLang() {
  const q = new URLSearchParams(location.search).get("lang")
  if (q === "tr" || q === "en") return q
  try {
    return localStorage.getItem("lang") === "tr" ? "tr" : "en"
  } catch {
    return "en"
  }
}

export let lang = readLang()
document.documentElement.lang = lang

/** Call fn(lang) whenever the site's language changes (it rerenders strings). */
export function onLang(fn) {
  langListeners.add(fn)
}

/** Pick the active language's strings from { en: {...}, tr: {...} }. */
export const t = (dict) => dict[lang]

/* ---------- accent ---------- */

const HEX = /^#[0-9a-f]{6}$/i

function applyAccent() {
  let a = null
  try {
    a = localStorage.getItem("accent-base")
  } catch {
    // keep the default
  }
  document.documentElement.style.setProperty("--accent", a && HEX.test(a) ? a : "#ff5a1f")
}
applyAccent()

addEventListener("storage", (e) => {
  if (e.key === "accent-base") applyAccent()
  if (e.key === "lang") {
    const next = readLang()
    if (next === lang) return
    lang = next
    document.documentElement.lang = lang
    langListeners.forEach((fn) => fn(lang))
  }
})

/* ---------- environment ---------- */

export const framed = window.parent !== window
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)")
export const reducedMotion = () => motionQuery.matches

/** Today as YYYY-MM-DD in the player's own time zone: the daily seed. */
export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/* ---------- DOM ---------- */

/** el("button", { class: "btn", onclick }, "Label", child) */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v)
    else if (k === "class") node.className = v
    else if (k === "html") node.innerHTML = v
    else node.setAttribute(k, v === true ? "" : v)
  }
  node.append(...children.flat().filter((c) => c != null && c !== false))
  return node
}

const SVG_NS = "http://www.w3.org/2000/svg"

/** svg("circle", { cx: 4 }) for drawing boards. */
export function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) if (v != null) node.setAttribute(k, v)
  node.append(...children)
  return node
}

// Lucide-style 24px strokes, drawn by hand so the games need no icon package.
const ICONS = {
  back: ["m15 18-6-6 6-6"],
  next: ["M5 12h14", "m12 5 7 7-7 7"],
  reset: ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8", "M3 3v5h5"],
  hint: ["M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5", "M9 18h6", "M10 22h4"],
  bug: [
    "M9 7.13v-1a3 3 0 1 1 6 0v1",
    "M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6",
    "M12 20v-9",
    "M6.53 9C4.6 8.8 3 7.1 3 5",
    "M6 13H2",
    "M3 21c0-2.1 1.7-3.9 3.8-4",
    "M20.97 5c0 2.1-1.6 3.8-3.5 4",
    "M22 13h-4",
    "M17.2 17c2.1.1 3.8 1.9 3.8 4",
  ],
  soundOn: [
    "M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z",
    "M16 9a5 5 0 0 1 0 6",
    "M19.4 18.4a9 9 0 0 0 0-12.8",
  ],
  soundOff: [
    "M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z",
    "m22 9-6 6",
    "m16 9 6 6",
  ],
  pause: ["M7 4h3v16H7z", "M14 4h3v16h-3z"],
  play: ["M7 4l12 8-12 8z"],
  check: ["M20 6 9 17l-5-5"],
  minus: ["M5 12h14"],
  plus: ["M5 12h14", "M12 5v14"],
  x: ["M18 6 6 18", "m6 6 12 12"],
  lock: ["M7 11V7a5 5 0 0 1 10 0v4", "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"],
  star: [
    "M11.5 2.3a.5.5 0 0 1 1 0l2.3 4.7a2.1 2.1 0 0 0 1.6 1.2l5.2.7a.5.5 0 0 1 .3.9l-3.7 3.6a2.1 2.1 0 0 0-.6 1.9l.9 5.1a.5.5 0 0 1-.8.6l-4.6-2.4a2.1 2.1 0 0 0-2 0L6.4 21a.5.5 0 0 1-.8-.6l.9-5.1a2.1 2.1 0 0 0-.6-1.9L2.2 9.8a.5.5 0 0 1 .3-.9l5.1-.7a2.1 2.1 0 0 0 1.6-1.2z",
  ],
  share: ["M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8", "m16 6-4-4-4 4", "M12 2v13"],
  help: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3", "M12 17h.01"],
  pager: [
    "M10.3 21a2 2 0 0 0 3.4 0",
    "M3.3 15.3A1 1 0 0 0 4 17h16a1 1 0 0 0 .7-1.7C19.4 14 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.4 6-2.7 7.3",
  ],
  clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 6v6l4 2"],
}

/** An inline SVG icon; decorative unless a label is passed. */
export function icon(name, label) {
  const node = svg("svg", { viewBox: "0 0 24 24", class: "icon-svg", "aria-hidden": label ? null : "true", role: label ? "img" : null })
  if (label) node.append(svg("title", {}, label))
  for (const d of ICONS[name]) node.append(svg("path", { d }))
  return node
}

/* ---------- sheets and toasts ---------- */

let openSheet = null

/**
 * Show `card` over the stage. Escape (and dismiss buttons) run onClose when
 * given; focus moves into the card and comes back to where it was.
 */
export function showSheet(stage, card, { onClose } = {}) {
  closeSheet(true)
  const back = document.activeElement
  const sheet = el("div", { class: "sheet", role: "dialog", "aria-modal": "true" }, card)
  const onKey = (e) => {
    if (e.key === "Escape" && onClose) {
      e.stopPropagation()
      onClose()
    }
  }
  sheet.addEventListener("keydown", onKey)
  stage.append(sheet)
  openSheet = { sheet, back }
  requestAnimationFrame(() => (card.querySelector("[autofocus]") ?? card.querySelector("button, a, [tabindex]"))?.focus())
  return sheet
}

export function closeSheet(instant = false) {
  if (!openSheet) return
  const { sheet, back } = openSheet
  openSheet = null
  if (instant || reducedMotion()) sheet.remove()
  else {
    sheet.classList.add("leaving")
    sheet.addEventListener("animationend", () => sheet.remove(), { once: true })
  }
  if (back?.isConnected) back.focus()
}

export const sheetOpen = () => openSheet != null

export function toast(stage, text, ms = 2600) {
  stage.querySelector(".toast")?.remove()
  const node = el("div", { class: "toast", role: "status" }, text)
  stage.append(node)
  setTimeout(() => node.remove(), ms)
}

/** A small "← utkuOS" link, shown only when a game is opened on its own. */
export function homeLink(label) {
  return framed ? null : el("a", { class: "home-link", href: "/desktop?app=arcade" }, `← ${label}`)
}

/* ---------- sound ---------- */

let ctx = null
let muted = store.get("muted", false)

export const audio = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === "suspended") ctx.resume()
  return ctx
}

export const isMuted = () => muted
export function setMuted(v) {
  muted = v
  store.set("muted", v)
}

/** One soft synth note: tone(440, 0.12, { type: "triangle", gain: 0.08, delay: 0 }). */
export function tone(freq, dur, { type = "triangle", gain = 0.07, delay = 0, slide = 0 } = {}) {
  if (muted) return
  const ac = audio()
  if (!ac) return
  const t0 = ac.currentTime + delay
  const osc = ac.createOscillator()
  const amp = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slide) osc.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur)
  amp.gain.setValueAtTime(0, t0)
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.008)
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(amp).connect(ac.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

/** The mute toggle every game puts in its top bar. */
export function muteButton(labels) {
  const btn = el("button", { class: "btn icon", type: "button" })
  const paint = () => {
    btn.replaceChildren(icon(muted ? "soundOff" : "soundOn"))
    const l = t(labels)[muted ? "unmute" : "mute"]
    btn.setAttribute("aria-label", l)
    btn.title = l
  }
  btn.addEventListener("click", () => {
    setMuted(!muted)
    paint()
  })
  paint() // screens rebuild their bars on a language change, so no listener here
  return btn
}
