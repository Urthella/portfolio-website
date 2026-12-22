// The DOM layer: title, HUD, subtitles, prompts, logs, menus, cards, touch controls.
import { sfx } from "../audio/audio.js"
import { CHAPTERS, SPEAKERS, UI } from "../story/text.js"

const ICONS = {
  chevron: "m9 18 6-6-6-6",
  back: "m15 18-6-6 6-6",
  x: "M18 6 6 18M6 6l12 12",
  pause: "M8 5v14M16 5v14",
}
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
      <div class="foot"><a class="link" data-act="arcade" data-arcade href="/desktop?app=arcade">${icon("back")}<span data-t="backArcade"></span></a></div>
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

  const fade = el(`<div id="fade" class="layer"></div>`)
  const skip = el(`<div id="skip" class="layer off" aria-hidden="true"><span></span></div>`)
  const card = el(`<div id="card" class="layer"><div class="inner"></div></div>`)
  root.append(fade, card, skip)

  /* ---------- touch ---------- */
  const touch = el(`
    <div id="touch" class="layer hidden">
      <div class="stick"><i></i></div>
      <button class="iconbtn pause" aria-label="Pause">${icon("pause")}</button>
      <div class="pad">
        <button data-b="act" aria-label="Interact">E</button>
        <button data-b="take" aria-label="Take">R</button>
        <button data-b="restart" aria-label="Restart loop">Q</button>
        <button data-b="jump" class="big" aria-label="Jump">&#8593;</button>
      </div>
    </div>`)
  root.append(touch)

  function refresh() {
    document.documentElement.lang = state.lang
    for (const n of document.querySelectorAll("[data-t]")) n.textContent = t(n.dataset.t)
    $(".hint", title).innerHTML = controlsInline()
  }
  const controlsInline = () =>
    `<span class="key">W</span><span class="key">A</span><span class="key">S</span><span class="key">D</span> ${t("ctlMove")}<br>` +
    `<span class="key">R</span> ${t("ctlTake")} · <span class="key">Q</span> ${t("restartHint")}<br>` +
    `<span class="key">Space</span> ${t("ctlJump")} · <span class="key">E</span> ${t("ctlAct")}`

  function controlsGrid() {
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

  function settingsSheet(onChange, onClose) {
    const q = state.settings
    const seg = (key, opts) =>
      `<div class="seg" data-key="${key}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${String(q[key]) === String(v)}">${l}</button>`).join("")}</div>`
    const s = sheet(
      `<h2>${t("settings")}</h2>
       <div class="row"><label>${t("quality")}</label>${seg("quality", [["auto", t("qAuto")], ["low", t("qLow")], ["medium", t("qMedium")], ["high", t("qHigh")], ["ultra", t("qUltra")]])}</div>
       <div class="row"><label for="s-vol">${t("volume")}</label><input id="s-vol" type="range" min="0" max="1" step="0.05" value="${q.volume}"></div>
       <div class="row"><label for="s-mus">${t("music")}</label><input id="s-mus" type="range" min="0" max="1" step="0.05" value="${q.music}"></div>
       <div class="row"><label for="s-sens">${t("sensitivity")}</label><input id="s-sens" type="range" min="0.3" max="2.5" step="0.05" value="${q.sens}"></div>
       <div class="row"><label>${t("invertY")}</label>${seg("invertY", [[false, t("off")], [true, t("on")]])}</div>
       <div class="row"><label>${t("subtitles")}</label>${seg("subs", [[true, t("on")], [false, t("off")]])}</div>
       <div class="row"><label>${t("language")}</label>${seg("lang", [["en", "English"], ["tr", "Türkçe"]])}</div>
       <div class="actions"><button type="button" class="btn primary" data-close>${t("close")}</button></div>`,
      { onClose },
    )
    for (const g of s.querySelectorAll(".seg"))
      g.addEventListener("click", (e) => {
        const b = e.target.closest("button")
        if (!b) return
        let v = b.dataset.v
        if (v === "true" || v === "false") v = v === "true"
        q[g.dataset.key] = v
        for (const x of g.children) x.setAttribute("aria-pressed", String(x === b))
        sfx.ui()
        onChange(g.dataset.key)
        if (g.dataset.key === "lang") {
          closeSheet()
          settingsSheet(onChange, onClose)
        }
      })
    const range = (id, key) => $(id, s).addEventListener("input", (e) => ((q[key] = +e.target.value), onChange(key)))
    range("#s-vol", "volume")
    range("#s-mus", "music")
    range("#s-sens", "sens")
    $("[data-close]", s).addEventListener("click", closeSheet)
  }

  function chaptersSheet(unlocked, start) {
    const s = sheet(
      `<h2>${t("chapters")}</h2><div class="chapters">${CHAPTERS.map(
        (c, i) =>
          `<button type="button" data-i="${i}" ${i > unlocked ? "disabled" : ""}><span class="n">${L(c.n)}</span><span class="t">${i > unlocked ? t("locked") : L(c.title)}</span></button>`,
      ).join("")}</div><div class="actions"><button type="button" class="btn" data-close>${t("back")}</button></div>`,
    )
    s.addEventListener("click", (e) => {
      const b = e.target.closest("[data-i]")
      if (b && !b.disabled) {
        closeSheet()
        start(CHAPTERS[+b.dataset.i].first)
      }
    })
    $("[data-close]", s).addEventListener("click", closeSheet)
  }

  function creditsSheet() {
    const body = t("creditsBody").replace("Utku Demirtaş", "<strong>Utku Demirtaş</strong>")
    const s = sheet(`<h2>${t("credits")}</h2><p class="credits">${body}</p><div class="actions"><button type="button" class="btn primary" data-close>${t("close")}</button></div>`)
    $("[data-close]", s).addEventListener("click", closeSheet)
  }

  function pauseSheet({ resume, restart, settings, quit }) {
    const s = sheet(
      `<h2>${t("paused")}</h2>
       <nav class="menu">
         <button type="button" data-a="resume">${icon("chevron")}<span>${t("resume")}</span></button>
         <button type="button" data-a="restart">${icon("chevron")}<span>${t("restartRoom")}</span></button>
         <button type="button" data-a="settings">${icon("chevron")}<span>${t("settings")}</span></button>
         <button type="button" data-a="quit">${icon("chevron")}<span>${t("quitTitle")}</span></button>
       </nav>
       <h2 style="margin-top:26px;font-size:16px">${t("controls")}</h2>${controlsGrid()}`,
      { onClose: () => resume(true) },
    )
    const acts = { resume, restart, settings, quit }
    s.addEventListener("click", (e) => {
      const b = e.target.closest("[data-a]")
      if (!b) return
      sfx.ui()
      const a = b.dataset.a
      openSheet.onClose = null
      if (a === "settings") return settings()
      closeSheet()
      acts[a]()
    })
  }

  function logSheet(log, onClose) {
    const [te, tt, be, bt] = log
    const body = (state.lang === "tr" ? bt : be).split("\n\n").map((p) => `<p>${p}</p>`).join("")
    const s = sheet(
      `<div class="head"><h2>${state.lang === "tr" ? tt : te}</h2><button type="button" class="iconbtn" aria-label="${t("close")}" data-close>${icon("x")}</button></div>${body}`,
      { cls: "log", onClose },
    )
    $("[data-close]", s).addEventListener("click", closeSheet)
  }

  function mobileNote(go) {
    const s = sheet(`<p style="margin:0 0 6px;font-size:16px;line-height:1.6">${t("mobileNote")}</p><div class="actions"><a class="btn" href="/desktop?app=arcade" style="display:inline-grid;place-items:center;text-decoration:none" data-arcade>${t("backArcade")}</a><button type="button" class="btn primary" data-go>${t("playAnyway")}</button></div>`, {
      onClose: go,
    })
    $("[data-go]", s).addEventListener("click", closeSheet)
    return s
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
    if (p) {
      const map = { log: ["E", "promptLog"], port: ["R", "promptPort"], recording: ["R", "promptRecording"], take: ["E", "promptTake"], seat: ["E", "promptSeat"], drop: ["E", "promptDrop"] }
      const [k, txt] = map[p.kind]
      H.pKey.textContent = state.touch ? (k === "E" ? "E" : "R") : k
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
    H.subs.innerHTML = `<span class="sub"><span class="who" style="color:${sp.color}">${sp[state.lang]}</span>${text}</span>`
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
  async function chapterCard(n, hold = wait) {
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
    hud: { el: hud, update: hudUpdate, where, show: (on) => hud.classList.toggle("off", !on) },
    subtitle,
    clearSub,
    fade: (on) => fade.classList.toggle("on", on),
    skip: (on) => {
      $("span", skip).innerHTML = state.touch ? t("skip") : `<span class="key">Esc</span>${t("skip")}`
      skip.classList.toggle("off", !on)
    },
    card: { show: showCard, hide: hideCard, chapter: chapterCard, el: card },
    sheet: { settings: settingsSheet, chapters: chaptersSheet, credits: creditsSheet, pause: pauseSheet, log: logSheet, mobile: mobileNote, close: closeSheet, isOpen: () => !!openSheet },
    touch: {
      el: touch,
      enable() {
        touch.classList.remove("hidden")
      },
      stick(o, v) {
        const s = $(".stick", touch)
        if (!o) return s.classList.remove("on")
        s.classList.add("on")
        s.style.left = `${o[0]}px`
        s.style.top = `${o[1]}px`
        s.firstElementChild.style.transform = `translate(${v[0] * 36}px, ${-v[1] * 36}px)`
      },
    },
  }
}
