// The DOM layer: title, HUD, subtitles, prompts, logs, menus, cards, touch controls.
import { sfx } from "../audio/audio.js"
import { native } from "../haptics.js"
import { CHAPTERS, CREW, SPEAKERS, UI } from "../story/text.js"

const ICONS = {
  chevron: "m9 18 6-6-6-6",
  back: "m15 18-6-6 6-6",
  x: "M18 6 6 18M6 6l12 12",
  pause: "M8 5v14M16 5v14",
  // touch pad: interact (a reticle), take (record), restart the loop (a rewind arrow), jump
  act: "M12 3v3M12 18v3M3 12h3M18 12h3M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0",
  take: "M19 12a7 7 0 1 1-14 0a7 7 0 1 1 14 0M14.5 12a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0",
  restart: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4",
  jump: "M12 19V5M5 12l7-7 7 7",
}
const KEYS = { act: "E", take: "R", restart: "Q", jump: "Space" }
export const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[k]}"/></svg>`

const $ = (sel, root = document) => root.querySelector(sel)
const el = (html) => {
  const t = document.createElement("template")
  t.innerHTML = html.trim()
  return t.content.firstElementChild
}

export function makeUI(state) {
  const t = (k) => (UI[k] ? UI[k][state.lang] : k)
  const L = (o) => o[state.lang]
  /** A control as the player has it in hand: the pad's button on a phone, the key on a keyboard. */
  const chip = (k) => `<span class="key" role="img" aria-label="${t(`ctl${k[0].toUpperCase()}${k.slice(1)}`)}">${state.touch ? icon(k) : KEYS[k]}</span>`
  const root = document.body

  /* ---------- loading ---------- */
  const loading = el(`<div id="loading" class="layer"><div class="box"><div class="word mono">LOOPBACK</div><div class="bar"><i></i></div><div class="note" data-t="loading"></div></div></div>`)
  root.append(loading)

  /* ---------- title ---------- */
  const title = el(`
    <div id="title" class="layer out">
      <div class="scrim"></div>
      <div class="col">
        <h1>LOOP<span>BACK</span></h1>
        <p class="tag" data-t="tagline"></p>
        <nav class="menu" aria-label="Main menu"></nav>
      </div>
      <div class="foot"><a class="link" data-arcade href="/desktop?app=arcade">${icon("back")}<span data-t="backArcade"></span></a></div>
      <div class="hint mono"></div>
    </div>`)
  root.append(title)

  /* ---------- HUD ---------- */
  const hud = el(`
    <div id="hud" class="layer off">
      <div class="where mono"><span class="ch"></span><b class="rm"></b></div>
      <div class="tl mono"><div class="head"><span class="lbl"></span><span class="time"></span></div><div class="lane"><div class="rows"></div><i class="ph"></i></div></div>
      <div class="rec mono" role="status"><span class="dot"></span><span class="lbl"></span><span class="track"><i></i></span><span class="time"></span></div>
      <div class="hold mono"><span data-t="clearHint"></span><div class="track"><i></i></div></div>
      <div class="prompt"><span class="key"></span><span class="txt"></span></div>
    </div>`)
  // subtitles sit above every fade and card, so endings can speak over black
  const subsLayer = el(`<div id="subs" class="layer"><div class="subs" aria-live="polite"></div></div>`)
  root.append(hud, subsLayer)

  // a gathered crew light speaks at the top, clear of the subtitles at the bottom
  const memLayer = el(`<div id="memory" class="layer" aria-live="polite"></div>`)
  const clearLayer = el(`<div id="clear" class="layer" aria-live="polite"></div>`)
  root.append(memLayer, clearLayer)

  const fpsBox = el(`<div id="fps" class="mono hidden" aria-hidden="true"></div>`)
  root.append(fpsBox)
  const fade = el(`<div id="fade" class="layer"></div>`)
  const skip = el(`<div id="skip" class="layer off" ><button type="button" tabindex="-1"></button></div>`)
  const card = el(`<div id="card" class="layer"><div class="inner"></div></div>`)
  root.append(fade, card, skip)

  /* ---------- touch ---------- */
  const touch = el(`
    <div id="touch" class="layer hidden">
      <div class="stick" aria-hidden="true"><i></i></div>
      <button class="iconbtn pause" data-aria="ctlPause">${icon("pause")}</button>
      <div class="pad">
        <button data-b="take" data-aria="ctlTake">${icon("take")}</button>
        <button data-b="act" data-aria="ctlAct">${icon("act")}</button>
        <button data-b="restart" data-aria="ctlRestart">${icon("restart")}</button>
        <button data-b="jump" class="big" data-aria="ctlJump">${icon("jump")}</button>
      </div>
    </div>`)
  root.append(touch)
  let nudged = 0

  function refresh() {
    document.documentElement.lang = state.lang
    for (const n of document.querySelectorAll("[data-t]")) n.textContent = t(n.dataset.t)
    for (const n of document.querySelectorAll("[data-aria]")) n.setAttribute("aria-label", t(n.dataset.aria))
    $(".hint", title).innerHTML = controlsInline()
  }
  const controlsInline = () =>
    `<span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> ${t("ctlMove")}<br>` +
    `<span class="key">R</span> ${t("ctlTake")} · <span class="key">Q</span> ${t("restartHint")}<br>` +
    `<span class="key">Space</span> ${t("ctlJump")} · <span class="key">E</span> ${t("ctlAct")}`

  function controlsGrid() {
    if (state.touch) {
      const side = t(state.settings.lefty ? "ctlMoveRight" : "ctlMoveLeft")
      const look = t(state.settings.lefty ? "ctlLookLeft" : "ctlLookRight")
      return `<p class="note">${side} ${look}</p><div class="controls pads">${["act", "take", "restart", "jump"].map((k) => `${chip(k)}<span>${t(`ctl${k[0].toUpperCase()}${k.slice(1)}`)}</span>`).join("")}</div>`
    }
    const rows = [
      [["W", "A", "S", "D"], "ctlMove"],
      [["Mouse"], "ctlLook"],
      [["Space"], "ctlJump"],
      [["E"], "ctlAct"],
      [["R"], "ctlTake"],
      [["Q"], "ctlRestart"],
      [["Esc"], "ctlPause"],
    ]
    return `<div class="controls">${rows.map(([k, l]) => `<span class="keys">${k.map((x) => `<span class="key">${x}</span>`).join("")}</span><span>${t(l)}</span>`).join("")}</div>`
  }

  /* ---------- menus ---------- */
  function menu(items) {
    const nav = $(".menu", title)
    nav.innerHTML = ""
    for (const it of items) {
      const b = el(`<button type="button">${icon("chevron")}<span>${it.label}</span>${it.sub ? `<span class="resume-at">${it.sub}</span>` : ""}</button>`)
      b.disabled = !!it.disabled
      b.addEventListener("click", () => {
        sfx.ui()
        it.run()
      })
      b.addEventListener("pointerenter", () => sfx.hover())
      nav.append(b)
    }
    nav.querySelector("button:not([disabled])")?.focus({ preventScroll: true })
  }

  let openSheet = null
  function sheet(html, { cls = "", onClose } = {}) {
    closeSheet()
    const back = document.activeElement
    const s = el(`<div class="sheet ${cls}" role="dialog" aria-modal="true"><div class="panel">${html}</div></div>`)
    s.addEventListener("pointerdown", (e) => e.target === s && closeSheet())
    root.append(s)
    openSheet = { s, onClose, back }
    s.querySelector("button, input")?.focus({ preventScroll: true })
    return s
  }
  function closeSheet() {
    if (!openSheet) return false
    const { s, onClose, back } = openSheet
    openSheet = null
    s.remove()
    onClose?.()
    if (back?.isConnected) back.focus({ preventScroll: true })
    return true
  }

  /* ---------- settings: tabs down the side, one panel of rows ---------- */
  let settingsTab = "graphics"
  function settingsSheet(onChange, onClose) {
    const q = state.settings
    const seg = (key, opts, cur) =>
      `<div class="seg" role="group" data-key="${key}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join("")}</div>`
    const row = (label, ctl, id) => `<div class="row"><label${id ? ` for="${id}"` : ""}>${label}</label>${ctl}</div>`
    const onOff = (key, cur) => seg(key, [[false, t("off")], [true, t("on")]], cur)
    const range = (id, key, min, max, step, cur) => `<input id="${id}" data-key="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${cur}">`
    const TABS = {
      graphics: () => {
        const G = q.gfx
        const f = state.gfx // what is in force, preset or not
        return [
          `<div class="row stack">${seg("gfx.preset", [["auto", t("qAuto")], ["battery", t("pBattery")], ["balanced", t("pBalanced")], ["quality", t("pQuality")], ["ultra", t("qUltra")], ["custom", t("pCustom")]], G.preset)}<p class="note">${t("presetNote")[G.preset === "auto" ? state.gfxAuto : G.preset]}</p></div>`,
          row(t("resolution"), `<span class="val mono">${Math.round(f.res * 100)}%</span>${range("s-res", "gfx.res", 0.5, 1, 0.05, f.res)}`, "s-res"),
          row(t("frameRate"), seg("gfx.fps", [[30, "30"], [60, "60"], [0, t("fpsMax")]], f.fps)),
          row(t("shadows"), seg("gfx.shadows", [[0, t("off")], [1, t("shChars")], [2, t("shAll")]], f.shadows)),
          row(t("bloom"), onOff("gfx.bloom", f.bloom)),
          row(t("ao"), onOff("gfx.ao", f.ao)),
          row(t("reflections"), onOff("gfx.ssr", f.ssr)),
          row(t("aa"), seg("gfx.aa", [[0, t("off")], [1, "FXAA"], [2, "TAA"]], f.aa)),
          row(t("detail"), seg("gfx.detail", [["low", t("qLow")], ["medium", t("qMedium")], ["high", t("qHigh")], ["ultra", t("qUltra")]], f.detail)),
          row(t("showFps"), onOff("gfx.showFps", G.showFps)),
        ].join("")
      },
      sound: () => [row(t("volume"), range("s-vol", "volume", 0, 1, 0.05, q.volume), "s-vol"), row(t("music"), range("s-mus", "music", 0, 1, 0.05, q.music), "s-mus")].join(""),
      controls: () =>
        [
          row(t("sensitivity"), range("s-sens", "sens", 0.3, 2.5, 0.05, q.sens), "s-sens"),
          row(t("invertY"), onOff("invertY", q.invertY)),
          ...(state.touch
            ? [
                row(t("autoCam"), onOff("autoCam", q.autoCam)),
                ...(native ? [row(t("haptics"), onOff("haptics", q.haptics))] : []), // only the app can vibrate
                row(t("touchSize"), seg("touchSize", [[0.85, "S"], [1, "M"], [1.2, "L"]], q.touchSize)),
                row(t("touchAlpha"), range("s-ta", "touchAlpha", 0.3, 1, 0.05, q.touchAlpha), "s-ta"),
                row(t("lefty"), seg("lefty", [[false, t("rightHand")], [true, t("leftHand")]], q.lefty)),
              ]
            : []),
        ].join(""),
      access: () => {
        const sizes = (key, vals) => seg(key, vals.map((v, i) => [v, t(["sizeS", "sizeM", "sizeL"][i])]), q[key])
        const note = (k) => `<p class="note">${t(k)}</p>`
        return [
          row(t("subSize"), sizes("subSize", [1, 1.25, 1.5])),
          row(t("subBg"), seg("subBg", [[false, t("bgSoft")], [true, t("bgSolid")]], q.subBg)),
          row(t("textSize"), sizes("textSize", [1, 1.15, 1.3])),
          `<div class="row stack"><div class="row"><label>${t("motion")}</label>${seg("motion", [["auto", t("mSystem")], ["off", t("off")], ["on", t("on")]], q.motion)}</div>${note("motionNote")}</div>`,
          `<div class="row stack"><div class="row"><label>${t("palette")}</label>${seg("palette", [["default", t("off")], ["safe", t("on")]], q.palette)}</div>${note("paletteNote")}</div>`,
          `<div class="row stack"><div class="row"><label>${t("speed")}</label>${seg("speed", [[1, "100%"], [0.85, "85%"], [0.7, "70%"]], q.speed)}</div>${note("speedNote")}</div>`,
          row(t("hintPace"), seg("hints", [["off", t("off")], ["normal", t("hNormal")], ["early", t("hEarly")]], q.hints)),
          `<div class="row stack"><div class="row"><label>${t("skipRoom")}</label>${onOff("skip", q.skip)}</div>${note("skipNote")}</div>`,
        ].join("")
      },
      general: () => [row(t("language"), seg("lang", [["en", "English"], ["tr", "Türkçe"]], q.lang)), row(t("subtitles"), onOff("subs", q.subs))].join(""),
    }
    const names = { graphics: "tabGraphics", sound: "tabSound", controls: "tabControls", access: "tabAccess", general: "tabGeneral" }
    const s = sheet(
      `<div class="settings"><div class="head"><h2>${t("settings")}</h2><button type="button" class="iconbtn" aria-label="${t("close")}" data-close>${icon("x")}</button></div>
         <div class="tabs" role="tablist">${Object.keys(TABS).map((k) => `<button type="button" role="tab" data-tab="${k}">${t(names[k])}</button>`).join("")}</div>
         <div class="body" role="tabpanel"></div></div>`,
      { cls: "wide", onClose },
    )
    const body = $(".body", s)
    function show(tab, focusSel) {
      settingsTab = tab
      for (const b of s.querySelectorAll("[data-tab]")) b.setAttribute("aria-selected", String(b.dataset.tab === tab))
      body.innerHTML = TABS[tab]()
      if (focusSel) body.querySelector(focusSel)?.focus({ preventScroll: true })
    }
    /** key: "name" or "gfx.name". Graphics knobs turn the preset into Custom, starting from what was in force. */
    function set(key, v) {
      if (!key.startsWith("gfx.")) {
        q[key] = v
        onChange(key)
        return
      }
      const k = key.slice(4)
      const G = q.gfx
      if (k === "preset" || k === "showFps") G[k] = v
      else {
        if (G.preset !== "custom") G.custom = { ...state.gfx }
        G.preset = "custom"
        G.custom[k] = v
      }
      onChange("gfx")
    }
    s.addEventListener("click", (e) => {
      const tab = e.target.closest("[data-tab]")
      if (tab) return show(tab.dataset.tab, null), sfx.ui()
      const b = e.target.closest(".seg button")
      if (!b) return
      const g = b.parentElement
      const raw = b.dataset.v
      const v = raw === "true" ? true : raw === "false" ? false : /^\d+(\.\d+)?$/.test(raw) ? +raw : raw
      sfx.ui()
      set(g.dataset.key, v)
      if (g.dataset.key === "lang") {
        closeSheet()
        return settingsSheet(onChange, onClose)
      }
      show(settingsTab, `[data-key="${g.dataset.key}"] [data-v="${raw}"]`)
    })
    s.addEventListener("input", (e) => {
      const key = e.target.dataset.key
      if (!key) return
      if (key === "gfx.res") e.target.previousElementSibling.textContent = `${Math.round(e.target.value * 100)}%`
      else set(key, +e.target.value)
    })
    // resolution rebuilds render targets: apply it when the thumb is let go, not on every step
    s.addEventListener("change", (e) => e.target.dataset.key === "gfx.res" && set("gfx.res", +e.target.value))
    $("[data-close]", s).addEventListener("click", closeSheet)
    show(settingsTab, null)
    s.querySelector(`[data-tab="${settingsTab}"]`).focus({ preventScroll: true })
  }

  /** rooms: every room in play order, with its best time, HALE's time, lights found and whether it can be played. */
  function chaptersSheet(rooms, start) {
    const dots = (r) => `<span class="dots" aria-label="${t("lights")} ${r.got}/${r.total}">${"<i class=on></i>".repeat(r.got)}${"<i></i>".repeat(r.total - r.got)}</span>`
    const room = (r) =>
      `<button type="button" data-id="${r.id}" ${r.open ? "" : "disabled"}><span class="t">${r.open ? L(r.name) : t("locked")}</span>${r.open ? `${dots(r)}<span class="time"><b class="mono${r.best !== null && r.best <= r.par ? " beat" : ""}">${r.best === null ? "—" : clock(r.best, true)}</b><small class="mono">HALE ${clock(r.par)}</small></span>` : ""}</button>`
    const parts = CHAPTERS.map((c, i) => {
      const rs = rooms.filter((r) => r.chapter === i)
      const open = rs.some((r) => r.open)
      return `<section><h3><span class="n">${L(c.n)}</span>${open ? L(c.title) : t("locked")}</h3>${open ? `<div class="rooms">${rs.map(room).join("")}</div>` : ""}</section>`
    })
    const s = sheet(`${headRow(t("chapters"))}<div class="chapters">${parts.join("")}</div>`, { cls: "wide" })
    s.addEventListener("click", (e) => {
      const b = e.target.closest("[data-id]")
      if (b && !b.disabled) {
        closeSheet()
        start(b.dataset.id)
      }
    })
    $("[data-close]", s).addEventListener("click", closeSheet)
  }

  /** A sheet's first line: its title, and a way out that never scrolls off. */
  const headRow = (title) => `<div class="head"><h2>${title}</h2><button type="button" class="iconbtn" aria-label="${t("close")}" data-close>${icon("x")}</button></div>`
  function creditsSheet() {
    const body = t("creditsBody").replace("Utku Demirtaş", "<strong>Utku Demirtaş</strong>")
    const s = sheet(`${headRow(t("credits"))}<p class="credits">${body}</p>`)
    $("[data-close]", s).addEventListener("click", closeSheet)
  }

  function pauseSheet({ resume, restart, settings, lights, quit, skip }) {
    const s = sheet(
      `<h2>${t("paused")}</h2>
       <nav class="menu">
         <button type="button" data-a="resume">${icon("chevron")}<span>${t("resume")}</span></button>
         <button type="button" data-a="restart">${icon("chevron")}<span>${t("restartRoom")}</span></button>
         ${skip ? `<button type="button" data-a="skip">${icon("chevron")}<span>${t("skipThis")}</span></button>` : ""}
         ${lights ? `<button type="button" data-a="lights">${icon("chevron")}<span>${t("lights")}</span></button>` : ""}
         <button type="button" data-a="settings">${icon("chevron")}<span>${t("settings")}</span></button>
         <button type="button" data-a="quit">${icon("chevron")}<span>${t("quitTitle")}</span></button>
       </nav>
       <h2 class="sub-h">${t("controls")}</h2>${controlsGrid()}`,
      { cls: "pause", onClose: () => resume(true) },
    )
    const acts = { resume, restart, settings, lights, quit, skip }
    s.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]")
      if (!b) return
      sfx.ui()
      const a = b.dataset.a
      openSheet.onClose = null
      if (a === "settings" || a === "lights") return acts[a]() // a sheet of its own, which comes back here
      closeSheet()
      acts[a]()
    })
  }

  function logSheet(log, onClose) {
    const [te, tt, be, bt] = log
    const body = (state.lang === "tr" ? bt : be).split("\n\n").map((p) => `<p>${p}</p>`).join("")
    const s = sheet(
      `${headRow(state.lang === "tr" ? tt : te)}${body}`,
      { cls: "log", onClose },
    )
    $("[data-close]", s).addEventListener("click", closeSheet)
  }

  /** A room's clock: m:ss, or m:ss.t with tenths. */
  const clock = (s, tenths) => `${Math.floor(s / 60)}:${tenths ? (s % 60).toFixed(1).padStart(4, "0") : String(Math.floor(s % 60)).padStart(2, "0")}`

  /** A strip along the top while she stands in the lock: how long the room took, against HALE's time, and the lights found here. null hides it. */
  function roomCard(r) {
    if (!r) return clearLayer.firstElementChild?.classList.add("out")
    const beat = r.t <= r.par
    clearLayer.innerHTML = `<div class="clear"><h2>${L(r.name)}</h2><dl>
      <div><dt>${t("time")}</dt><dd class="mono">${clock(r.t, true)}</dd>${r.best ? `<small>${t("newBest")}</small>` : ""}</div>
      <div${beat ? ' class="beat"' : ""}><dt>HALE</dt><dd class="mono">${clock(r.par)}</dd>${beat ? `<small>${t("beaten")}</small>` : ""}</div>
      ${r.total ? `<div class="lit"><dt>${t("lights")}</dt><dd class="mono">${r.got}/${r.total}</dd></div>` : ""}
    </dl></div>`
  }

  /* ---------- crew lights ---------- */
  const no = (n) => String(n).padStart(2, "0")
  let memTimer = null
  function memory(id, n, total) {
    const c = CREW[id]
    clearTimeout(memTimer)
    memLayer.innerHTML = `<div class="mem"><div class="who"><span class="no mono">${no(id)}</span><b>${c.name}</b><span class="role">${L(c.role)}</span><span class="count mono">${n}/${total}</span></div><p>${L(c.memory)}</p></div>`
    const words = L(c.memory).split(/\s+/).length
    memTimer = setTimeout(() => memLayer.firstElementChild?.classList.add("out"), Math.min(11000, 4000 + words * 260)) // time to read it
  }

  /** gathered: crew numbers found; where(id): the room a missing light is in, once its chapter is open. */
  function lightsSheet(gathered, where, onClose) {
    const ids = Object.keys(CREW).map(Number)
    const rows = ids.map((id) => {
      const c = CREW[id]
      if (!gathered.has(id)) {
        const room = where(id)
        return `<li><span class="no">${no(id)}</span><span class="missing">${room ? L(room) : t("notFound")}</span></li>` // where to look, once known
      }
      return `<li class="found"><span class="no">${no(id)}</span><div><b>${c.name}</b><span class="role">${L(c.role)}</span><p>${L(c.memory)}</p></div></li>`
    })
    const s = sheet(
      `${headRow(`${t("lights")}<span class="count mono">${gathered.size}/${ids.length}</span>`)}
       <p class="lede">${t("lightsLede")}</p><ol class="lights">${rows.join("")}</ol>`,
      { cls: "wide lightsheet", onClose },
    )
    $("[data-close]", s).addEventListener("click", closeSheet)
  }

  /* ---------- HUD ---------- */
  const H = {
    ch: $(".ch", hud),
    rm: $(".rm", hud),
    tl: $(".tl", hud),
    tlLbl: $(".tl .lbl", hud),
    tlTime: $(".tl .time", hud),
    tlRows: $(".tl .rows", hud),
    ph: $(".tl .ph", hud),
    rec: $(".rec", hud),
    recBar: $(".rec .track i", hud),
    recTime: $(".rec .time", hud),
    recLbl: $(".rec .lbl", hud),
    hold: $(".hold", hud),
    holdBar: $(".hold .track i", hud),
    prompt: $(".prompt", hud),
    pKey: $(".prompt .key", hud),
    pTxt: $(".prompt .txt", hud),
    subs: $(".subs", subsLayer),
  }
  // the loop timeline: one lane per port slot, a lane's bar is its take, the line is now
  let tlSig = ""
  let tlBars = []
  function hudUpdate(v) {
    const tracks = v.recording ? [...v.tracks, { len: v.takeK, alive: true, marks: [], rec: true }] : v.tracks
    const sig = `${v.max}|${tracks.map((k) => `${k.alive}${k.rec ? "r" : ""}${k.marks.length}`).join(",")}`
    if (sig !== tlSig) {
      tlSig = sig
      H.tl.classList.toggle("on", v.max > 0)
      H.tlLbl.textContent = t("echoes")
      H.tlRows.innerHTML = Array.from({ length: v.max }, (_, i) => {
        const k = tracks[i]
        const cls = !k ? "empty" : k.rec ? "live" : k.alive ? "" : "broken"
        const marks = (k?.marks ?? []).map((m) => `<em style="left:${(m * 100).toFixed(1)}%"></em>`).join("")
        return `<div class="trk ${cls}"><b>${i + 1}</b><span class="bar"><i class="len"></i><i class="past"></i>${marks}</span></div>`
      }).join("")
      tlBars = [...H.tlRows.querySelectorAll(".bar")].map((b) => [b.children[0], b.children[1]])
    }
    if (v.max) {
      const now = Math.min(1, v.loopK)
      tracks.forEach((k, i) => {
        if (!tlBars[i]) return
        tlBars[i][0].style.transform = `scaleX(${k.len})`
        tlBars[i][1].style.transform = `scaleX(${k.rec ? k.len : Math.min(now, k.len)})`
      })
      H.ph.style.left = `${now * 100}%`
      H.tlTime.textContent = `${v.loopT.toFixed(1)}s`
    }
    H.rec.classList.toggle("on", v.recording)
    if (v.recording) {
      H.recLbl.textContent = t("take").toUpperCase()
      H.recBar.style.transform = `scaleX(${1 - v.takeK})`
      H.recTime.textContent = `${v.takeLeft.toFixed(1)}s`
    }
    H.hold.classList.toggle("on", v.holdQ > 0.05)
    H.holdBar.style.width = `${v.holdQ * 100}%`
    const p = v.prompt
    H.prompt.classList.toggle("on", !!p)
    // the pad shows what can be done here: the button the prompt asks for lights up, and no port means nothing to record or restart
    const ask = p && p.kind !== "recording" ? (p.kind === "port" ? "take" : "act") : v.recording ? "stop" : ""
    if (touch.dataset.ask !== ask) touch.dataset.ask = ask
    touch.classList.toggle("noport", !v.max)
    if (p) {
      const map = { log: ["E", "promptLog"], port: ["R", "promptPort"], recording: ["R", "promptRecording"], take: ["E", "promptTake"], seat: ["E", "promptSeat"], drop: ["E", "promptDrop"] }
      const [k, txt] = map[p.kind]
      if (state.touch) H.pKey.innerHTML = icon(k === "E" ? "act" : "take") // the button to press, as drawn on the pad
      else H.pKey.textContent = k
      H.pTxt.textContent = t(txt)
    }
  }
  function where(levelId, chapter) {
    H.ch.textContent = L(CHAPTERS[chapter].title)
    H.rm.textContent = L(UI.roomNames[levelId])
  }

  /* ---------- subtitles ---------- */
  let subTimer = null
  function subtitle(who, text, ms) {
    clearTimeout(subTimer)
    if (!state.settings.subs) {
      H.subs.innerHTML = ""
      return
    }
    const sp = SPEAKERS[who]
    H.subs.innerHTML = `<span class="sub"><span class="who" style="color:${sp.color}">${sp[state.lang]}</span>${text.replace(/\{(\w+)\}/g, (_, k) => chip(k))}</span>`
    subTimer = setTimeout(() => {
      const s = H.subs.firstElementChild
      if (s) s.classList.add("out")
    }, ms)
  }
  const clearSub = () => {
    clearTimeout(subTimer)
    H.subs.innerHTML = ""
  }

  /* ---------- cards ---------- */
  function showCard(html) {
    $(".inner", card).innerHTML = html
    card.classList.add("on")
  }
  const hideCard = () => card.classList.remove("on")
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  /** hold: how to wait out the card (a skippable wait, say) */
  async function chapterCard(n, hold) {
    const c = CHAPTERS[n]
    showCard(`<div class="line"><em>${L(c.n)} · </em>${L(c.title)}</div>`)
    await hold(2600)
    hideCard()
  }

  refresh()
  return {
    t,
    refresh,
    loading: {
      set: (k) => ($(".bar i", loading).style.width = `${Math.round(k * 100)}%`),
      done: () => {
        loading.classList.add("out")
        setTimeout(() => loading.remove(), 700)
      },
      error: (msg) => ($(".note", loading).textContent = msg),
    },
    title: {
      show: () => title.classList.remove("out"),
      hide: () => title.classList.add("out"),
      menu,
    },
    hud: { el: hud, update: hudUpdate, where, show: (on) => [hud, touch].forEach((l) => l.classList.toggle("off", !on)) },
    subtitle,
    clearSub,
    memory,
    roomCard,
    /** The frame counter: on/off, and its text when there is new text. */
    fps(on, text) {
      fpsBox.classList.toggle("hidden", !on)
      if (text) fpsBox.textContent = text
    },
    fade: (on) => fade.classList.toggle("on", on),
    skip: (on) => {
      $("button", skip).innerHTML = state.touch ? t("skip") : `<span class="key">Esc</span>${t("skip")}`
      skip.classList.toggle("off", !on)
    },
    card: { show: showCard, hide: hideCard, chapter: chapterCard, el: card },
    sheet: { settings: settingsSheet, chapters: chaptersSheet, credits: creditsSheet, pause: pauseSheet, log: logSheet, lights: lightsSheet, close: closeSheet, isOpen: () => !!openSheet },
    touch: {
      /** Lights the pause button for a moment. */
      nudge() {
        const b = touch.querySelector(".pause")
        b.classList.add("nudge")
        clearTimeout(nudged)
        nudged = setTimeout(() => b.classList.remove("nudge"), 1500)
      },
      el: touch,
      enable() {
        touch.classList.remove("hidden")
      },
      stick(o, v) {
        const s = $(".stick", touch)
        s.classList.toggle("on", !!o)
        s.style.left = o ? `${o[0]}px` : "" // let go: back to where the stylesheet rests it
        s.style.top = o ? `${o[1]}px` : ""
        s.firstElementChild.style.transform = o ? `translate(${v[0] * 36}px, ${-v[1] * 36}px)` : ""
      },
    },
  }
}
