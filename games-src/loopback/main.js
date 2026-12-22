// LOOPBACK: boot, the state machine, the fixed-step loop and the glue between sim, render, sound and UI.
import * as THREE from "three"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"

import * as audio from "./audio/audio.js"
import { makeInput } from "./input.js"
import { makeActors } from "./render/actors.js"
import { makeHale } from "./render/hale.js"
import { makePaths } from "./render/paths.js"
import { makeCamera } from "./render/camera.js"
import { fogNode, grade, makePost, setAtmosphere } from "./render/post.js"
import { buildRoom } from "./render/room.js"
import { makeSky } from "./render/sky.js"
import { surfaces } from "./render/textures.js"
import { LEVELS, levelById } from "./sim/levels.js"
import { createWorld, echoFrame, onPlate, stepWorld, TICK } from "./sim/world.js"
import { makeDirector } from "./story/director.js"
import { hintClock } from "./story/hints.js"
import { ENDINGS, LINES, LOGS, UI } from "./story/text.js"
import { makeUI } from "./ui/ui.js"

const SAVE_KEY = "games:loopback"
const QUALITIES = ["low", "medium", "high", "ultra"]
const params = new URLSearchParams(location.search)

/* ---------- save, language, accent ---------- */
const store = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(SAVE_KEY)) ?? {}
    } catch {
      return {}
    }
  },
  set(v) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(v))
    } catch {
      /* private mode: progress lives for this visit only */
    }
  },
}
const save = { room: null, unlocked: 0, endings: {}, ...store.get() }
const siteLang = () => {
  const q = params.get("lang")
  if (q === "tr" || q === "en") return q
  try {
    return localStorage.getItem("lang") === "tr" ? "tr" : "en"
  } catch {
    return "en"
  }
}
const readAccent = () => {
  try {
    const a = localStorage.getItem("accent-base")
    return a && /^#[0-9a-f]{6}$/i.test(a) ? a : "#ff5a1f"
  } catch {
    return "#ff5a1f"
  }
}
const accent = readAccent()
const debug = params.has("debug")
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)")
document.documentElement.style.setProperty("--accent", accent)

const state = {
  lang: siteLang(),
  touch: matchMedia("(pointer: coarse)").matches,
  settings: { quality: "auto", volume: 0.8, music: 0.7, sens: 1, invertY: false, subs: true, ...save.settings },
  mode: "boot",
}
state.settings.lang = state.lang
const persist = () => store.set({ ...save, settings: state.settings })

const ui = makeUI(state)
const director = makeDirector(ui, state)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/* ---------- renderer ---------- */
const canvas = document.createElement("canvas")
canvas.id = "view"
canvas.tabIndex = 0
document.body.prepend(canvas)
// WebGPU where the browser has it, WebGL 2 otherwise: three picks the backend at init()
const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, powerPreference: "high-performance", forceWebGL: params.has("webgl") })
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.shadowMap.type = THREE.PCFShadowMap

/** The GPU's name as the backend reports it: a WebGPU vendor and architecture, or the WebGL renderer string. */
function gpuName() {
  const b = renderer.backend
  if (b.isWebGPUBackend) {
    const i = b.device?.adapterInfo ?? {}
    return `webgpu ${i.vendor ?? ""} ${i.architecture ?? ""} ${i.description ?? ""}`
  }
  const gl = b.gl
  const dbg = gl?.getExtension("WEBGL_debug_renderer_info")
  return dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : ""
}

function autoQuality() {
  if (params.get("quality") && QUALITIES.includes(params.get("quality"))) return params.get("quality")
  const gpu = gpuName()
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return "low"
  if (state.touch) return "low" // phones and tablets; an ARM laptop or a Chromebook still gets medium
  if (/qualcomm|arm|mali|adreno|powervr|img-tec|intel|apple gpu|radeon\(tm\) graphics|radeon \d{3}m\b|vega \d+ graphics/i.test(gpu)) return "medium" // incl. AMD integrated
  // shortcut: no "amd rdna" here, so a WebGPU RX 6000/7000 starts at high: a Radeon 760M laptop iGPU reports the same "amd rdna-3"; upgrade once adapter info tells them apart
  if (/rtx ?[2-9]0|rx ?[6-9]\d{3}|apple m\d+ (pro|max|ultra)|nvidia (turing|ampere|lovelace|blackwell)/i.test(gpu)) return "ultra"
  if (/apple/i.test(gpu)) return "medium" // WebGPU on a Mac reports "apple metal-3", without the chip
  return "high"
}
let quality = "medium"
const pixelRatio = () => Math.min(devicePixelRatio, [0.75, 1, 1.5, 2][QUALITIES.indexOf(quality)]) * (quality === "low" ? 0.85 : 1)

/* ---------- scenes ---------- */
const scene = new THREE.Scene()
scene.fogNode = fogNode
const cam = makeCamera(innerWidth / innerHeight)
let sky = null
let postGame = null
let postSky = null
let actors = null
let paths = null
let hale = null
let hints = hintClock()
let room = null
let level = null
let world = null
let hums = []

const input = makeInput(canvas, {
  get sensitivity() {
    return state.settings.sens * 0.0024
  },
  get invertY() {
    return state.settings.invertY
  },
  onStick: (o, v) => ui.touch.stick(o, v),
})

/* ---------- levels ---------- */
function disposeRoom() {
  if (!room) return
  const shared = new Set()
  for (const s of Object.values(surfaces(quality))) for (const t of Object.values(s)) shared.add(t)
  room.group.traverse((o) => {
    o.geometry?.dispose()
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
    for (const m of mats) {
      for (const k of ["map", "emissiveMap"]) if (m[k] && !shared.has(m[k])) m[k].dispose()
      m.dispose()
    }
  })
  scene.remove(room.group)
  for (const h of hums) h.stop()
  hums = []
  room = null
}

let pmrem = null
let probe = null
const NEUTRAL = [0, 0, 0, 1, 1, 1, 1]
function setGrade(g = NEUTRAL, wet = 0.35) {
  grade.uLift.value.setRGB(g[0], g[1], g[2])
  grade.uGain.value.setRGB(g[3], g[4], g[5])
  grade.uSat.value = g[6]
  grade.uWet.value = wet
}

let prev = null
function loadLevel(id) {
  disposeRoom()
  director.reset()
  level = levelById(id)
  world = createWorld(level)
  hints = hintClock()
  hale.reset()
  room = buildRoom(level, { quality, accent })
  scene.add(room.group)
  fps.t = fps.n = fps.low = 0
  fps.skip = true // a new room compiles its shaders on the first frames: don't judge the GPU by them
  const th = room.theme
  setAtmosphere(th.fog, th.lamp, th.fogDensity)
  scene.background = new THREE.Color(th.fog)
  renderer.toneMappingExposure = th.exposure
  setGrade(th.grade, th.wet)
  // reflections come from the room itself: a probe in its middle, at eye height
  const B = level.bounds
  probe?.dispose()
  probe = pmrem.fromScene(room.group, 0.02, 0.1, 80, { size: quality === "low" ? 64 : 128, position: new THREE.Vector3((B.x0 + B.x1) / 2, 1.6, (B.z0 + B.z1) / 2) })
  scene.environment = probe.texture
  scene.environmentIntensity = 2.2
  actors.setLevel(level)
  cam.st.yaw = 0
  cam.st.pitch = 0.26
  cam.st.snap = true
  ui.hud.where(level.id, level.chapter)
  audio.playScore(level.chapter)
  const groups = [...new Set(level.lasers.map((l) => l.group))]
  hums = [
    ...groups.map((g) => {
      const h = audio.hum({ freq: 110, type: "sawtooth", filter: 900, vol: 0.05, wobble: 6 })
      h.group = g
      return h
    }),
    ...level.drones.map((d) => {
      const h = audio.hum({ freq: 62, type: "triangle", filter: 500, vol: 0.12, wobble: 0.8 })
      h.drone = d.id
      return h
    }),
  ]
  if (level.port) {
    const h = audio.hum({ freq: 220, type: "sine", filter: 1200, vol: 0.03, wobble: 0.3 })
    h.port = true
    hums.push(h)
  }
  save.room = id
  save.unlocked = Math.max(save.unlocked, level.chapter)
  persist()
  prev = snapshot()
  doorWas = level.doors.map(() => 0)
}

/* ---------- interpolation ---------- */
const bodyView = (b) => ({ p: [...b.p], yaw: b.yaw, speed: Math.hypot(b.v[0], b.v[2]), grounded: b.grounded, vy: b.v[1] })
function snapshot() {
  return {
    player: bodyView(world.player),
    proj: world.proj ? bodyView(world.proj) : null,
    loopT: world.loopT,
  }
}
const lerpAngle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const mix = (a, b, k) => ({ ...b, p: a.p.map((x, i) => x + (b.p[i] - x) * k), yaw: lerpAngle(a.yaw, b.yaw, k) })

function view(alpha) {
  const cur = snapshot()
  const player = prev && Math.hypot(...cur.player.p.map((x, i) => x - prev.player.p[i])) < 1 ? mix(prev.player, cur.player, alpha) : cur.player
  const proj = cur.proj && prev?.proj ? mix(prev.proj, cur.proj, alpha) : cur.proj
  const echoes = world.echoes.map((e, i) => {
    const f = echoFrame(world, i)
    if (!f) return null
    const g = e.frames[Math.max(0, Math.min(world.loopT - 1, e.frames.length - 1))]
    const k = world.loopT > 0 ? alpha : 1
    const scanned = world.drones.some((d) => d.state === "scan" && d.target === i)
    return { p: [g[0] + (f[0] - g[0]) * k, g[1] + (f[1] - g[1]) * k, g[2] + (f[2] - g[2]) * k], yaw: lerpAngle(g[3], f[3], k), speed: f[4], grounded: !!f[5], scanned }
  })
  // a carried cell rides in its carrier's hands at the interpolated pose, not a tick behind
  const cells = world.cells.map((c) => {
    const b = c.by === "you" ? player : c.by === "proj" ? proj : typeof c.by === "number" ? echoes[c.by] : null
    if (!b) return { p: c.pos, yaw: 0, in: !!c.in }
    b.carry = new THREE.Vector3(b.p[0] + Math.sin(b.yaw) * 0.32, b.p[1] + 1.05, b.p[2] + Math.cos(b.yaw) * 0.32)
    return { p: [b.carry.x, b.carry.y - 0.21, b.carry.z], yaw: b.yaw, in: false }
  })
  return { player, proj, echoes, cells, loopT: world.loopT }
}

/* ---------- events ---------- */
const fx = { rewind: 0, hit: 0 }
let firstTake = false
let firstEcho = false
function onEvents(ev) {
  for (const e of ev) {
    switch (e.type) {
      case "takeStart":
        audio.sfx.takeStart()
        fx.rewind = Math.max(fx.rewind, 0.35)
        if (level.id === "p2" && !firstTake) {
          firstTake = true
          director.play("first_take")
        }
        break
      case "takeEnd":
        audio.sfx.takeEnd()
        fx.rewind = 0.7
        cam.st.snap = true
        if (level.id === "p2" && !firstEcho) {
          firstEcho = true
          director.play("first_echo")
        }
        break
      case "restart":
      case "clear":
        if (e.type === "clear") hints.fail() // wiping every echo means the plan did not work
        audio.sfx.rewind()
        fx.rewind = 0.6
        cam.st.snap = true
        break
      case "death":
        audio.sfx.death(e.cause)
        fx.hit = 1
        fx.rewind = 0.9
        cam.st.snap = true
        if (!reduceMotion.matches) cam.st.shake = 1
        director.bark(`death_${e.cause}`)
        hints.fail()
        break
      case "takeLost":
        if (e.cause === "drone" || e.cause === "fall") {
          audio.sfx.rewind(true)
          fx.rewind = 0.8
          cam.st.snap = true
          director.bark(`takeLost_${e.cause}`)
          hints.fail()
        }
        break
      case "paradox":
        audio.sfx.paradox()
        actors.paradox(e.echo)
        director.bark("paradox")
        hints.fail()
        break
      case "derez":
        audio.sfx.derez()
        if (typeof e.echo === "number") actors.paradox(e.echo)
        director.bark("derez")
        break
      case "droneScan":
        audio.sfx.scan()
        break
      case "droneAlert":
        audio.sfx.alert()
        break
      case "plate":
        audio.sfx.plate(e.down)
        break
      case "pickup":
      case "drop":
        audio.sfx.cell(e.type)
        break
      case "socket":
        if (e.on) audio.sfx.cell("seat")
        break
      case "jump":
        audio.sfx.jump()
        break
      case "say":
        director.play(e.key)
        break
      case "log":
        openLog(e.key)
        break
      case "exit":
        exitRoom(e.id)
        break
      case "noPort":
      case "notAtPort":
      case "overwrite":
        audio.sfx.noPort()
        director.bark(e.type)
        break
    }
  }
}
director.onLine((key, who) => {
  actors?.summon(key)
  if (who === "H") hale?.talk()
})

/* ---------- flow ---------- */
const read = new Set(save.read ?? [])
let ignoreActUntil = 0
function openLog(key) {
  audio.sfx.log()
  state.mode = "log"
  input.unlock()
  ui.sheet.log(LOGS[key], () => {
    ignoreActUntil = clock + 0.25
    state.mode = "playing"
    if (!state.touch) input.lock()
  })
  read.add(key)
  save.read = [...read]
  persist()
}

async function exitRoom(id) {
  state.mode = "transition"
  audio.sfx.exit()
  if (level.id === "fin") return ending(id)
  ui.fade(true)
  await wait(750)
  const next = LEVELS[LEVELS.indexOf(level) + 1]
  const newChapter = next.chapter !== level.chapter
  loadLevel(next.id)
  if (newChapter) await chapterShot(next.chapter)
  ui.fade(false)
  state.mode = "playing"
}

async function startGame(id, { card = true } = {}) {
  audio.initAudio()
  ui.title.hide()
  ui.sheet.close()
  ui.fade(true)
  await wait(500)
  sky?.reset()
  view3d = "game"
  firstTake = firstEcho = false
  loadLevel(id)
  if (card) await chapterShot(level.chapter)
  ui.fade(false)
  ui.hud.show(true)
  if (state.touch) ui.touch.enable()
  else input.lock()
  state.mode = "playing"
}

/** While a scene plays, any key, click, tap or pad button skips it: hold(ms) waits unless skipped; done() stops listening. */
function skippable() {
  let skipped = false
  const padDown = () => !!navigator.getGamepads?.().some((g) => g?.buttons.some((b) => b.pressed))
  let padWas = padDown() // the press that started the scene doesn't count
  const skip = (e) => {
    if (e.type !== "keydown" || !e.repeat) skipped = true
  }
  addEventListener("keydown", skip)
  addEventListener("pointerdown", skip)
  ui.skip(true)
  return {
    get skipped() {
      return skipped
    },
    hold: (ms) =>
      new Promise((r) => {
        const end = performance.now() + ms
        const tick = () => {
          const pad = padDown()
          if (pad && !padWas) skipped = true
          padWas = pad
          if (skipped || performance.now() >= end) r()
          else setTimeout(tick, 50)
        }
        tick()
      }),
    done() {
      removeEventListener("keydown", skip)
      removeEventListener("pointerdown", skip)
      ui.skip(false)
    },
  }
}

/** Speak lines as subtitles, one after another, until they run out or the scene is skipped. */
async function speak(lines, s, show = 3600, gap = 4200) {
  for (const [who, en, tr] of lines) {
    if (s.skipped) break
    audio.sfx.speak(who)
    ui.subtitle(who, state.lang === "tr" ? tr : en, show)
    await s.hold(gap)
  }
  ui.clearSub()
}

/* the opening: the station from the ice while HALE retries its call, then down */
async function intro() {
  audio.initAudio()
  ui.title.hide()
  ui.sheet.close()
  state.mode = "intro"
  skyMode = "intro"
  introAt = clock
  const s = skippable()
  await s.hold(2200)
  await speak(LINES.intro, s, 2900, 3400)
  s.done()
  await startGame("p1")
}

/* a chapter opens over its first room: the title on a veil while the camera swings round to her */
let cine = null
async function chapterShot(n) {
  const s = skippable()
  cine = { at: clock, yaw: cam.st.yaw, pitch: cam.st.pitch }
  ui.card.el.classList.add("soft")
  ui.fade(false)
  await ui.card.chapter(n, s.hold)
  s.done()
  cam.st.yaw = cine.yaw
  cam.st.pitch = cine.pitch
  cine = null
  ui.card.el.classList.remove("soft")
}

function showTitle() {
  state.mode = "title"
  view3d = "sky"
  skyMode = "title"
  sky.reset()
  ui.fade(false)
  disposeRoom()
  director.reset()
  ui.hud.show(false)
  ui.touch.el.classList.add("hidden")
  input.unlock()
  ui.title.show()
  audio.playScore(5)
  titleMenu()
}

function titleMenu() {
  const L = (o) => o[state.lang]
  const items = []
  const resumeRoom = save.room && levelById(save.room)
  if (resumeRoom && save.room !== "p1") items.push({ label: ui.t("continue"), sub: L(UI.roomNames[save.room]), run: () => play(() => startGame(save.room)) })
  items.push({ label: ui.t("newGame"), run: () => play(intro) })
  items.push({ label: ui.t("chapters"), run: () => ui.sheet.chapters(save.unlocked, (id) => play(() => startGame(id))) })
  items.push({ label: ui.t("settings"), run: () => ui.sheet.settings(onSetting, titleMenu) })
  items.push({ label: ui.t("credits"), run: () => ui.sheet.credits() })
  ui.title.menu(items)
}

let mobileOk = false
function play(go) {
  if (state.touch && !mobileOk) {
    mobileOk = true
    ui.sheet.mobile(go)
    return
  }
  go()
}

// the site switched language (utkuOS settings, another tab): follow it
addEventListener("storage", (e) => {
  if (e.key !== "lang" || params.get("lang")) return
  const next = e.newValue === "tr" ? "tr" : "en"
  if (next === state.lang) return
  state.settings.lang = next
  onSetting("lang")
})

function onSetting(key) {
  const s = state.settings
  if (key === "volume" || key === "music") audio.setVolume(s.volume, s.music)
  if (key === "lang") {
    state.lang = s.lang
    try {
      localStorage.setItem("lang", s.lang) // the site and its games share one language
    } catch {
      /* private mode: this visit only */
    }
    ui.refresh()
    if (level) ui.hud.where(level.id, level.chapter)
    if (state.mode === "title") titleMenu()
  }
  if (key === "quality") setQuality(s.quality === "auto" ? autoQuality() : s.quality)
  persist()
}

function setQuality(q) {
  if (q === quality) return
  const id = level?.id
  disposeRoom()
  quality = q
  renderer.setPixelRatio(pixelRatio())
  renderer.shadowMap.enabled = q !== "low"
  rebuildPost()
  if (id && state.mode !== "title") {
    // keep the loop: rebuild the room around the running world
    const w = world
    loadLevel(id)
    world = w
    prev = snapshot()
  }
}

let pausedAt = 0
function pause() {
  if (state.mode !== "playing") return
  pausedAt = performance.now()
  state.mode = "paused"
  input.unlock()
  ui.sheet.pause({
    resume: () => {
      state.mode = "playing"
      if (!state.touch) input.lock()
    },
    restart: () => {
      firstTake = firstEcho = false
      loadLevel(level.id)
      state.mode = "playing"
      if (!state.touch) input.lock()
    },
    settings: () =>
      ui.sheet.settings(onSetting, () => {
        state.mode = "paused"
        pause.again()
      }),
    quit: () => showTitle(),
  })
}
pause.again = () => {
  state.mode = "playing"
  pause()
}

async function ending(id) {
  const E = ENDINGS[id]
  save.endings[id] = true
  save.room = "fin"
  persist()
  ui.fade(true)
  await wait(900)
  ui.hud.show(false)
  input.unlock()
  director.reset()
  disposeRoom()
  audio.stopScore()
  if (id === "release") {
    view3d = "sky"
    skyMode = "release"
    sky.release(clock)
    audio.swell()
    ui.fade(false)
  }
  const s = skippable()
  await speak(E.lines, s)
  if (id === "stay" && !s.skipped) {
    ui.card.show(`<div class="line">${E.card[state.lang]}</div>`)
    await s.hold(3200)
    ui.card.hide()
    await s.hold(900)
    await speak([E.after], s, 3000, 3600)
  } else await s.hold(2500)
  s.done()
  const L = (o) => o[state.lang]
  ui.card.show(
    `<div class="line">${L(E.title)}</div>${id === "release" ? `<p class="small">${L(E.card)}</p>` : ""}
     <p class="small" style="white-space:pre-line;margin-top:28px">${ui.t("creditsBody").replace("Utku Demirtaş", "<strong>Utku Demirtaş</strong>")}</p>
     <div class="actions"><button type="button" class="btn primary" data-a="again">${ui.t("playAgain")}</button><a class="btn" style="display:inline-grid;place-items:center;text-decoration:none" href="/desktop?app=arcade" data-arcade>${ui.t("backArcade")}</a></div>`,
  )
  ui.card.el.classList.toggle("soft", id === "release")
  state.mode = "ending"
  const again = ui.card.el.querySelector("[data-a=again]")
  again.focus({ preventScroll: true })
  again.addEventListener("click", () => {
    ui.card.hide()
    ui.card.el.classList.remove("soft")
    showTitle()
  })
}

/* back to the arcade: tell the hosting window, or follow the link when standalone */
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-arcade]")
  if (a && window.parent !== window) {
    e.preventDefault()
    window.parent.postMessage({ type: "arcade:back" }, location.origin)
  }
})

/* ---------- input glue ---------- */
document.addEventListener("pointerlockchange", () => {
  if (document.pointerLockElement !== canvas && state.mode === "playing" && !state.touch) pause()
})
canvas.addEventListener("click", () => {
  if (state.mode === "playing" && !state.touch) input.lock()
})
for (const b of ui.touch.el.querySelectorAll("[data-b]")) {
  let t0 = 0
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault()
    t0 = performance.now()
    if (b.dataset.b !== "restart") input.press(b.dataset.b)
    if (b.dataset.b === "jump") input.hold("TouchJump", true)
  })
  if (b.dataset.b === "jump") for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, () => input.hold("TouchJump", false))
  if (b.dataset.b === "restart") b.addEventListener("pointerup", () => input.press(performance.now() - t0 > 800 ? "clear" : "restart"))
}
ui.touch.el.querySelector(".pause").addEventListener("click", () => pause())
const unlockAudio = async () => {
  await audio.initAudio()
  if (state.mode === "title") audio.playScore(5)
}
addEventListener("pointerdown", unlockAudio, { once: true })
addEventListener("keydown", unlockAudio, { once: true })
addEventListener("keydown", (e) => {
  // the Escape that ends pointer lock already paused; don't let it close the pause sheet at once
  if (e.code === "Escape" && ui.sheet.isOpen() && performance.now() - pausedAt > 300) ui.sheet.close()
  if (state.mode === "log" && (e.code === "KeyE" || e.code === "KeyF")) ui.sheet.close()
})
addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight, false)
  cam.cam.aspect = innerWidth / innerHeight
  cam.cam.updateProjectionMatrix()
  if (sky) {
    sky.camera.aspect = innerWidth / innerHeight
    sky.camera.updateProjectionMatrix()
  }
})
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.mode === "playing") pause()
})

/* ---------- render setup ---------- */
let view3d = "sky"
let skyMode = "title"
let introAt = 0
function rebuildPost() {
  postGame?.dispose()
  postSky?.dispose()
  postGame = makePost(renderer, scene, cam.cam, quality)
  postSky = makePost(renderer, sky.scene, sky.camera, quality, { reflect: false, occlude: false })
}

/* menus with a gamepad: the d-pad moves between buttons, A presses one, Start closes a sheet */
function padMenu(inp) {
  if (inp.padStart && ui.sheet.isOpen()) return ui.sheet.close()
  if (!inp.nav && !inp.padA) return
  const items = [...document.querySelectorAll(".sheet button, .sheet a.btn, #title:not(.out) .menu button, #card.on button, #card.on a.btn")].filter((b) => b.offsetParent)
  if (!items.length) return
  const i = items.indexOf(document.activeElement)
  if (inp.nav) items[i < 0 ? 0 : (i + inp.nav + items.length) % items.length].focus()
  else (items[i] ?? items[0]).click()
}

/* ---------- the loop ---------- */
let clock = 0
let acc = 0
let last = performance.now()
let doorWas = []
const pending = {}
let wasGrounded = true
let airVy = 0
const fps = { t: 0, n: 0, low: 0, skip: true }

function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
  last = now
  clock += dt
  const inp = input.frame()

  if (state.mode === "playing") {
    cam.st.yaw -= inp.lookX
    cam.st.pitch = Math.max(-0.3, Math.min(1.15, cam.st.pitch + inp.lookY))
    if (inp.zoom) cam.st.dist = Math.max(2.4, Math.min(7, cam.st.dist + inp.zoom * 0.5))
    if (clock < ignoreActUntil) inp.act = false
    for (const k of ["jump", "act", "take", "restart", "clear"]) if (inp[k]) pending[k] = true
    const [x, z] = cam.toWorld(inp.mx, inp.my)
    acc += dt
    let steps = 0
    while (acc >= TICK && steps < 8 && state.mode === "playing") {
      prev = snapshot()
      const ev = stepWorld(world, { x, z, jumpHeld: inp.jumpHeld, ...pending })
      for (const k in pending) delete pending[k]
      acc -= TICK
      steps++
      onEvents(ev)
    }
    if (steps === 8) acc = 0
    if (hints.tick(dt, director.busy())) {
      director.play(`hint_${level.id}`, { once: false })
      hale.guide(level.hintAt)
    }
    if (inp.pause) pause()
    monitor(dt)
  } else {
    acc = 0
    padMenu(inp)
  }

  // draw
  if (view3d === "game" && world && room) {
    const v = view(state.mode === "playing" ? acc / TICK : 1)
    attend(v.player)
    actors.update(v, dt, clock)
    paths.update(world)
    room.update(liveView(v), dt, clock)
    const focus = v.proj ?? v.player
    if (cine) {
      // swing in from high and to the side, settling where play begins
      const k = Math.min(1, (clock - cine.at) / 2.8)
      const e = 1 - (1 - k) ** 3
      cam.st.yaw = cine.yaw + 1.2 * (1 - e)
      cam.st.pitch = cine.pitch + 0.4 * (1 - e)
    }
    const boxes = [...world.statics, ...world.doors.map((d) => d.box), ...world.lifts.map((l) => l.box)]
    cam.update(focus.p, dt, boxes)
    hale.root.visible = true
    hale.update(dt, clock, focus.p, cam.st.yaw, v.player.look)
    actors.player.root.visible = v.proj || cam.st.cur > 0.75
    sounds(v)
    ui.hud.update({
      max: world.maxEchoes,
      tracks: world.echoes.map((e) => ({ len: e.frames.length / world.takeTicks, alive: e.alive, marks: plateMarks(e.frames) })),
      recording: world.mode === "recording",
      loopT: world.loopT * TICK,
      loopK: world.loopT / world.takeTicks,
      takeK: world.take ? (world.take.length - 1) / world.takeTicks : 0,
      takeLeft: world.take ? (world.takeTicks - world.take.length + 1) * TICK : 0,
      holdQ: inp.holdingQ,
      prompt: state.mode === "playing" ? world.prompt : null,
    })
  } else if (sky) {
    if (hale) hale.root.visible = false
    sky.update(clock, dt)
    sky.shot(skyMode, skyMode === "intro" ? clock - introAt : clock)
    renderer.toneMappingExposure = 1.1
    setGrade()
  }
  fx.rewind = Math.max(0, fx.rewind - dt * 1.4)
  fx.hit = Math.max(0, fx.hit - dt * 2)
  grade.uTime.value = clock
  grade.uRewind.value = fx.rewind
  grade.uHit.value = fx.hit
  ;(view3d === "game" && world && room ? postGame : postSky).render()
}

const marks = new WeakMap()
/** Where along the take limit an echo steps onto a plate (fractions), for the loop timeline. */
function plateMarks(frames) {
  if (marks.has(frames)) return marks.get(frames)
  const out = []
  let was = false
  frames.forEach((f, i) => {
    const on = world.plates.some((p) => onPlate(f, p))
    if (on && !was) out.push(i / world.takeTicks)
    was = on
  })
  marks.set(frames, out)
  return out
}

function liveView(v) {
  return {
    cells: v.cells,
    sockets: world.sockets.map((s) => !!world.down[s.id]),
    plates: world.plates.map((p) => p.down),
    doors: world.doors.map((d) => d.o),
    lifts: world.lifts.map((l) => l.u),
    lasers: world.lasers.map((l) => ({ on: l.on, end: l.end })),
    drones: world.drones.map((d) => ({
      pos: d.pos,
      yaw: d.yaw,
      state: d.state,
      target: d.target === null ? null : d.target === "you" ? world.player.p : d.target === "proj" ? world.proj?.p : echoFrame(world, d.target),
    })),
    port: world.mode === "recording" ? "recording" : world.prompt?.kind === "port" ? "ready" : "idle",
    read,
  }
}

const gaze = new THREE.Vector3()
const touch = new THREE.Vector3()
/** Defne looks at a console she is near, and puts a hand on it while she reads. */
function attend(b) {
  const t = world.terminals.find((t) => Math.hypot(t.at[0] - b.p[0], t.at[2] - b.p[2]) < 3)
  b.look = t ? gaze.set(t.at[0], t.at[1] + 1.25, t.at[2]) : null
  b.reach = t && state.mode === "log" ? touch.set(t.at[0], t.at[1] + 1.1, t.at[2]) : null
  if (b.reach) b.yaw = Math.atan2(t.at[0] - b.p[0], t.at[2] - b.p[2]) // turn to it; the sim keeps its own yaw
}

const tmpFwd = new THREE.Vector3()
function sounds(v) {
  // footsteps come from the rigs' feet landing (see boot); landings from the sim
  const b = v.proj ?? v.player
  if (b.grounded && !wasGrounded) {
    audio.sfx.land()
    // the camera takes a little of a hard landing
    if (!reduceMotion.matches) cam.st.dipV += Math.max(-1.2, airVy * 0.14)
  }
  if (!b.grounded) airVy = b.vy
  wasGrounded = b.grounded
  // doors
  world.doors.forEach((d, i) => {
    const moving = Math.abs(d.o - doorWas[i]) > 1e-4
    if (moving && !d.wasMoving) audio.sfx.door()
    d.wasMoving = moving
    doorWas[i] = d.o
  })
  // positional hums
  cam.cam.getWorldDirection(tmpFwd)
  audio.setListener(cam.cam.position, tmpFwd)
  let tense = world.mode === "recording" ? 0.35 : 0
  for (const h of hums) {
    if (h.group) {
      const beams = world.lasers.filter((l) => l.group === h.group)
      const on = beams.some((l) => l.on)
      const a = beams[0].from
      const c = beams[0].to
      h.set((a[0] + c[0]) / 2, 1, (a[2] + c[2]) / 2, on ? 1 : 0)
    } else if (h.drone) {
      const d = world.drones.find((x) => x.id === h.drone)
      h.set(d.pos[0], d.pos[1], d.pos[2], 1)
      h.pitch(d.state === "alert" ? 1.6 : d.state === "scan" ? 1.25 : 1)
      if (d.state !== "patrol") tense = Math.max(tense, d.state === "alert" ? 1 : 0.7)
    } else if (h.port) h.set(world.port[0], 0.5, world.port[2], world.mode === "recording" ? 2.5 : 1)
  }
  audio.setTension(tense)
}

/** Auto quality: if frames stay slow, step down a tier (two when far below). High and up aim at 60 fps, medium at 30. */
function monitor(dt) {
  if (state.settings.quality !== "auto" || quality === "low" || params.get("quality")) return
  fps.t += dt
  fps.n++
  if (fps.t < 2) return
  const avg = fps.n / fps.t
  fps.t = fps.n = 0
  if (fps.skip) return void (fps.skip = false)
  const limit = quality === "medium" ? 26 : 42
  fps.low = avg < limit ? fps.low + 1 : 0
  if (fps.low >= 2) {
    fps.low = 0
    // far below the bar: skip a tier instead of rebuilding the room twice
    setQuality(QUALITIES[Math.max(0, QUALITIES.indexOf(quality) - (avg < limit / 2 ? 2 : 1))])
  }
}

/* ---------- boot ---------- */
async function boot() {
  ui.loading.set(0.1)
  try {
    await renderer.init()
  } catch {
    ui.loading.error(UI.noWebgl[state.lang])
    throw new Error("LOOPBACK needs WebGPU or WebGL 2")
  }
  // ?quality= wins over the saved setting, so a link can pin a tier
  quality = QUALITIES.includes(params.get("quality")) ? params.get("quality") : state.settings.quality === "auto" ? autoQuality() : state.settings.quality
  renderer.setPixelRatio(pixelRatio())
  renderer.setSize(innerWidth, innerHeight, false)
  renderer.shadowMap.enabled = quality !== "low"
  pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  surfaces(quality)
  ui.loading.set(0.55)
  await wait(30)
  actors = makeActors(scene, quality)
  paths = makePaths(scene)
  hale = makeHale(scene)
  actors.setAccent(accent)
  // the feet of whoever you control make the sound, when they actually touch down
  const step = (who) => (_, speed) => {
    if (speed > 0.6 && (who === "proj") === !!world?.proj) audio.sfx.step(level.theme === "hydro" || level.id === "c3b" ? 1 : 0)
  }
  actors.player.onStep = step("player")
  actors.proj.onStep = step("proj")
  sky = makeSky(renderer, quality)
  ui.loading.set(0.8)
  await wait(30)
  rebuildPost()
  // compile shaders for the first room so the first frame does not stall
  ui.loading.set(1)
  requestAnimationFrame(frame)
  await wait(250)
  ui.loading.done()
  audio.setVolume(state.settings.volume, state.settings.music)
  const direct = debug && params.get("room")
  if (direct && levelById(direct)) startGame(direct, { card: false })
  else showTitle()
}
boot()

// a handle for debugging in the console: ?debug (and ?debug&room=c2a to jump to a room)
if (debug) window.__loopback = {
  state,
  get world() {
    return world
  },
  start: (id) => startGame(id, { card: false }),
  scene,
  renderer,
  cam,
}
