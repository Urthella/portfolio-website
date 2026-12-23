// LOOPBACK: boot, the state machine, the fixed-step loop and the glue between sim, render, sound and UI.
import * as THREE from "three"

import * as audio from "./audio/audio.js"
import { crossing, farewell, lockBoxes, openSouth } from "./crossing.js"
import { makeInput } from "./input.js"
import { makeActors } from "./render/actors.js"
import { makeHale } from "./render/hale.js"
import { makePaths } from "./render/paths.js"
import { PANO } from "./render/bake.js"
import { follow, makeCamera } from "./render/camera.js"
import { makeLock } from "./render/lock.js"
import { kitTime } from "./render/mesher.js"
import { fogNode, grade, makePost, setAtmosphere } from "./render/post.js"
import { makeLights } from "./render/lights.js"
import { buildRoom, cues, roomSteps } from "./render/room.js"
import { makeSky } from "./render/sky.js"
import { surfaces } from "./render/textures.js"
import { LEVELS, levelById } from "./sim/levels.js"
import { createWorld, echoFrame, onPlate, stepWorld, TICK } from "./sim/world.js"
import { ACCESS, applyAccess } from "./access.js"
import { buzz } from "./haptics.js"
import { autoPreset, DEFAULT_GFX, makeDrs, pixelRatio as gfxRatio, PRESET_ORDER, resolve } from "./gfx.js"
import { makeDirector } from "./story/director.js"
import { hintClock } from "./story/hints.js"
import { MOOD } from "./story/stage.js"
import { CREW, ENDINGS, LINES, LOGS, UI } from "./story/text.js"
import { makeUI } from "./ui/ui.js"

const SAVE_KEY = "games:loopback"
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
const save = { room: null, unlocked: 0, endings: {}, rooms: {}, ...store.get() } // rooms: id -> { best } seconds, for every room cleared
const siteLang = () => {
  const q = params.get("lang")
  if (q === "tr" || q === "en") return q
  try {
    const set = localStorage.getItem("lang") // chosen here or on the site
    if (set) return set === "tr" ? "tr" : "en"
  } catch {
    /* private mode: the device decides */
  }
  return /^tr\b/i.test(navigator.language) ? "tr" : "en"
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
  settings: { ...ACCESS, volume: 0.8, music: 0.7, sens: 1, invertY: false, subs: true, ...save.settings },
  mode: "boot",
}
state.settings.lang = state.lang
state.settings.gfx = { ...DEFAULT_GFX, ...save.settings?.gfx, custom: { ...DEFAULT_GFX.custom, ...save.settings?.gfx?.custom } }
delete state.settings.quality // the old single knob, from before the graphics settings
const persist = () => store.set({ ...save, settings: state.settings })
/** Reduce motion: the player's choice, or the system's when left on Auto. */
const calm = () => state.settings.motion === "on" || (state.settings.motion === "auto" && reduceMotion.matches)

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

/* ---------- graphics settings ---------- */
// ?preset= (or the older ?quality=low|medium|high|ultra) pins a preset, for links and benchmarks
const pinned = { low: "battery", medium: "balanced", high: "quality", ultra: "ultra" }[params.get("quality")] ?? (PRESET_ORDER.includes(params.get("preset")) ? params.get("preset") : null)
let autoPick = "balanced" // what "auto" means on this device; the monitor may step it down
let autoFps = 0 // auto may drop a 60 fps preset to a steady 30 before giving up looks
let gfx = resolve({ preset: "balanced" })
let quality = gfx.detail // geometry and texture detail, the tier the scene builders read
const drs = makeDrs()
const gfxNow = () => {
  const f = resolve(pinned ? { preset: pinned } : state.settings.gfx, autoPick)
  if (!pinned && state.settings.gfx.preset === "auto" && autoFps) f.fps = autoFps
  return f
}
const pixelRatio = () => gfxRatio(gfx, drs.k, devicePixelRatio, innerHeight)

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
let rig = null
let lock = null // the air lock waiting at the way out
let gate = null // the one Defne came through, or stands in between two rooms
let cross = null // her walk through it (crossing.js), until its door is shut behind her
let hints = hintClock(state.settings.hints)
let room = null
let level = null
let world = null
let hums = []

const input = makeInput(canvas, {
  get sensitivity() {
    return state.settings.sens * 0.0024
  },
  get lefty() {
    return state.settings.lefty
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
      if (m.userData.shared) continue
      for (const t of [m.map, m.emissiveMap, m.userData.pic]) if (t && !shared.has(t)) t.dispose()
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

/** A theme's fog, exposure and grade. setLook(a, b, k): on the way from one to the other. */
const lookOf = (th) => ({ fog: new THREE.Color(th.fog), lamp: new THREE.Color(th.lamp), density: th.fogDensity, exposure: th.exposure, grade: th.grade ?? NEUTRAL, wet: th.wet })
let look = null // what is on screen
let blend = null // { from, to, k }: the lock's light turning into the next room's
function setLook(a, b = a, k = 1) {
  const f = (x, y) => x + (y - x) * k
  look = {
    fog: a.fog.clone().lerp(b.fog, k), lamp: a.lamp.clone().lerp(b.lamp, k), density: f(a.density, b.density),
    exposure: f(a.exposure, b.exposure), grade: a.grade.map((v, i) => f(v, b.grade[i])), wet: f(a.wet ?? 0.35, b.wet ?? 0.35),
  }
  setAtmosphere(look.fog, look.lamp, look.density)
  scene.background = look.fog
  renderer.toneMappingExposure = look.exposure
  setGrade(look.grade, look.wet)
}

/** What shiny things reflect: an equirect image as floats (bake.js), filtered for every roughness. */
const pano = new THREE.DataTexture(new Uint16Array(PANO[0] * PANO[1] * 4), ...PANO, THREE.RGBAFormat, THREE.HalfFloatType, THREE.EquirectangularReflectionMapping, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, THREE.LinearFilter, THREE.LinearFilter)
function reflect(data) {
  for (let i = 0; i < data.length; i++) pano.image.data[i] = THREE.DataUtils.toHalfFloat(data[i])
  pano.needsUpdate = true
  probe = pmrem.fromEquirectangular(pano, probe)
  scene.environment = probe.texture
}

let prev = null
let roomTicks = 0 // the room's clock, every loop counted; paused with the game
const roomOptions = () => ({ quality, accent, shadows: gfx.shadows, rig })
/** Put a room on screen. made: it was built already and Defne walks into it from the lock (nextRoom), so nothing cuts. */
function loadLevel(id, made = null) {
  if (!made) {
    endCross()
    director.reset()
    hale.reset()
  }
  disposeRoom()
  level = levelById(id)
  world = createWorld(level)
  for (const l of world.lights) l.got = gathered.has(l.id)
  hints = hintClock(state.settings.hints)
  room = made ?? buildRoom(level, roomOptions())
  rig.shadows(gfx.shadows, quality)
  room.enter()
  scene.add(room.group)
  lock.place(room.at.lock)
  lock.north = 0
  lock.south = 1
  lock.root.visible = true
  fps.t = fps.n = fps.low = 0
  fps.skip = true // a new room compiles its shaders on the first frames: don't judge the GPU by them
  if (made) blend = { from: look, to: lookOf(room.theme), k: 0 }
  else {
    blend = null
    setLook(lookOf(room.theme))
    reflect(room.pano)
    for (const _ of actors.crewSteps(level)); // the bodies this room's lines will need
    lookAgain()
  }
  actors.setLevel(level)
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
  roomTicks = 0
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
  const player = cross?.walker ? cross.walker : prev && Math.hypot(...cur.player.p.map((x, i) => x - prev.player.p[i])) < 1 ? mix(prev.player, cur.player, alpha) : cur.player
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
  player.talk = voice?.who === "D" && clock < voice.until ? 1 : 0
  const left = world.take || world.echoes.length ? 1 - world.loopT / world.takeTicks : 1
  return { player, proj, echoes, cells, loopT: world.loopT, left }
}

/* ---------- events ---------- */
/** After a jump in place the view goes with it: into the room, or back to how you stood when the take began. */
const lookAgain = (v = { yaw: 0, pitch: 0.26 }) => Object.assign(cam.st, v, { snap: true })
let bodyLook // where you were looking when you left your body to record
const fx = { rewind: 0, hit: 0 }
let firstTake = false
let firstEcho = false
function onEvents(ev) {
  for (const e of ev) {
    switch (e.type) {
      case "takeStart":
        bodyLook = { yaw: cam.st.yaw, pitch: cam.st.pitch }
        audio.sfx.takeStart()
        buzz("bump")
        fx.rewind = Math.max(fx.rewind, 0.35)
        if (level.id === "p2" && !firstTake) {
          firstTake = true
          director.play("first_take")
        }
        break
      case "takeEnd":
        audio.sfx.takeEnd()
        fx.rewind = 0.7
        lookAgain(bodyLook)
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
        lookAgain()
        break
      case "death":
        audio.sfx.death(e.cause)
        buzz("fail")
        fx.hit = 1
        fx.rewind = 0.9
        lookAgain()
        if (!calm()) cam.st.shake = 1
        director.bark(`death_${e.cause}`)
        hints.fail()
        break
      case "takeLost":
        if (e.cause === "drone" || e.cause === "fall") {
          audio.sfx.rewind(true)
          fx.rewind = 0.8
          lookAgain(bodyLook)
          director.bark(`takeLost_${e.cause}`)
          hints.fail()
        }
        break
      case "paradox":
        audio.sfx.paradox()
        buzz("warn")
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
      case "light":
        gather(e.id)
        break
      case "plate":
        audio.sfx.plate(e.down)
        if (e.down) buzz("tap")
        break
      case "pickup":
      case "drop":
        audio.sfx.cell(e.type)
        break
      case "socket":
        if (e.on) audio.sfx.cell("seat"), buzz("bump")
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
let voice = null // who is speaking and until when, for the faces
director.onLine((key, who, s) => {
  voice = { who, until: clock + s }
  actors?.summon(key, who, s)
  if (who === "H") hale?.talk(s, MOOD[key])
})

/* ---------- flow ---------- */
const read = new Set(save.read ?? [])
const gathered = new Set(save.lights ?? []) // crew numbers whose light Defne has found, kept across runs
const lightsTotal = () => Object.keys(CREW).length
// every room for the chapter list: open once cleared, once the one before it is, or as the first of an open chapter
const roomList = () =>
  LEVELS.map((lv, i) => {
    const before = LEVELS[i - 1]
    const lights = lv.lights ?? []
    return {
      id: lv.id,
      chapter: lv.chapter,
      name: UI.roomNames[lv.id],
      par: lv.par,
      best: save.rooms[lv.id]?.best ?? null,
      got: lights.filter((l) => gathered.has(l.id)).length,
      total: lights.length,
      open: lv.chapter < save.unlocked || !!save.rooms[lv.id] || lv.id === save.room || (lv.chapter <= save.unlocked && (!before || before.chapter !== lv.chapter || !!save.rooms[before.id])),
    }
  })
const lightRoom = Object.fromEntries(LEVELS.flatMap((lv) => (lv.lights ?? []).map((l) => [l.id, lv])))
// a missing light names its room once that room's chapter is open
const showLights = (onClose) => ui.sheet.lights(gathered, (id) => (lightRoom[id].chapter <= save.unlocked ? UI.roomNames[lightRoom[id].id] : null), onClose)
function gather(id) {
  gathered.add(id)
  save.lights = [...gathered]
  persist()
  audio.sfx.light()
  buzz("bump")
  ui.memory(id, gathered.size, lightsTotal())
  if (gathered.size === 1) director.play("first_light")
}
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

/* ---------- from room to room ---------- */
const FRAME = 1 // nextRoom yields this when the next bit needs a frame drawn first; plain yields only offer a pause
/** Everything the next room needs, a slice at a time, while both doors of the lock are shut. */
function* nextRoom(next) {
  const steps = roomSteps(next, roomOptions())
  let r = steps.next()
  for (; !r.done; r = steps.next()) yield
  yield* actors.crewSteps(next)
  // the lock and all in it move to the way in: the same walls, the same light, so nothing on screen changes
  const to = r.value.at.in
  const d = to.map((v, i) => v - gate.at[i]).slice(0, 3)
  gate.place(to)
  cross.walker.p = cross.walker.p.map((v, i) => v + d[i])
  cross.walker.carry = null
  cam.st.target.add(new THREE.Vector3(...d))
  hale.shift(d)
  loadLevel(next.id, r.value)
  arrive()
  // its shaders compile as it is first drawn: a few things a frame, behind the door
  const parts = room.group.children.filter((o) => o.visible)
  for (const o of parts) o.visible = false
  while (parts.length) {
    for (const o of parts.splice(0, 3)) o.visible = true
    yield FRAME
  }
  reflect(room.pano)
  yield FRAME
  let ready = false
  settled().then(() => (ready = true))
  while (!ready) yield FRAME
}

/** The lock is at this room's way in: its north door stands in for the room's own, and the camera may use the doorway. */
function arrive() {
  room.back.visible = false
  cross.statics = openSouth(world.statics, level.bounds.z1)
}

/**
 * Send Defne through the lock: to `next`, or (next null) out into the room already on screen.
 * inside: she is not at the door, so she starts shut in, behind a fade.
 */
function walkOver(next, inside) {
  const target = next ?? level
  let s = null // a press opens the door sooner; it counts once she is shut in, not while she walks there
  const steps = next && nextRoom(next)
  let title = !next || next.chapter !== level.chapter ? "due" : null
  cross = {
    inside,
    view: cam.st,
    dist: cam.st.dist,
    lock: gate,
    walker: { ...bodyView(world.player), vy: 0, grounded: true, look: null },
    focus: null,
    statics: null,
    post: (p) => hale.post(p),
    cameraZ: () => cam.cam.position.z,
    door: () => audio.sfx.door(),
    build() {
      if (!s) {
        s = skippable()
        s.hold(Infinity) // watches the pad
      }
      if (!steps) return true
      const end = performance.now() + 5
      for (;;) {
        const r = steps.next()
        if (r.done) return true
        if (r.value === FRAME || performance.now() > end) return false
      }
    },
    hold() {
      if (director.busy() && !s.skipped) return true // a tap only opens the door: the lines go on as she walks
      if (title === "due") {
        title = "up"
        chapterTitle(target.chapter).then(() => (title = null))
      }
      return !!title
    },
    go() {
      s.done()
      ui.roomCard(null)
    },
    free() {
      const w = cross.walker
      Object.assign(world.player, { p: [...w.p], v: [0, 0, -w.speed], yaw: w.yaw })
      cross.walker = null
      prev = snapshot()
      ui.hud.show(true)
      state.mode = "playing"
    },
    stop: () => s?.done(),
  }
  cross.run = crossing(cross)
  cross.run.next()
  if (inside) cam.st.snap = true
}

/** The lock's part is over, or cut short by a new room: the room's own door is back, and the camera's distance. */
function endCross() {
  gate.root.visible = false
  if (room) room.back.visible = true
  if (!cross) return
  cross.stop()
  cam.st.dist = cross.dist
  hale.post(null)
  cross = null
}

/** The core: the crew stand round its light and say what they have left to say before it goes out. */
function meetCrew() {
  endCross()
  ui.hud.show(false)
  const s = skippable({ story: true })
  s.hold(Infinity) // watches the pad
  director.drop()
  director.play("fin_inside", { once: false })
  cross = {
    view: cam.st,
    dist: cam.st.dist,
    lock: gate,
    still: calm(),
    walker: { ...bodyView(world.player), vy: 0, grounded: true, look: null },
    post: (p) => hale.post(p),
    hold: () => director.busy() && !s.skipped,
    go() {
      s.done()
      ending("release")
    },
    stop: () => s.done(),
  }
  cross.run = farewell(cross)
  cross.run.next()
}

async function exitRoom(id) {
  state.mode = "transition"
  audio.sfx.exit()
  buzz("done")
  const t = roomTicks * TICK
  const was = save.rooms[level.id]?.best
  save.rooms[level.id] = { best: Math.min(t, was ?? Infinity) }
  persist()
  if (id === "release") return meetCrew()
  if (level.id === "fin") return ending(id)
  const here = level.lights ?? []
  ui.roomCard({ name: UI.roomNames[level.id], t, par: level.par, best: was != null && t < was, got: here.filter((l) => gathered.has(l.id)).length, total: here.length })
  endCross()
  ui.hud.show(false)
  const next = LEVELS[LEVELS.indexOf(level) + 1]
  // skipping a room leaves from anywhere, and reduced motion asks for no swinging camera: a fade takes her in
  const zone = world.exits[0].zone
  const away = calm() || !world.player.p.every((v, i) => v > zone.min[i] - 0.4 && v < zone.max[i] + 0.4)
  if (away) {
    ui.fade(true)
    await wait(500)
  }
  ;[gate, lock] = [lock, gate]
  lock.root.visible = false
  if (away) gate.south = 0
  director.drop()
  director.play(`lock_${next.id}`)
  walkOver(next, away)
  ui.fade(false)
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
  await warm()
  if (state.touch) ui.touch.enable()
  else input.lock()
  if (card && id !== "p1") {
    // she walks in from the lock, as she would have from the room before
    gate.place(room.at.in)
    Object.assign(gate, { north: 0, south: 0 })
    gate.root.visible = true
    director.play(`lock_${id}`)
    walkOver(null, true)
    arrive()
    return ui.fade(false)
  }
  if (card) await chapterShot(level.chapter)
  ui.fade(false)
  ui.hud.show(true)
  state.mode = "playing"
}

/** Draw a few frames behind the fade with every figure shown, so shaders compile in the dark and not when the first echo appears. */
let warmFrames = 0
let warmDone = null
const warm = () => new Promise((r) => ((warmFrames = 3), (warmDone = r))).then(settled)
/** The GPU has caught up: WebGPU compiles shaders on its own time, long after it is handed the frame that needs them. */
const settled = () => Promise.race([renderer.backend.device?.queue.onSubmittedWorkDone(), wait(8000)])

/**
 * While a scene plays, any key, click or pad button skips it: hold(ms) waits unless skipped; done() stops listening.
 * On a phone a story scene ends only from its Skip button: hands holding the screen touch it without meaning to.
 */
function skippable({ story = false } = {}) {
  let skipped = false
  let over = false
  const padDown = () => !!navigator.getGamepads?.().some((g) => g?.buttons.some((b) => b.pressed))
  let padWas = padDown() // the press that started the scene doesn't count
  const skip = (e) => {
    if (e.type === "keydown" ? e.repeat : story && state.touch && !e.target.closest?.("#skip button")) return
    skipped = true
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
          if (skipped || over || performance.now() >= end) r()
          else setTimeout(tick, 50)
        }
        tick()
      }),
    done() {
      over = true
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
  const s = skippable({ story: true })
  await s.hold(2200)
  await speak(LINES.intro, s, 2900, 3400)
  s.done()
  await startGame("p1")
}

/* a chapter opens over its first room: the title on a veil while the camera swings round to her */
let cine = null
async function chapterShot(n) {
  cine = { at: clock, yaw: cam.st.yaw, pitch: cam.st.pitch }
  ui.fade(false)
  await chapterTitle(n)
  cam.st.yaw = cine.yaw
  cam.st.pitch = cine.pitch
  cine = null
}
async function chapterTitle(n) {
  const s = skippable()
  ui.card.el.classList.add("soft")
  await ui.card.chapter(n, s.hold)
  s.done()
  ui.card.el.classList.remove("soft")
}

function showTitle() {
  state.mode = "title"
  view3d = "sky"
  skyMode = "title"
  sky.reset()
  ui.fade(false)
  endCross()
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
  if (resumeRoom && save.room !== "p1") items.push({ label: ui.t("continue"), sub: L(UI.roomNames[save.room]), run: () => startGame(save.room) })
  items.push({ label: ui.t("newGame"), run: intro })
  items.push({ label: ui.t("chapters"), run: () => ui.sheet.chapters(roomList(), (id) => startGame(id)) })
  if (gathered.size) items.push({ label: ui.t("lights"), sub: `${gathered.size}/${lightsTotal()}`, run: () => showLights() })
  items.push({ label: ui.t("settings"), run: () => ui.sheet.settings(onSetting, titleMenu) })
  items.push({ label: ui.t("credits"), run: () => ui.sheet.credits() })
  ui.title.menu(items)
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
  if (key === "gfx") applyGfx()
  if (key in ACCESS) applyAccess(state.settings, calm())
  if (key === "hints") hints = hintClock(s.hints)
  persist()
}

/** Take the graphics settings as they now stand. Frame rate and resolution apply at once; anything else rebuilds the room around the running loop. */
function applyGfx() {
  const next = gfxNow()
  const was = gfx
  gfx = next
  Object.assign(state, { gfx, gfxAuto: autoPick }) // the settings sheet shows what is in force
  ui.fps(state.settings.gfx.showFps)
  drs.reset()
  renderer.setPixelRatio(pixelRatio())
  const light = ["fps", "res"]
  if (Object.keys(next).every((k) => light.includes(k) || next[k] === was[k])) return
  const id = level?.id
  disposeRoom()
  quality = next.detail
  renderer.shadowMap.enabled = next.shadows > 0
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
    lights: gathered.size
      ? () =>
          showLights(() => {
            state.mode = "paused"
            pause.again()
          })
      : null,
    quit: () => showTitle(),
    // the assist: move on from a room that will not give (never the finale, where the choice is the story)
    skip: state.settings.skip && level.id !== "fin" && world.exits[0] ? () => exitRoom(world.exits[0].id) : null,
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
  endCross()
  disposeRoom()
  audio.stopScore()
  if (id === "release") {
    view3d = "sky"
    skyMode = "release"
    sky.release(clock)
    audio.swell()
    ui.fade(false)
  }
  const s = skippable({ story: true })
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
     <p class="small mono">${ui.t("lightsFound").replace("{n}", gathered.size).replace("{of}", lightsTotal())}</p>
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
  const k = b.dataset.b
  const up = { jump: () => input.hold("TouchJump", false), restart: () => input.restart(false) }[k]
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault()
    buzz("tap")
    if (k === "restart") return input.restart(true)
    input.press(k)
    if (k === "jump") input.hold("TouchJump", true)
  })
  if (up) for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, up)
}
// a focus ring is for whoever moves by keys or a pad, not for a thumb
addEventListener("keydown", (e) => e.isTrusted && document.documentElement.classList.add("keys")) // Android's back button also arrives as a key, made up below
addEventListener("pointerdown", () => document.documentElement.classList.remove("keys"))
ui.touch.el.querySelector(".pause").addEventListener("click", () => pause())
/** Android's back button (MainActivity asks this first): true when the game used it, false lets the app go to the background. */
let backAt = -Infinity
window.__loopbackBack = () => {
  if (ui.sheet.isOpen()) ui.sheet.close() // the pause sheet resumes, settings go back to pause
  else if (state.mode === "playing") {
    // some phones (Xiaomi) take a thumb at the screen's edge as "back" whatever the app asks: one lights up the pause button, two in a row pause
    if (performance.now() - backAt < 2000) return pause(), true
    backAt = performance.now()
    ui.touch.nudge()
  } else if (state.mode === "ending") ui.card.el.querySelector("[data-a=again]")?.click()
  else if (state.mode === "title") return false
  else dispatchEvent(new KeyboardEvent("keydown", { code: "Escape", key: "Escape" })) // a scene: skip it
  return true
}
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
  renderer.setPixelRatio(pixelRatio()) // turning the phone changes the height the detail aims at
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
  audio.suspend(document.hidden) // the app went to the background: no sound from a pocket
})

/* ---------- render setup ---------- */
let view3d = "sky"
let skyMode = "title"
let introAt = 0
function rebuildPost() {
  postGame?.dispose()
  postSky?.dispose()
  postGame = makePost(renderer, scene, cam.cam, gfx)
  postSky = makePost(renderer, sky.scene, sky.camera, gfx, { reflect: false, occlude: false })
}

/* menus with a gamepad: the d-pad moves between buttons, A presses one, Start closes a sheet */
function padMenu(inp) {
  if (inp.padStart && ui.sheet.isOpen()) return ui.sheet.close()
  if (!inp.nav && !inp.padA) return
  document.documentElement.classList.add("keys")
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
const fps = { t: 0, n: 0, low: 0, skip: true, shown: 0, ms: 0, frames: 0, draws: 0 }

let lookedAt = -Infinity // when the player last turned the camera
let shellPlaying = null
function frame(now) {
  requestAnimationFrame(frame)
  // a frame cap below the screen's rate skips draws; 3 ms of slack so a 60 cap on a 60 Hz screen never skips
  if (gfx.fps && now - last < 1000 / gfx.fps - 3) return
  const ms = now - last
  const dt = Math.min(0.1, Math.max(0, ms / 1000))
  last = now
  if (state.mode === "playing" && drs.frame(ms, 1000 / (gfx.fps || 60), dt)) renderer.setPixelRatio(pixelRatio())
  if (state.settings.gfx.showFps) showFps(ms, dt)
  clock += dt
  const playing = state.mode === "playing"
  if (playing !== shellPlaying) window.LoopbackShell?.playing((shellPlaying = playing)) // the Android shell (MainActivity) keeps edge swipes for the stick while she walks
  const inp = input.frame()

  if (state.mode === "playing") {
    cam.st.yaw -= inp.lookX
    cam.st.pitch = Math.max(-0.3, Math.min(1.15, cam.st.pitch + inp.lookY))
    if (inp.lookX || inp.lookY) lookedAt = clock
    if (inp.zoom) cam.st.dist = Math.max(2.4, Math.min(7, cam.st.dist + inp.zoom * 0.5))
    if (clock < ignoreActUntil) inp.act = false
    for (const k of ["jump", "act", "take", "restart", "clear"]) if (inp[k]) pending[k] = true
    const [x, z] = cam.toWorld(inp.mx, inp.my)
    // on touch the camera swings in behind you as you walk, a second after you last turned it yourself
    if (state.touch && state.settings.autoCam && clock - lookedAt > 1) cam.st.yaw = follow(cam.st.yaw, [inp.mx, inp.my], [x, z], dt)
    acc += dt * state.settings.speed // the assist slows the station, not the story or the music
    let steps = 0
    while (acc >= TICK && steps < 8 && state.mode === "playing") {
      prev = snapshot()
      const ev = stepWorld(world, { x, z, jumpHeld: inp.jumpHeld, ...pending })
      roomTicks++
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
    if (cross?.run.next(dt).done) endCross()
    if (blend) {
      blend.k = Math.min(1, blend.k + dt / 1.2)
      setLook(blend.from, blend.to, blend.k)
      if (blend.k === 1) blend = null
    }
    const v = view(state.mode === "playing" ? acc / TICK : 1)
    if (cross?.walker) v.player.look &&= gaze.fromArray(v.player.look)
    else attend(v.player)
    actors.update(v, dt, clock, warmFrames > 0)
    paths.update(world)
    kitTime.value = clock
    room.update(liveView(v), dt, clock)
    lock.update(cues())
    if (gate.root.visible) gate.update(cues())
    const focus = v.proj ?? v.player
    if (cross && !cross.walker) cross.focus = focus.p
    if (cine) {
      // swing in from high and to the side, settling where play begins
      const k = Math.min(1, (clock - cine.at) / 2.8)
      const e = 1 - (1 - k) ** 3
      cam.st.yaw = cine.yaw + 1.2 * (1 - e)
      cam.st.pitch = cine.pitch + 0.4 * (1 - e)
    }
    const boxes = [...(cross?.statics ?? world.statics), ...world.doors.map((d) => d.box), ...world.lifts.map((l) => l.box), ...(cross ? lockBoxes(gate) : [])]
    cam.update(cross?.focus ?? focus.p, dt, boxes)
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
  const soft = calm() ? 0.35 : 1 // reduced motion keeps the cue, not the full tear and flash
  grade.uRewind.value = fx.rewind * soft
  grade.uHit.value = fx.hit * soft
  ;(view3d === "game" && world && room ? postGame : postSky).render()
  fps.draws = renderer.info.render.drawCalls // three resets the counters in its own frame callback
  if (warmFrames && !--warmFrames) warmDone()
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
    plateLoad: world.plates.map((p) => p.n), // bodies on each plate: a heavy one lights a symbol per body
    lights: world.lights.map((l) => l.got),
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
    if (!calm()) cam.st.dipV += Math.max(-1.2, airVy * 0.14)
    if (airVy < -7) buzz("thud") // a real drop, not every hop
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

/**
 * Auto graphics: once dynamic resolution has done what it can and frames still miss the cap, first trade
 * 60 fps for a steady 30, then step the preset down (two when far below) rather than judder.
 */
function monitor(dt) {
  if (state.settings.gfx.preset !== "auto" || pinned) return
  fps.t += dt
  fps.n++
  if (fps.t < 2) return
  const avg = fps.n / fps.t
  fps.t = fps.n = 0
  if (fps.skip) return void (fps.skip = false)
  const target = gfx.fps || 60
  fps.low = avg < target * 0.85 && drs.settled ? fps.low + 1 : 0
  if (fps.low < 2) return
  fps.low = 0
  if (target > 30) autoFps = 30
  else {
    const i = PRESET_ORDER.indexOf(autoPick)
    if (i === 0) return
    autoPick = PRESET_ORDER[Math.max(0, i - (avg < target / 2 ? 2 : 1))]
  }
  applyGfx()
}

function showFps(ms, dt) {
  fps.ms += ms
  fps.frames++
  fps.shown += dt
  if (fps.shown < 0.5) return
  const c = renderer.domElement
  ui.fps(true, `${Math.round((fps.frames / fps.shown))} fps · ${(fps.ms / fps.frames).toFixed(1)} ms · ${c.width}×${c.height} · ${fps.draws} draws`)
  fps.ms = fps.frames = fps.shown = 0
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
  autoPick = autoPreset(gpuName(), state.touch)
  gfx = gfxNow()
  Object.assign(state, { gfx, gfxAuto: autoPick })
  quality = gfx.detail
  ui.fps(state.settings.gfx.showFps)
  applyAccess(state.settings, calm())
  reduceMotion.addEventListener("change", () => applyAccess(state.settings, calm()))
  renderer.setPixelRatio(pixelRatio())
  renderer.setSize(innerWidth, innerHeight, false)
  renderer.shadowMap.enabled = gfx.shadows > 0
  pmrem = new THREE.PMREMGenerator(renderer)
  reflect(new Float32Array(PANO[0] * PANO[1] * 4)) // the first room fills it in; materials compile the same either way
  scene.environmentIntensity = 1.4
  const { grime } = surfaces(quality)
  ui.loading.set(0.55)
  await wait(30)
  rig = makeLights(scene)
  lock = makeLock(grime.map)
  gate = makeLock(grime.map)
  scene.add(lock.root, gate.root)
  gate.root.visible = false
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
  await settled()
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
  step: stepWorld, // drive the world from the console with the test bot's commands
  drs, // pin the resolution for store captures: drs.frame = () => false
  scene,
  renderer,
  cam,
  get actors() {
    return actors
  },
}
