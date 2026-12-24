// All sound is synthesised live: a reverb built from noise, pads and bells for the score,
// filtered noise and oscillators for every effect. Nothing is loaded.

let ctx = null
let master, musicBus, sfxBus, verb, verbSend, comp
let music = null
const settings = { volume: 0.8, music: 0.7 }

export function initAudio() {
  if (ctx) return ctx.resume()
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -14
  comp.ratio.value = 3
  master = ctx.createGain()
  master.gain.value = settings.volume
  master.connect(comp).connect(ctx.destination)
  musicBus = ctx.createGain()
  musicBus.gain.value = settings.music * 0.55
  musicBus.connect(master)
  sfxBus = ctx.createGain()
  sfxBus.connect(master)
  verb = ctx.createConvolver()
  verb.buffer = impulse(3.2, 2.4)
  verbSend = ctx.createGain()
  verbSend.gain.value = 0.9
  verbSend.connect(verb).connect(master)
  return ctx.resume()
}

/** Silence everything while the app is in the background, and pick up where it left off. */
export function suspend(on) {
  if (ctx) on ? ctx.suspend() : ctx.resume()
}

export function setVolume(v, m) {
  settings.volume = v
  settings.music = m
  if (!ctx) return
  master.gain.setTargetAtTime(v, ctx.currentTime, 0.05)
  musicBus.gain.setTargetAtTime(m * 0.55, ctx.currentTime, 0.05)
}

function impulse(sec, decay) {
  const n = Math.floor(ctx.sampleRate * sec)
  const b = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay)
  }
  return b
}

let noiseBuf = null
function noise() {
  if (noiseBuf) return noiseBuf
  const n = ctx.sampleRate * 2
  noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  return noiseBuf
}

/** A one-shot voice: osc/noise → filter → gain envelope → out (+ reverb send). */
function voice({ type = "sine", freq = 440, freqEnd, dur = 0.2, vol = 0.3, attack = 0.005, filter, q = 1, filterEnd, wet = 0.2, at = 0, out = sfxBus, detune = 0, pan }) {
  if (!ctx) return
  const t = ctx.currentTime + at
  const src =
    type === "noise"
      ? Object.assign(ctx.createBufferSource(), { buffer: noise(), loop: true })
      : Object.assign(ctx.createOscillator(), { type })
  if (type !== "noise") {
    src.frequency.setValueAtTime(freq, t)
    if (freqEnd) src.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur)
    src.detune.value = detune
  }
  let node = src
  if (filter) {
    const f = ctx.createBiquadFilter()
    f.type = filter.type ?? "lowpass"
    f.frequency.setValueAtTime(filter.freq, t)
    if (filterEnd) f.frequency.exponentialRampToValueAtTime(Math.max(20, filterEnd), t + dur)
    f.Q.value = q
    node.connect(f)
    node = f
  }
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  node.connect(g)
  let last = g
  if (pan !== undefined && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    g.connect(p)
    last = p
  }
  last.connect(out)
  if (wet) {
    const s = ctx.createGain()
    s.gain.value = wet
    last.connect(s).connect(verbSend)
  }
  src.start(t)
  src.stop(t + dur + 0.05)
}

/* ---------- effects ---------- */
export const sfx = {
  step(surface = 0) {
    voice({ type: "noise", dur: 0.09, vol: 0.09 + Math.random() * 0.04, filter: { type: "bandpass", freq: 900 + surface * 600 + Math.random() * 400 }, q: 1.4, wet: 0.12 })
    voice({ type: "sine", freq: 90 + Math.random() * 20, freqEnd: 50, dur: 0.07, vol: 0.12, wet: 0.05 })
  },
  jump() {
    voice({ type: "noise", dur: 0.22, vol: 0.06, filter: { type: "bandpass", freq: 600 }, filterEnd: 2200, q: 0.8, wet: 0.15 })
  },
  land() {
    voice({ type: "sine", freq: 120, freqEnd: 40, dur: 0.18, vol: 0.28, wet: 0.1 })
    voice({ type: "noise", dur: 0.12, vol: 0.12, filter: { freq: 700 }, wet: 0.15 })
  },
  plate(down) {
    voice({ type: "square", freq: down ? 180 : 140, freqEnd: down ? 120 : 90, dur: 0.08, vol: 0.08, filter: { freq: 1200 }, wet: 0.2 })
    voice({ type: "sine", freq: down ? 660 : 440, dur: 0.35, vol: 0.06, attack: 0.01, wet: 0.5, at: 0.02 })
  },
  // a cell: a hum that rises as it comes up into the hands or locks into a socket, falls as it goes down
  cell(kind) {
    const up = kind !== "drop"
    voice({ type: "sine", freq: up ? 220 : 330, freqEnd: up ? 330 : 165, dur: 0.22, vol: 0.07, attack: 0.01, wet: 0.3 })
    voice({ type: "noise", dur: 0.06, vol: 0.05, filter: { type: "bandpass", freq: up ? 2400 : 900 }, wet: 0.15 })
    if (kind === "seat") {
      voice({ type: "square", freq: 110, freqEnd: 70, dur: 0.1, vol: 0.08, filter: { freq: 900 }, at: 0.08, wet: 0.25 })
      voice({ type: "sine", freq: 880, dur: 0.5, vol: 0.05, attack: 0.02, at: 0.12, wet: 0.5 })
    }
  },
  door() {
    voice({ type: "sawtooth", freq: 70, freqEnd: 110, dur: 0.7, vol: 0.06, filter: { freq: 500 }, wet: 0.35 })
    voice({ type: "noise", dur: 0.6, vol: 0.05, filter: { type: "bandpass", freq: 300 }, wet: 0.3 })
    voice({ type: "sine", freq: 55, freqEnd: 35, dur: 0.3, vol: 0.25, at: 0.62, wet: 0.3 })
  },
  takeStart() {
    for (let i = 0; i < 5; i++) voice({ type: "sine", freq: 440 * Math.pow(1.5, i / 2), dur: 0.9, vol: 0.05, attack: 0.05, at: i * 0.05, wet: 0.7 })
    voice({ type: "noise", dur: 0.8, vol: 0.05, filter: { type: "highpass", freq: 2000 }, filterEnd: 8000, wet: 0.6 })
  },
  rewind(strong = false) {
    voice({ type: "sawtooth", freq: strong ? 900 : 700, freqEnd: 60, dur: strong ? 0.7 : 0.5, vol: 0.07, filter: { freq: 2400 }, filterEnd: 300, q: 4, wet: 0.4 })
    voice({ type: "noise", dur: strong ? 0.7 : 0.45, vol: 0.06, filter: { type: "bandpass", freq: 4000 }, filterEnd: 400, q: 2, wet: 0.4 })
  },
  takeEnd() {
    this.rewind()
    voice({ type: "triangle", freq: 880, dur: 1.2, vol: 0.05, at: 0.35, wet: 0.8 })
    voice({ type: "triangle", freq: 1318, dur: 1.2, vol: 0.035, at: 0.42, wet: 0.8 })
  },
  death(cause) {
    if (cause === "laser") voice({ type: "sawtooth", freq: 1400, freqEnd: 90, dur: 0.45, vol: 0.12, filter: { freq: 5000 }, filterEnd: 600, wet: 0.3 })
    if (cause === "drone") voice({ type: "square", freq: 1000, dur: 0.3, vol: 0.06, filter: { freq: 3000 }, wet: 0.3 })
    voice({ type: "sine", freq: 60, freqEnd: 30, dur: 0.8, vol: 0.3, wet: 0.4 })
    this.rewind(true)
  },
  paradox() {
    for (let i = 0; i < 6; i++) voice({ type: "square", freq: 200 + Math.random() * 1800, dur: 0.05, vol: 0.05, at: i * 0.04, filter: { freq: 3000 }, wet: 0.3 })
  },
  derez() {
    voice({ type: "noise", dur: 0.6, vol: 0.09, filter: { type: "bandpass", freq: 2500 }, filterEnd: 300, q: 3, wet: 0.5 })
    this.paradox()
  },
  scan() {
    voice({ type: "sine", freq: 1200, dur: 0.12, vol: 0.05, wet: 0.4 })
    voice({ type: "sine", freq: 1600, dur: 0.12, vol: 0.05, at: 0.14, wet: 0.4 })
  },
  alert() {
    voice({ type: "square", freq: 880, dur: 0.12, vol: 0.06, filter: { freq: 2500 }, wet: 0.3 })
    voice({ type: "square", freq: 660, dur: 0.12, vol: 0.06, at: 0.14, filter: { freq: 2500 }, wet: 0.3 })
  },
  log() {
    voice({ type: "sine", freq: 988, dur: 0.12, vol: 0.06, wet: 0.3 })
    voice({ type: "sine", freq: 1480, dur: 0.18, vol: 0.05, at: 0.07, wet: 0.4 })
  },
  speak(who) {
    const f = who === "H" ? 740 : who === "D" ? 520 : 400
    voice({ type: "sine", freq: f, dur: 0.25, vol: 0.035, attack: 0.02, wet: 0.6 })
    voice({ type: "sine", freq: f * 1.5, dur: 0.3, vol: 0.02, attack: 0.02, at: 0.06, wet: 0.6 })
  },
  ui() {
    voice({ type: "sine", freq: 1320, dur: 0.06, vol: 0.04, wet: 0.1 })
  },
  hover() {
    voice({ type: "sine", freq: 2200, dur: 0.03, vol: 0.015, wet: 0 })
  },
  exit() {
    for (let i = 0; i < 4; i++) voice({ type: "triangle", freq: [523, 659, 784, 1046][i], dur: 1.4, vol: 0.05, attack: 0.02, at: i * 0.09, wet: 0.8 })
  },
  // a crew light: a slow chord breathing upward, very wet. Someone remembered
  light() {
    for (const [i, f] of [587, 740, 880, 1175].entries()) voice({ type: "sine", freq: f, dur: 2.2, vol: 0.045, attack: 0.08, at: i * 0.12, wet: 0.9 })
    voice({ type: "noise", dur: 1.6, vol: 0.02, attack: 0.3, filter: { type: "highpass", freq: 5000 }, wet: 0.8 })
  },
  noPort() {
    voice({ type: "square", freq: 220, dur: 0.12, vol: 0.05, filter: { freq: 900 }, wet: 0.2 })
  },
}

/* ---------- loops: positional hums ---------- */
/** A continuous source placed in 3D (laser curtains, drones, the port). Returns { set(x,y,z,gain), stop() }. */
export function hum({ freq = 80, type = "sawtooth", filter = 400, vol = 0.05, wobble = 0 }) {
  if (!ctx) return { set() {}, stop() {} }
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.value = freq
  const o2 = ctx.createOscillator()
  o2.type = type
  o2.frequency.value = freq * 1.007
  const f = ctx.createBiquadFilter()
  f.frequency.value = filter
  const g = ctx.createGain()
  g.gain.value = 0
  const p = ctx.createPanner()
  p.panningModel = "HRTF"
  p.distanceModel = "inverse"
  p.refDistance = 1.5
  p.rolloffFactor = 1.4
  o.connect(f)
  o2.connect(f)
  f.connect(g).connect(p).connect(sfxBus)
  const send = ctx.createGain()
  send.gain.value = 0.25
  p.connect(send).connect(verbSend)
  if (wobble) {
    const l = ctx.createOscillator()
    l.frequency.value = wobble
    const lg = ctx.createGain()
    lg.gain.value = filter * 0.4
    l.connect(lg).connect(f.frequency)
    l.start()
  }
  o.start()
  o2.start()
  return {
    set(x, y, z, on = 1) {
      const t = ctx.currentTime
      p.positionX.setTargetAtTime(x, t, 0.05)
      p.positionY.setTargetAtTime(y, t, 0.05)
      p.positionZ.setTargetAtTime(z, t, 0.05)
      g.gain.setTargetAtTime(vol * on, t, 0.08)
    },
    pitch(k) {
      o.frequency.setTargetAtTime(freq * k, ctx.currentTime, 0.1)
      o2.frequency.setTargetAtTime(freq * 1.007 * k, ctx.currentTime, 0.1)
    },
    stop() {
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
      setTimeout(() => {
        o.stop()
        o2.stop()
      }, 300)
    },
  }
}

export function setListener(pos, fwd) {
  if (!ctx) return
  const l = ctx.listener
  const t = ctx.currentTime
  if (l.positionX) {
    l.positionX.setTargetAtTime(pos.x, t, 0.03)
    l.positionY.setTargetAtTime(pos.y, t, 0.03)
    l.positionZ.setTargetAtTime(pos.z, t, 0.03)
    l.forwardX.setTargetAtTime(fwd.x, t, 0.03)
    l.forwardY.setTargetAtTime(fwd.y, t, 0.03)
    l.forwardZ.setTargetAtTime(fwd.z, t, 0.03)
    l.upX.value = 0
    l.upY.value = 1
    l.upZ.value = 0
  } else {
    l.setPosition(pos.x, pos.y, pos.z)
    l.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0)
  }
}

/* ---------- score ---------- */
// Each chapter: a root, a scale (semitones), chord degrees and a colour.
const SCORES = [
  { root: 50, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -2, 2, 5]], bell: [0, 3, 7, 10, 14], bar: 7, cutoff: 900, pulse: 0 },
  { root: 52, chords: [[0, 4, 7, 11], [-3, 0, 4, 9], [-7, -3, 0, 4], [-5, -1, 2, 7]], bell: [0, 4, 7, 11, 14], bar: 6.5, cutoff: 1300, pulse: 0 },
  { root: 49, chords: [[0, 3, 7], [1, 5, 8], [-2, 2, 5], [0, 3, 8]], bell: [0, 3, 7, 8, 12], bar: 5.5, cutoff: 1100, pulse: 1 },
  { root: 47, chords: [[0, 3, 7, 10], [-2, 2, 5, 9], [-4, 0, 3, 7], [-5, -1, 2, 7]], bell: [0, 3, 5, 7, 10], bar: 7.5, cutoff: 800, pulse: 0 },
  { root: 45, chords: [[0, 4, 7, 11, 14], [-3, 0, 4, 7, 11], [-5, -1, 2, 7, 11], [-7, -3, 0, 4, 9]], bell: [0, 4, 7, 11, 14, 16], bar: 8, cutoff: 1500, pulse: 0 },
  // title
  { root: 45, chords: [[0, 7, 12, 16], [-3, 4, 9, 12], [-5, 2, 7, 11], [-7, 0, 5, 9]], bell: [0, 4, 7, 11, 12, 14], bar: 9, cutoff: 1100, pulse: 0 },
]
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12)

/** Start (or crossfade to) the score for a chapter. 5 = title. */
export function playScore(n) {
  if (!ctx) return
  if (music && music.n === n) return
  stopScore()
  const sc = SCORES[n] ?? SCORES[0]
  const bus = ctx.createGain()
  bus.gain.value = 0
  bus.gain.setTargetAtTime(1, ctx.currentTime, 2)
  bus.connect(musicBus)
  const wet = ctx.createGain()
  wet.gain.value = 0.8
  bus.connect(wet).connect(verbSend)
  const filt = ctx.createBiquadFilter()
  filt.frequency.value = sc.cutoff
  filt.Q.value = 0.7
  filt.connect(bus)
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 0.07
  const lg = ctx.createGain()
  lg.gain.value = sc.cutoff * 0.35
  lfo.connect(lg).connect(filt.frequency)
  lfo.start()
  // sub drone
  const sub = ctx.createOscillator()
  sub.type = "sine"
  sub.frequency.value = mtof(sc.root - 24)
  const sg = ctx.createGain()
  sg.gain.value = 0.18
  sub.connect(sg).connect(bus)
  sub.start()
  // tension layer: a pulse that rises with danger
  const pulseG = ctx.createGain()
  pulseG.gain.value = 0
  pulseG.connect(bus)

  const st = { n, bus, filt, lfo, sub, pulseG, bar: 0, timer: null, tension: 0, stopped: false }
  const pad = (notes, t, dur) => {
    for (const m of notes) {
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator()
        o.type = "sawtooth"
        o.frequency.value = mtof(sc.root + m)
        o.detune.value = det
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.022, t + dur * 0.35)
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.05)
        o.connect(g).connect(filt)
        o.start(t)
        o.stop(t + dur * 1.1)
      }
    }
  }
  const bell = (m, t) => {
    const f = mtof(sc.root + 24 + m)
    const car = ctx.createOscillator()
    const mod = ctx.createOscillator()
    const mg = ctx.createGain()
    car.frequency.value = f
    mod.frequency.value = f * 3.5
    mg.gain.setValueAtTime(f * 1.4, t)
    mg.gain.exponentialRampToValueAtTime(1, t + 2.5)
    mod.connect(mg).connect(car.frequency)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5)
    car.connect(g).connect(bus)
    const s = ctx.createGain()
    s.gain.value = 1.2
    g.connect(s).connect(verbSend)
    car.start(t)
    mod.start(t)
    car.stop(t + 3.6)
    mod.stop(t + 3.6)
  }
  const tick = (t, dur, bar) => {
    for (let i = 0; i < Math.round(dur * 4); i++) {
      const tt = t + i * 0.25
      const k = (1 + Math.sin(i * 1.7)) / 2
      const o = ctx.createOscillator()
      o.type = "square"
      o.frequency.value = mtof(sc.root - 12 + (i % 8 === 6 ? 7 : 0))
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, tt)
      g.gain.exponentialRampToValueAtTime(0.03 * (0.6 + 0.4 * k), tt + 0.005)
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.18)
      const f = ctx.createBiquadFilter()
      f.frequency.value = 600 + bar * 40
      o.connect(f).connect(g).connect(pulseG)
      o.start(tt)
      o.stop(tt + 0.2)
    }
  }
  const schedule = () => {
    if (st.stopped) return
    const t = ctx.currentTime + 0.1
    const ch = sc.chords[st.bar % sc.chords.length]
    pad(ch, t, sc.bar)
    const nb = 2 + ((st.bar * 7) % 3)
    for (let i = 0; i < nb; i++) bell(sc.bell[(st.bar * 3 + i * 2) % sc.bell.length], t + 0.6 + i * (sc.bar / nb) + Math.random() * 0.3)
    tick(t, sc.bar, st.bar)
    st.bar++
    st.timer = setTimeout(schedule, sc.bar * 1000 - 50)
  }
  schedule()
  music = st
}

/** 0..1: how tense the room is right now (recording, drones scanning). */
export function setTension(k) {
  if (!music || !ctx) return
  const base = SCORES[music.n]?.pulse ?? 0
  music.pulseG.gain.setTargetAtTime(Math.min(1, base * 0.4 + k), ctx.currentTime, 0.6)
}

export function stopScore() {
  if (!music) return
  const m = music
  m.stopped = true
  clearTimeout(m.timer)
  m.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.8)
  setTimeout(() => {
    m.lfo.stop()
    m.sub.stop()
    m.bus.disconnect()
  }, 4000)
  music = null
}

/** A long swell for endings. */
export function swell() {
  if (!ctx) return
  const t = ctx.currentTime
  for (const m of [45, 52, 57, 61, 64, 69, 76]) {
    const o = ctx.createOscillator()
    o.type = "triangle"
    o.frequency.value = mtof(m)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.035, t + 4)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 12)
    o.connect(g).connect(musicBus)
    const s = ctx.createGain()
    s.gain.value = 1
    g.connect(s).connect(verbSend)
    o.start(t)
    o.stop(t + 12.5)
  }
}
