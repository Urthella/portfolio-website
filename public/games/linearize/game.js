// Linearize: the screens and the board. Rules live in logic.js.

import { LEVELS, TIMEOUT_SPAN, barEnd, check, explain, generate, initialPlacement, solve } from "./logic.js"
import { rng, seedOf } from "../shared/rng.js"
import {
  closeSheet,
  el,
  homeLink,
  icon,
  muteButton,
  onLang,
  reducedMotion,
  sheetOpen,
  showSheet,
  store,
  svg,
  t,
  toast,
  tone,
  today,
} from "../shared/kit.js"

const GAP = 0.6 // time units between dots in every fair history: room for a fingertip
const NEVER_SPAN = 1.5 // extra timeline after `end` for the "never" bins

/* ---------------------------------------------------------------- strings */

const S = {
  en: {
    title: "Linearize",
    pitch: "A database answered its clients. Find one order of events that explains every reply, or prove there isn't one.",
    campaign: "Campaign",
    campaignSub: "Ten histories, one idea each",
    oncall: "On-call",
    oncallSub: "Endless histories against the clock. Today's shift is the same for everyone.",
    rules: "How to play",
    best: "best",
    inspired: "Built around the same check as the linearizability checker in",
    back: "Back",
    menu: "Menu",
    reset: "Reset dots",
    hint: "Hint",
    report: "Report bug",
    reportShort: "Bug",
    mute: "Mute",
    unmute: "Unmute",
    client: (n) => `c${n}`,
    clientLong: (n) => `Client ${n}`,
    reg: "value",
    never: "never",
    noReply: "no reply",
    status: (ok, n) => `${ok} of ${n} replies check out`,
    statusAll: "Every reply checks out",
    levelOf: (i) => `Level ${i}`,
    levels: "Levels",
    winTitle: "Linearizable",
    winBody: "This order explains every reply and respects real time:",
    bugTitle: "Bug confirmed",
    phantomBody: (v) => `A read returned ${v}, but nobody ever wrote ${v}.`,
    conflictBody: (n) => `No order fits these ${n} operations inside their bars. The database broke its promise.`,
    falseAlarm: "Not a bug: some order explains everything. Keep looking.",
    falseAlarmCall: "Not a bug. That cost you a pager.",
    hintPinned: "Pinned one dot where it belongs.",
    hintBug: "Look hard at the highlighted operation.",
    noHint: "Nothing left to hint.",
    next: "Next level",
    toMenu: "Menu",
    allDone: "Campaign complete",
    allDoneBody: "Every level cleared. On-call is where it gets real.",
    goOncall: "Go on call",
    stars: (n) => `${n} of 3 stars`,
    shift: (d) => `Shift of ${d}`,
    cleared: "cleared",
    pagersLeft: (n) => `${n} ${n === 1 ? "pager" : "pagers"} left`,
    secondsLeft: (n) => `${n} seconds left`,
    timeUp: "Time's up.",
    wasBug: "Time's up: it was a bug.",
    wasFine: "Time's up: it was linearizable. Here's one order.",
    solvedCall: "Linearizable. Next.",
    bugCall: "Bug confirmed. Next.",
    newCas: "New: compare-and-set. cas a→b writes b only if the value is a. A failed cas means the value was something else at that moment.",
    newTimeout: "New: timeouts. A write with no reply may have happened anyway, or never. Its bar runs to the end, with a never bin after it.",
    gotIt: "Got it",
    shiftOver: "Shift over",
    shiftOverBody: (n) => `You cleared ${n} ${n === 1 ? "history" : "histories"} before the pagers ran out.`,
    newBest: "New best",
    share: "Copy result",
    copied: "Copied to clipboard",
    shareText: (n, d, url) => `Linearize on-call, ${d}: I cleared ${n}. ${url}`,
    start: "Start shift",
    oncallRules:
      "Solve each history or report its bug before the clock runs out. You carry three pagers: a timeout or a false alarm costs one.",
    opW: (v) => `write ${v}`,
    opR: (v) => `read returned ${v}`,
    opCas: (a, b, ok) => `compare-and-set ${a} to ${b}, ${ok ? "succeeded" : "failed"}`,
    at: (x, k, n) => `takes effect at ${x}, step ${k} of ${n}`,
    neverAria: "never took effect",
    pinned: "pinned by a hint",
    board: "Timeline: one row per client, time runs left to right",
    boardV: "Timeline: one column per client, time runs downward",
    rulesTitle: "How to play",
    rulesList: [
      "Each bar is one request: from when a client sent it to when the reply came back.",
      "Somewhere inside its bar, the operation really happened. Drag its dot there.",
      "Follow the dots in order: every read must see the latest write before it.",
      "If no placement can work, the database lied. Report the bug.",
    ],
    keys: "Keyboard: Tab picks a dot, arrow keys move it (Shift for big steps), N sends a timed-out write to never. H hint, R reset, B report bug.",
    close: "Close",
    lv: {
      drag: { title: "Read your write", goal: "Drag each dot to the moment its operation took effect. The read saw 1, so the write has to land first." },
      lastWrite: { title: "Who wrote last?", goal: "Two writes overlap, so either could have landed first. The read decides which." },
      readers: { title: "Two readers, one truth", goal: "While 2 was being written, one reader saw 1 and another saw 2. Fit all of it in." },
      phantom: { title: "Something's off", goal: "Sometimes no order works. That's the database's fault, not yours. When you're sure, press Report bug." },
      stale: { title: "Stale read", goal: "A bar that ends before another starts must also take effect before it. Is this history possible?" },
      cas: { title: "Compare-and-set", goal: "cas 0→4 writes 4 only if the value is 0. A failed cas means the value was something else at that moment." },
      lostUpdate: { title: "Lost update", goal: "Two clients both say their cas from 0 succeeded. Can both be right?" },
      timeout: { title: "Lost in the network", goal: "This write never got a reply, yet it may have happened. Its bar runs to the end: place it where the reads agree." },
      never: { title: "Did it even happen?", goal: "A timed-out write may never have happened at all. Drop its dot in the never bin, or past every read that missed it." },
      final: { title: "Final exam", goal: "Everything at once. Linearizable, or a bug?" },
    },
  },
  tr: {
    title: "Linearize",
    pitch: "Bir veritabanı istemcilerine yanıt verdi. Her yanıtı açıklayan tek bir olay sırası bul ya da böyle bir sıra olmadığını kanıtla.",
    campaign: "Kampanya",
    campaignSub: "On geçmiş, her biri tek bir fikir",
    oncall: "Nöbet",
    oncallSub: "Süreye karşı bitmeyen geçmişler. Bugünkü nöbet herkes için aynı.",
    rules: "Nasıl oynanır",
    best: "rekor",
    inspired: "tiny-kv-raft'taki doğrusallaştırılabilirlik denetleyicisiyle aynı kontrol üzerine kurulu:",
    back: "Geri",
    menu: "Menü",
    reset: "Noktaları sıfırla",
    hint: "İpucu",
    report: "Hata bildir",
    reportShort: "Hata",
    mute: "Sesi kapat",
    unmute: "Sesi aç",
    client: (n) => `i${n}`,
    clientLong: (n) => `İstemci ${n}`,
    reg: "değer",
    never: "hiç",
    noReply: "yanıt yok",
    status: (ok, n) => `${n} yanıttan ${ok} tanesi tutuyor`,
    statusAll: "Bütün yanıtlar tutuyor",
    levelOf: (i) => `Seviye ${i}`,
    levels: "Seviyeler",
    winTitle: "Doğrusallaştırılabilir",
    winBody: "Bu sıra her yanıtı açıklıyor ve gerçek zamana uyuyor:",
    bugTitle: "Hata doğrulandı",
    phantomBody: (v) => `Bir okuma ${v} döndürdü ama kimse ${v} yazmadı.`,
    conflictBody: (n) => `Bu ${n} işlem, çubuklarının içinde hiçbir sıraya sığmıyor. Veritabanı sözünü tutmadı.`,
    falseAlarm: "Hata değil: her şeyi açıklayan bir sıra var. Aramaya devam.",
    falseAlarmCall: "Hata değil. Bu sana bir çağrı cihazına mal oldu.",
    hintPinned: "Bir noktayı olması gereken yere sabitledim.",
    hintBug: "İşaretli işleme dikkatle bak.",
    noHint: "Verecek ipucu kalmadı.",
    next: "Sonraki seviye",
    toMenu: "Menü",
    allDone: "Kampanya bitti",
    allDoneBody: "Bütün seviyeleri geçtin. Asıl iş nöbette başlıyor.",
    goOncall: "Nöbete geç",
    stars: (n) => `3 yıldızdan ${n}`,
    shift: (d) => `${d} nöbeti`,
    cleared: "çözüldü",
    pagersLeft: (n) => `${n} çağrı cihazı kaldı`,
    secondsLeft: (n) => `${n} saniye kaldı`,
    timeUp: "Süre doldu.",
    wasBug: "Süre doldu: bu bir hataydı.",
    wasFine: "Süre doldu: doğrusallaştırılabilirdi. İşte bir sıra.",
    solvedCall: "Doğrusallaştırılabilir. Sıradaki.",
    bugCall: "Hata doğrulandı. Sıradaki.",
    newCas: "Yeni: karşılaştır-ve-yaz. cas a→b, değer a ise b yazar. Başarısız bir cas, o anda değerin başka bir şey olduğunu söyler.",
    newTimeout: "Yeni: zaman aşımı. Yanıt almayan bir yazma yine de gerçekleşmiş olabilir, hiç gerçekleşmemiş de. Çubuğu sona kadar uzanır, ardında bir 'hiç' kutusu durur.",
    gotIt: "Anladım",
    shiftOver: "Nöbet bitti",
    shiftOverBody: (n) => `Çağrı cihazların bitmeden ${n} geçmiş çözdün.`,
    newBest: "Yeni rekor",
    share: "Sonucu kopyala",
    copied: "Panoya kopyalandı",
    shareText: (n, d, url) => `Linearize nöbeti, ${d}: ${n} geçmiş çözdüm. ${url}`,
    start: "Nöbete başla",
    oncallRules: "Süre bitmeden her geçmişi çöz ya da hatasını bildir. Üç çağrı cihazın var: zaman aşımı ya da yanlış alarm birine mal olur.",
    opW: (v) => `${v} yaz`,
    opR: (v) => `okuma ${v} döndürdü`,
    opCas: (a, b, ok) => `karşılaştır-ve-yaz ${a}'dan ${b}'ye, ${ok ? "başarılı" : "başarısız"}`,
    at: (x, k, n) => `${x} anında gerçekleşir, ${n} adımdan ${k}.`,
    neverAria: "hiç gerçekleşmedi",
    pinned: "ipucuyla sabitlendi",
    board: "Zaman çizelgesi: her istemci bir satır, zaman soldan sağa akar",
    boardV: "Zaman çizelgesi: her istemci bir sütun, zaman yukarıdan aşağı akar",
    rulesTitle: "Nasıl oynanır",
    rulesList: [
      "Her çubuk bir istek: istemcinin gönderdiği andan yanıtın geldiği ana kadar.",
      "İşlem, çubuğunun içinde bir yerde gerçekten gerçekleşti. Noktasını oraya sürükle.",
      "Noktaları sırayla izle: her okuma, kendinden önceki son yazmayı görmeli.",
      "Hiçbir yerleşim işe yaramıyorsa veritabanı yalan söyledi. Hatayı bildir.",
    ],
    keys: "Klavye: Tab ile nokta seç, ok tuşlarıyla kaydır (büyük adım için Shift), N ile zaman aşımına uğramış yazmayı 'hiç'e gönder. H ipucu, R sıfırla, B hata bildir.",
    close: "Kapat",
    lv: {
      drag: { title: "Yazdığını oku", goal: "Her noktayı, işleminin gerçekleştiği ana sürükle. Okuma 1 gördü; demek ki yazma önce gerçekleşti." },
      lastWrite: { title: "Son kim yazdı?", goal: "İki yazma çakışıyor, hangisi önce gerçekleşti bilinmez. Kararı okuma veriyor." },
      readers: { title: "İki okuyucu, tek gerçek", goal: "2 yazılırken bir okuyucu 1, diğeri 2 gördü. Hepsini sığdır." },
      phantom: { title: "Bir terslik var", goal: "Bazen hiçbir sıra işe yaramaz. Bu senin değil veritabanının suçu. Eminsen Hata bildir'e bas." },
      stale: { title: "Bayat okuma", goal: "Bir çubuk ötekinden önce bitiyorsa, işlemi de ondan önce gerçekleşmiştir. Bu geçmiş mümkün mü?" },
      cas: { title: "Karşılaştır-ve-yaz", goal: "cas 0→4, değer 0 ise 4 yazar. Başarısız bir cas, o anda değerin başka bir şey olduğunu söyler." },
      lostUpdate: { title: "Kayıp güncelleme", goal: "İki istemci de 0'dan yaptığı cas'ın başarılı olduğunu söylüyor. İkisi birden haklı olabilir mi?" },
      timeout: { title: "Ağda kayboldu", goal: "Bu yazma hiç yanıt almadı ama yine de gerçekleşmiş olabilir. Çubuğu sona kadar uzanıyor: okumaların uzlaştığı yere koy." },
      never: { title: "Gerçekleşti mi ki?", goal: "Zaman aşımına uğrayan bir yazma hiç gerçekleşmemiş olabilir. Noktasını 'hiç' kutusuna bırak ya da onu görmeyen okumaların ötesine taşı." },
      final: { title: "Final sınavı", goal: "Hepsi bir arada. Doğrusallaştırılabilir mi, yoksa hata mı?" },
    },
  },
}

/* --------------------------------------------------------------- helpers */

const s = () => t(S)
const app = document.getElementById("app")
const progress = store.get("linearize:progress", {}) // level key -> best stars
const fmt = (x) => x.toFixed(1)

function opText(op) {
  if (op.kind === "w") return `w ${op.value}`
  if (op.kind === "r") return `r → ${op.value}`
  return `cas ${op.from}→${op.to}`
}

function opAria(op) {
  const str = s()
  const what = op.kind === "w" ? str.opW(op.value) : op.kind === "r" ? str.opR(op.value) : str.opCas(op.from, op.to, op.ok)
  return `${str.clientLong(op.client + 1)}: ${what}${op.res == null ? `, ${str.noReply}` : ""}`
}

/** Placed ops in the order their dots make. */
function orderOf(history, placement) {
  return history.ops
    .map((op, i) => ({ op, at: placement[op.id], i }))
    .filter((x) => x.at != null)
    .sort((a, b) => a.at - b.at || a.i - b.i)
    .map((x) => x.op)
}

// a rising pentatonic run, one note per dot, as the win sweep passes them
const RUN = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32]

/* ----------------------------------------------------------------- board */

/**
 * The timeline. One lane per client; time runs left to right, or downward
 * on a narrow portrait screen. Built once per history and per size, then
 * update() only moves dots and recolours bars, so a drag never loses its
 * pointer capture.
 */
function createBoard(host, game, hooks) {
  const h = game.history
  const lanes = Math.max(...h.ops.map((o) => o.client)) + 1
  const hasTimeout = h.ops.some((o) => o.res == null)
  const span = h.end + (hasTimeout ? NEVER_SPAN : 0)
  const root = svg("svg", { class: "board" })
  host.append(root)

  let L = null
  let parts = {}
  let active = null // op id hovered, focused or dragged
  let dragging = null

  function measure() {
    const W = Math.max(280, host.clientWidth)
    const H = Math.max(240, host.clientHeight)
    const vertical = W < 560 && H > W * 1.05
    if (!vertical) {
      const padL = 40
      const padR = 18
      const padT = 14
      const regH = 30
      const laneH = Math.min(96, Math.max(52, (H - padT - regH - 34) / lanes))
      const th = Math.min(46, laneH - 12)
      const top = padT + Math.max(0, (H - padT - regH - 34 - laneH * lanes) / 2)
      const a0 = padL
      const a1 = W - padR
      return {
        W,
        H,
        vertical,
        th,
        pos: (tm) => a0 + (tm / span) * (a1 - a0),
        time: (px) => ((px - a0) / (a1 - a0)) * span,
        cross: (lane) => top + laneH * (lane + 0.5),
        laneSize: laneH,
        regCross: top + laneH * lanes + 14 + regH / 2,
        regTh: regH - 4,
        axis0: a0,
        axis1: a1,
        crossStart: top,
        crossEnd: top + laneH * lanes + 14 + regH,
        labelAt: (lane) => ({ x: 6, y: top + laneH * (lane + 0.5) + 4 }),
        regLabel: { x: 6, y: top + laneH * lanes + 14 + regH / 2 + 4 },
      }
    }
    const padT = 30
    const padB = 14
    const padL = 8
    const regW = 44
    const laneW = Math.min(110, (W - padL - regW - 14) / lanes)
    const th = Math.min(42, laneW - 10)
    const left = padL + Math.max(0, (W - padL - regW - 14 - laneW * lanes) / 2)
    const a0 = padT
    const a1 = H - padB
    return {
      W,
      H,
      vertical,
      th,
      pos: (tm) => a0 + (tm / span) * (a1 - a0),
      time: (px) => ((px - a0) / (a1 - a0)) * span,
      cross: (lane) => left + laneW * (lane + 0.5),
      laneSize: laneW,
      regCross: left + laneW * lanes + 14 + regW / 2,
      regTh: regW - 8,
      axis0: a0,
      axis1: a1,
      crossStart: left,
      crossEnd: left + laneW * lanes + 14 + regW,
      labelAt: (lane) => ({ x: left + laneW * (lane + 0.5), y: 18, anchor: "middle" }),
      regLabel: { x: left + laneW * lanes + 14 + regW / 2, y: 18, anchor: "middle" },
    }
  }

  /** A rect covering [t0, t1] along the time axis, `th` thick, centred on `c` across it. */
  function span2rect(t0, t1, c, th) {
    const p0 = L.pos(t0)
    const p1 = L.pos(t1)
    return L.vertical
      ? { x: c - th / 2, y: p0, width: th, height: Math.max(0, p1 - p0) }
      : { x: p0, y: c - th / 2, width: Math.max(0, p1 - p0), height: th }
  }

  /** Where a dot sits for time `tm` on a lane (the track runs below the label in landscape). */
  const dotXY = (tm, lane) =>
    L.vertical ? { x: L.cross(lane), y: L.pos(tm) } : { x: L.pos(tm), y: L.cross(lane) + L.th * 0.16 }

  function build() {
    L = measure()
    parts = {}
    const str = s()
    root.replaceChildren()
    root.setAttribute("viewBox", `0 0 ${L.W} ${L.H}`)
    root.setAttribute("role", "group")
    root.setAttribute("aria-label", L.vertical ? str.boardV : str.board)

    const defs = svg("defs") // per-op fades for timed-out bars
    root.append(defs)

    // faint time grid
    const grid = svg("g", { class: "grid", "aria-hidden": "true" })
    for (let tm = 1; tm < h.end; tm++) {
      const p = L.pos(tm)
      grid.append(
        L.vertical
          ? svg("line", { x1: L.crossStart, x2: L.crossEnd, y1: p, y2: p })
          : svg("line", { x1: p, x2: p, y1: L.crossStart, y2: L.crossEnd }),
      )
    }
    root.append(grid)

    // lane labels
    const labels = svg("g", { class: "lane-labels", "aria-hidden": "true" })
    for (let c = 0; c < lanes; c++) {
      const a = L.labelAt(c)
      labels.append(svg("text", { x: a.x, y: a.y, "text-anchor": a.anchor ?? "start" }, str.client(c + 1)))
    }
    const rl = L.regLabel
    labels.append(svg("text", { x: rl.x, y: rl.y, "text-anchor": rl.anchor ?? "start", class: "reg-label" }, str.reg))
    root.append(labels)

    // register band, refilled by update()
    parts.reg = svg("g", { class: "register", "aria-hidden": "true" })
    root.append(parts.reg)

    // guide line + read probe, shown for the active dot
    parts.guide = svg("line", { class: "guide", "aria-hidden": "true" })
    parts.probe = svg("line", { class: "probe", "aria-hidden": "true" })
    root.append(parts.guide, parts.probe)

    for (const op of h.ops) {
      const g = svg("g", { class: `op kind-${op.kind}` })
      const endT = op.res ?? Math.min(h.end, op.inv + TIMEOUT_SPAN)
      const c = L.cross(op.client)
      // a timed-out bar is one rect to the end of time, solid for TIMEOUT_SPAN, then fading out
      const bar = svg("rect", { class: "bar", rx: 9, ...span2rect(op.inv, op.res ?? h.end, c, L.th) })
      g.append(bar)
      if (op.res == null) {
        const solid = (endT - op.inv) / (h.end - op.inv)
        const dir = { x1: 0, y1: 0, x2: L.vertical ? 0 : 1, y2: L.vertical ? 1 : 0 }
        for (const [kind, color, alpha] of [["fill", "#1b1b21", 1], ["stroke", "white", 0.15]]) {
          const grad = svg("linearGradient", { id: `${kind}-${op.id}`, ...dir })
          grad.append(
            svg("stop", { offset: solid, "stop-color": color, "stop-opacity": alpha }),
            svg("stop", { offset: 1, "stop-color": color, "stop-opacity": 0 }),
          )
          defs.append(grad)
        }
        bar.style.fill = `url(#fill-${op.id})`
        bar.style.stroke = `url(#stroke-${op.id})`
        const bin = span2rect(h.end + 0.25, h.end + NEVER_SPAN - 0.1, c, L.th)
        g.append(svg("rect", { class: "bin", rx: 9, ...bin }))
        const bx = L.vertical ? bin.x + bin.width / 2 : bin.x + bin.width / 2
        const by = L.vertical ? bin.y + bin.height - 7 : bin.y + 13
        g.append(svg("text", { class: "bin-label", x: bx, y: by, "text-anchor": "middle" }, str.never))
        const tl = L.vertical ? { x: c, y: L.pos(h.end) - 8, a: "middle" } : { x: L.pos(h.end) - 6, y: c - L.th / 2 + 13, a: "end" }
        g.append(svg("text", { class: "tail-label", x: tl.x, y: tl.y, "text-anchor": tl.a }, str.noReply))
      }
      // label: an op's text at the start of its bar; a CAS shows its reported result as a drawn mark
      const lx = L.vertical ? c : L.pos(op.inv) + 9
      const ly = L.vertical ? L.pos(op.inv) + 14 : c - L.th / 2 + 14
      const label = svg("text", { class: "label", x: lx + (op.kind === "cas" && !L.vertical ? 14 : 0), y: ly, "text-anchor": L.vertical ? "middle" : "start" }, opText(op))
      g.append(label)
      if (op.kind === "cas") {
        const mx = L.vertical ? c - 5 : lx + 1
        const my = L.vertical ? ly + 5 : ly - 9
        g.append(
          svg("path", {
            class: `cas-mark ${op.ok ? "yes" : "no"}`,
            d: op.ok ? "M1 5.5 4 8.5 10 1.5" : "M1.5 1.5l8 8M9.5 1.5l-8 8",
            transform: `translate(${mx} ${my})`,
          }),
        )
      }

      // dot: a slider along the bar
      const dot = svg("g", { class: "dot", tabindex: "0", role: "slider", "aria-orientation": L.vertical ? "vertical" : "horizontal" })
      dot.append(svg("circle", { class: "halo", r: 20 }), svg("circle", { class: "core", r: 10 }), svg("text", { class: "num", "text-anchor": "middle", dy: "0.35em" }))
      g.append(dot)

      root.append(g)
      parts[op.id] = { g, bar, dot, num: dot.lastChild }

      g.addEventListener("pointerdown", (e) => startDrag(e, op))
      dot.addEventListener("keydown", (e) => onKey(e, op))
      dot.addEventListener("focus", () => setActive(op.id))
      dot.addEventListener("blur", () => !dragging && setActive(null))
      g.addEventListener("pointerenter", () => !dragging && setActive(op.id))
      g.addEventListener("pointerleave", () => !dragging && document.activeElement !== dot && setActive(null))
    }
    update()
  }

  function setActive(id) {
    active = id
    paintActive()
  }

  function timeAt(e) {
    const r = root.getBoundingClientRect()
    return L.time(L.vertical ? e.clientY - r.top : e.clientX - r.left)
  }

  function place(op, tm) {
    if (op.res == null && tm > h.end + 0.2) game.placement[op.id] = null
    else game.placement[op.id] = Math.min(barEnd(h, op), Math.max(op.inv, tm))
    hooks.change()
  }

  function startDrag(e, op) {
    if (game.done || game.locked.has(op.id) || e.button > 0) return
    e.preventDefault()
    const target = e.currentTarget
    target.setPointerCapture(e.pointerId)
    dragging = op.id
    setActive(op.id)
    parts[op.id].dot.focus({ preventScroll: true })
    root.classList.add("dragging")
    place(op, timeAt(e))
    const move = (ev) => place(op, timeAt(ev))
    const up = () => {
      target.removeEventListener("pointermove", move)
      target.removeEventListener("pointerup", up)
      target.removeEventListener("pointercancel", up)
      dragging = null
      root.classList.remove("dragging")
      tone(330, 0.05, { type: "sine", gain: 0.03 })
      hooks.commit()
    }
    target.addEventListener("pointermove", move)
    target.addEventListener("pointerup", up)
    target.addEventListener("pointercancel", up)
  }

  function onKey(e, op) {
    if (game.done || game.locked.has(op.id)) return
    const cur = game.placement[op.id]
    const step = e.shiftKey ? 0.5 : 0.1
    let next
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (cur ?? barEnd(h, op)) + step
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (cur ?? barEnd(h, op)) - step
    else if (e.key === "Home") next = op.inv
    else if (e.key === "End") next = barEnd(h, op)
    else if ((e.key === "n" || e.key === "N" || e.key === "Delete") && op.res == null) next = cur == null ? op.inv + 0.5 : Infinity
    else return
    e.preventDefault()
    e.stopPropagation()
    place(op, next === Infinity ? h.end + 1 : next)
    hooks.commit()
  }

  function update() {
    const res = check(h, game.placement)
    const order = orderOf(h, game.placement)
    const str = s()
    for (const op of h.ops) {
      const p = parts[op.id]
      const st = res.status[op.id]
      const at = game.placement[op.id]
      p.g.classList.toggle("bad", st === "bad")
      p.g.classList.toggle("good", st === "ok" && op.kind !== "w")
      p.g.classList.toggle("skip", st === "skip")
      p.g.classList.toggle("locked", game.locked.has(op.id))
      const xy = at == null ? binXY(op) : dotXY(at, op.client)
      p.dot.setAttribute("transform", `translate(${xy.x} ${xy.y})`)
      const k = order.indexOf(op) + 1
      p.num.textContent = at == null ? "" : String(k)
      p.dot.setAttribute("aria-label", opAria(op) + (game.locked.has(op.id) ? `, ${str.pinned}` : ""))
      p.dot.setAttribute("aria-valuemin", fmt(op.inv))
      p.dot.setAttribute("aria-valuemax", fmt(barEnd(h, op)))
      p.dot.setAttribute("aria-valuenow", fmt(at ?? barEnd(h, op)))
      p.dot.setAttribute("aria-valuetext", at == null ? str.neverAria : str.at(fmt(at), k, order.length))
      p.dot.setAttribute("aria-disabled", game.locked.has(op.id) || game.done ? "true" : "false")
    }
    paintRegister(res.track)
    paintActive()
    return res
  }

  function binXY(op) {
    return dotXY(h.end + NEVER_SPAN / 2 + 0.07, op.client)
  }

  function paintRegister(track) {
    const g = parts.reg
    g.replaceChildren()
    const segs = track.map((p, i) => ({ value: p.value, t0: p.at, t1: i + 1 < track.length ? track[i + 1].at : h.end }))
    for (const seg of segs) {
      const r = span2rect(seg.t0, seg.t1, L.regCross, L.regTh)
      const inset = 1.5
      const rect = L.vertical
        ? { x: r.x, y: r.y + inset, width: r.width, height: Math.max(0, r.height - inset * 2) }
        : { x: r.x + inset, y: r.y, width: Math.max(0, r.width - inset * 2), height: r.height }
      const box = svg("rect", { rx: 6, ...rect, "data-t0": seg.t0, "data-t1": seg.t1 })
      g.append(box)
      const room = L.vertical ? rect.height : rect.width
      if (room >= 16) {
        g.append(
          svg(
            "text",
            { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, "text-anchor": "middle", dy: "0.35em" },
            String(seg.value),
          ),
        )
      }
    }
  }

  function paintActive() {
    if (!parts.guide) return // a rebuild removed the focused dot; its blur lands mid-build
    const op = active && h.ops.find((o) => o.id === active)
    const at = op && game.placement[op.id]
    const show = op && at != null
    parts.guide.style.display = show ? "" : "none"
    parts.probe.style.display = show && op.kind !== "w" ? "" : "none"
    for (const box of parts.reg.querySelectorAll("rect")) box.classList.remove("probed", "mismatch")
    if (!show) return
    const p = L.pos(at)
    const xy = dotXY(at, op.client)
    if (L.vertical) {
      Object.entries({ x1: L.crossStart, x2: L.crossEnd, y1: p, y2: p }).forEach(([k, v]) => parts.guide.setAttribute(k, v))
      Object.entries({ x1: xy.x, x2: L.regCross - L.regTh / 2, y1: p, y2: p }).forEach(([k, v]) => parts.probe.setAttribute(k, v))
    } else {
      Object.entries({ x1: p, x2: p, y1: L.crossStart, y2: L.crossEnd }).forEach(([k, v]) => parts.guide.setAttribute(k, v))
      Object.entries({ x1: p, x2: p, y1: xy.y, y2: L.regCross - L.regTh / 2 }).forEach(([k, v]) => parts.probe.setAttribute(k, v))
    }
    if (op.kind === "w") return
    const bad = parts[op.id].g.classList.contains("bad")
    for (const box of parts.reg.querySelectorAll("rect")) {
      // the value this op saw: the segment holding the moment just before its dot
      if (+box.dataset.t0 < at && at <= +box.dataset.t1 + 1e-9) box.classList.add("probed", ...(bad ? ["mismatch"] : []))
    }
    if (bad) parts.probe.classList.add("mismatch")
    else parts.probe.classList.remove("mismatch")
  }

  /** The win: a scan line walks the timeline and each dot chimes as it passes. */
  function sweep(fast = false) {
    if (reducedMotion()) return Promise.resolve()
    const order = orderOf(h, game.placement)
    const line = svg("line", { class: "sweep", "aria-hidden": "true" })
    root.append(line)
    const dur = fast ? 520 : 1000
    const t0 = performance.now()
    let fired = 0
    return new Promise((resolve) => {
      const frame = (now) => {
        const k = Math.min(1, (now - t0) / dur)
        const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
        const tm = e * h.end
        const p = L.pos(tm)
        if (L.vertical) Object.entries({ x1: L.crossStart, x2: L.crossEnd, y1: p, y2: p }).forEach(([a, v]) => line.setAttribute(a, v))
        else Object.entries({ x1: p, x2: p, y1: L.crossStart, y2: L.crossEnd }).forEach(([a, v]) => line.setAttribute(a, v))
        while (fired < order.length && game.placement[order[fired].id] <= tm) {
          const dot = parts[order[fired].id].dot
          dot.classList.remove("pop")
          void dot.getBoundingClientRect() // restart the keyframes
          dot.classList.add("pop")
          tone(RUN[fired % RUN.length], 0.22, { type: "sine", gain: 0.045 })
          fired++
        }
        if (k < 1) requestAnimationFrame(frame)
        else {
          line.remove()
          resolve()
        }
      }
      requestAnimationFrame(frame)
    })
  }

  function markBug(ids) {
    root.classList.add("bugview")
    for (const op of h.ops) parts[op.id].g.classList.toggle("core", ids.includes(op.id))
  }

  function flag(id) {
    parts[id]?.g.classList.add("flagged")
  }

  /** Glide every dot to a placement (the reveal after a timeout). */
  function glideTo(placement) {
    root.classList.add("gliding")
    Object.assign(game.placement, placement)
    update()
    setTimeout(() => root.classList.remove("gliding"), 600)
  }

  const ro = new ResizeObserver(() => !dragging && build())
  ro.observe(host)
  build()

  return {
    update,
    sweep,
    markBug,
    flag,
    glideTo,
    rebuild: build,
    focusFirst: () => {
      const id = h.ops.find((o) => !game.locked.has(o.id))?.id
      if (id) parts[id].dot.focus({ preventScroll: true })
    },
    destroy: () => {
      ro.disconnect()
      root.remove()
    },
  }
}

/* --------------------------------------------------------------- screens */

let current = null // { render() } for the screen on show; reruns on language change

function mount(screen) {
  closeSheet(true)
  current?.destroy?.()
  current = screen
  screen.render()
}

onLang(() => {
  const keepSheet = sheetOpen()
  current?.render(keepSheet)
})

function topBar({ title, sub, onBack, actions = [] }) {
  const str = s()
  return el(
    "header",
    { class: "bar" },
    onBack ? el("button", { class: "btn icon", type: "button", "aria-label": str.back, title: str.back, onclick: onBack }, icon("back")) : homeLink("utkuOS"),
    el("div", { class: "title" }, el("h1", {}, title), sub ? el("p", {}, sub) : null),
    ...actions,
    muteButton(S),
  )
}

/* ---------- menu ---------- */

function menuScreen() {
  return {
    render() {
      const str = s()
      const done = LEVELS.filter((l) => progress[l.key]).length
      const stars = LEVELS.reduce((n, l) => n + (progress[l.key] ?? 0), 0)
      const best = store.get("linearize:best", 0)
      app.replaceChildren(
        topBar({ title: str.title }),
        el(
          "main",
          { class: "stage menu" },
          el(
            "div",
            { class: "menu-inner" },
            demo(),
            el("h2", { class: "menu-title" }, str.title),
            el("p", { class: "pitch" }, str.pitch),
            el(
              "div",
              { class: "modes" },
              modeRow(str.campaign, str.campaignSub, `${done}/${LEVELS.length} · ${stars}/${LEVELS.length * 3}`, () => levelPicker(), true),
              modeRow(str.oncall, str.oncallSub, best ? `${str.best} ${best}` : "", () => mount(oncallScreen())),
              modeRow(str.rules, "", "", () => rulesSheet()),
            ),
            el(
              "p",
              { class: "footnote" },
              `${str.inspired} `,
              el("a", { href: "https://github.com/Urthella/tiny-kv-raft", target: "_blank", rel: "noopener" }, "tiny-kv-raft"),
            ),
          ),
        ),
      )
    },
  }
}

function modeRow(title, sub, meta, onclick, primary = false) {
  return el(
    "button",
    { class: `mode${primary ? " primary" : ""}`, type: "button", onclick },
    el("span", { class: "mode-text" }, el("span", { class: "mode-title" }, title), sub ? el("span", { class: "mode-sub" }, sub) : null),
    meta ? el("span", { class: "mode-meta mono" }, meta) : null,
    icon("next"),
  )
}

/** The mechanism, playing itself: a read's dot slides past the write and turns from wrong to right. */
function demo() {
  const root = svg("svg", { class: "demo", viewBox: "0 0 320 96", "aria-hidden": "true" })
  root.append(
    svg("rect", { class: "d-bar", x: 20, y: 10, width: 190, height: 34, rx: 9 }),
    svg("text", { class: "d-label", x: 30, y: 24 }, "w 1"),
    svg("rect", { class: "d-bar d-read", x: 90, y: 54, width: 210, height: 34, rx: 9 }),
    svg("text", { class: "d-label", x: 100, y: 68 }, "r → 1"),
    svg("circle", { class: "d-dot d-w", cx: 120, cy: 32, r: 8 }),
    svg("circle", { class: "d-dot d-r", cx: 104, cy: 76, r: 8 }),
  )
  return root
}

function levelPicker() {
  const str = s()
  const firstOpen = LEVELS.findIndex((l) => !progress[l.key])
  const grid = el(
    "ol",
    { class: "levels" },
    LEVELS.map((lv, i) => {
      const unlocked = i === 0 || progress[LEVELS[i - 1].key]
      const got = progress[lv.key] ?? 0
      return el(
        "li",
        {},
        el(
          "button",
          {
            class: `level${got ? " cleared" : ""}${i === firstOpen ? " next" : ""}`,
            type: "button",
            disabled: !unlocked,
            "aria-label": `${str.levelOf(i + 1)}: ${str.lv[lv.key].title}${got ? `, ${str.stars(got)}` : ""}`,
            autofocus: i === Math.max(0, firstOpen) ? true : null,
            onclick: () => mount(levelScreen(i)),
          },
          el("span", { class: "level-num mono" }, String(i + 1)),
          el("span", { class: "level-name" }, str.lv[lv.key].title),
          el("span", { class: "level-stars" }, [0, 1, 2].map((k) => starIcon(k < got))),
        ),
      )
    }),
  )
  showSheet(
    app.querySelector(".stage"),
    el(
      "div",
      { class: "card wide" },
      el("div", { class: "card-head" }, el("h2", {}, str.levels), closeButton()),
      grid,
    ),
    { onClose: () => closeSheet() },
  )
}

function starIcon(on) {
  const n = icon("star")
  n.classList.add("star", ...(on ? ["on"] : []))
  return n
}

function closeButton() {
  const str = s()
  return el("button", { class: "btn icon", type: "button", "aria-label": str.close, title: str.close, onclick: () => closeSheet() }, icon("x"))
}

function rulesSheet() {
  const str = s()
  showSheet(
    app.querySelector(".stage"),
    el(
      "div",
      { class: "card" },
      el("div", { class: "card-head" }, el("h2", {}, str.rulesTitle), closeButton()),
      el(
        "ol",
        { class: "rules" },
        str.rulesList.map((line) => el("li", {}, line)),
      ),
      el("p", { class: "keys muted" }, str.keys),
    ),
    { onClose: () => closeSheet() },
  )
}

/* ---------- a history on the board: shared by campaign and on-call ---------- */

function newGame(history) {
  return { history, placement: initialPlacement(history), locked: new Set(), hints: 0, falseAlarms: 0, done: false }
}

/** Pin one dot from a comfortable solution, or point at the bug. */
function spendHint(game, board, stage) {
  const str = s()
  const sol = solve(game.history, GAP)
  if (!sol) {
    const ex = explain(game.history)
    const id = ex.ids.find((i) => !game.locked.has(i)) ?? ex.ids[0]
    game.locked.add(id)
    board.flag(id)
    game.hints++
    toast(stage, str.hintBug)
    return
  }
  // the first dot in solution order that isn't already where it should be
  const order = orderOf(game.history, sol).map((o) => o.id)
  const id = order.find((i) => !game.locked.has(i) && Math.abs((game.placement[i] ?? Infinity) - sol[i]) > 0.05)
  if (!id) return toast(stage, str.noHint)
  game.placement[id] = sol[id]
  game.locked.add(id)
  game.hints++
  board.update()
  toast(stage, str.hintPinned)
}

/* ---------- campaign level ---------- */

function levelScreen(index) {
  const lv = LEVELS[index]
  const game = newGame(lv.history)
  let board = null
  let status = null

  const stars = () => Math.max(1, 3 - game.hints - game.falseAlarms)

  function onCommit() {
    const res = board.update()
    if (res.ok && !game.done) win()
  }

  async function win() {
    game.done = true
    board.update()
    await board.sweep()
    const got = stars()
    progress[lv.key] = Math.max(progress[lv.key] ?? 0, got)
    store.set("linearize:progress", progress)
    resultSheet({ kind: "win", got })
  }

  function report() {
    if (game.done) return
    const str = s()
    if (solve(game.history)) {
      game.falseAlarms++
      const btn = app.querySelector(".report")
      btn?.classList.remove("shake")
      void btn?.offsetWidth
      btn?.classList.add("shake")
      tone(140, 0.28, { type: "sawtooth", gain: 0.035, slide: 0.7 })
      toast(app.querySelector(".stage"), str.falseAlarm)
      return
    }
    game.done = true
    const ex = explain(game.history)
    game.lastBug = ex.ids
    board.markBug(ex.ids)
    board.update()
    tone(392, 0.16, { gain: 0.06 })
    tone(311.13, 0.32, { gain: 0.06, delay: 0.14 })
    const got = stars()
    progress[lv.key] = Math.max(progress[lv.key] ?? 0, got)
    store.set("linearize:progress", progress)
    resultSheet({ kind: "bug", got, ex })
  }

  function resultSheet({ kind, got, ex }) {
    const str = s()
    const last = index === LEVELS.length - 1
    const body =
      kind === "win"
        ? [
            el("p", { class: "muted" }, str.winBody),
            el(
              "ol",
              { class: "order mono" },
              orderOf(game.history, game.placement).map((op) => el("li", {}, opText(op))),
            ),
          ]
        : [
            el(
              "p",
              { class: "muted" },
              ex.kind === "phantom"
                ? str.phantomBody(game.history.ops.find((o) => o.id === ex.ids[0]).value)
                : str.conflictBody(ex.ids.length),
            ),
          ]
    showSheet(
      app.querySelector(".stage"),
      el(
        "div",
        { class: `card result ${kind}` },
        el("div", { class: "result-head" }, el("h2", {}, kind === "win" ? str.winTitle : str.bugTitle), el("span", { class: "level-stars big", role: "img", "aria-label": str.stars(got) }, [0, 1, 2].map((k) => starIcon(k < got)))),
        ...body,
        last
          ? el("p", { class: "done-note" }, el("strong", {}, str.allDone), " ", str.allDoneBody)
          : null,
        el(
          "div",
          { class: "actions" },
          last
            ? el("button", { class: "btn primary", type: "button", autofocus: true, onclick: () => mount(oncallScreen()) }, str.goOncall)
            : el("button", { class: "btn primary", type: "button", autofocus: true, onclick: () => mount(levelScreen(index + 1)) }, str.next, icon("next")),
          el("button", { class: "btn", type: "button", onclick: () => mount(menuScreen()) }, str.toMenu),
        ),
      ),
    ).classList.add("docked")
  }

  function onKeys(e) {
    if (sheetOpen() || e.target.closest?.("input, textarea")) return
    const k = e.key.toLowerCase()
    if (k === "h") hint()
    else if (k === "r") reset()
    else if (k === "b") report()
  }

  function hint() {
    if (game.done) return
    spendHint(game, board, app.querySelector(".stage"))
    status()
    onCommit()
  }

  function reset() {
    if (game.done) return
    const init = initialPlacement(game.history)
    for (const op of game.history.ops) if (!game.locked.has(op.id)) game.placement[op.id] = init[op.id]
    board.update()
    status()
  }

  addEventListener("keydown", onKeys)
  return {
    render(keepSheet) {
      const str = s()
      const meta = str.lv[lv.key]
      const sheetEl = keepSheet ? app.querySelector(".sheet") : null
      board?.destroy()
      const host = el("div", { class: "board-host" })
      const statusEl = el("p", { class: "status", role: "status", "aria-live": "polite" })
      app.replaceChildren(
        topBar({
          title: `${index + 1} · ${meta.title}`,
          onBack: () => mount(menuScreen()),
          actions: [
            el("button", { class: "btn icon", type: "button", "aria-label": str.hint, title: `${str.hint} (H)`, onclick: hint }, icon("hint")),
            el("button", { class: "btn icon", type: "button", "aria-label": str.reset, title: `${str.reset} (R)`, onclick: reset }, icon("reset")),
            el("button", { class: "btn report", type: "button", title: `${str.report} (B)`, onclick: report }, icon("bug"), el("span", { class: "long" }, str.report), el("span", { class: "short" }, str.reportShort)),
          ],
        }),
        el("main", { class: "stage play" }, el("p", { class: "brief" }, meta.goal), host, statusEl),
      )
      status = () => {
        const res = check(game.history, game.placement)
        const counted = game.history.ops.filter((o) => o.kind !== "w")
        const ok = counted.filter((o) => res.status[o.id] === "ok").length
        statusEl.textContent = res.ok ? str.statusAll : str.status(ok, counted.length)
        statusEl.classList.toggle("all", res.ok)
      }
      board = createBoard(host, game, {
        change: () => {
          board?.update()
          status()
        },
        commit: () => {
          status()
          onCommit()
        },
      })
      status()
      if (game.done && game.lastBug) board.markBug(game.lastBug)
      if (sheetEl) app.querySelector(".stage").append(sheetEl)
      if (!keepSheet && index === 0) setTimeout(() => board.focusFirst(), 50)
    },
    destroy() {
      board?.destroy()
      removeEventListener("keydown", onKeys)
    },
  }
}

/* ---------- on-call ---------- */

function oncallParams(k, rand) {
  return {
    clients: Math.min(2 + Math.floor(k / 3), 5),
    ops: Math.min(4 + k, 12),
    cas: k >= 3 ? 0.25 : 0,
    timeouts: k >= 5 && rand() < 0.5 ? 1 : 0,
    bug: k > 0 && rand() < 0.35,
    gap: GAP,
  }
}

function oncallScreen() {
  const day = today()
  let k = 0
  let pagers = 3
  let cleared = 0
  let game = null
  let board = null
  let deadline = 0
  let limit = 0
  let pausedAt = 0
  let raf = 0
  let busy = false // between histories: the reveal or the next deal
  let started = false
  const seen = { cas: false, timeout: false }

  const els = {}

  function deal() {
    const rand = rng(seedOf(`linearize:${day}:${k}`))
    const p = oncallParams(k, rand)
    game = newGame(generate(seedOf(`linearize:${day}:${k}:h`), p))
    game.bug = p.bug
    limit = Math.max(30, 75 - 4 * k) * 1000
    deadline = performance.now() + limit
    els.timerWrap.setAttribute("aria-valuemax", limit / 1000)
    busy = false
    mountBoard()
    const str = s()
    if (!seen.cas && game.history.ops.some((o) => o.kind === "cas")) {
      seen.cas = true
      explainNew(str.newCas)
    } else if (!seen.timeout && game.history.ops.some((o) => o.res == null)) {
      seen.timeout = true
      explainNew(str.newTimeout)
    }
  }

  function explainNew(text) {
    pause()
    const str = s()
    showSheet(
      els.stage,
      el("div", { class: "card" }, el("p", {}, text), el("div", { class: "actions" }, el("button", { class: "btn primary", type: "button", autofocus: true, onclick: () => (closeSheet(), resume()) }, str.gotIt))),
      { onClose: () => (closeSheet(), resume()) },
    )
  }

  function mountBoard() {
    board?.destroy()
    board = createBoard(els.host, game, {
      change: () => board?.update(),
      commit: () => {
        const res = board.update()
        if (res.ok && !game.done && !busy) solved()
      },
    })
    hud()
  }

  async function solved() {
    game.done = true
    busy = true
    board.update()
    cleared++
    hud()
    toast(els.stage, s().solvedCall, 1200)
    await board.sweep(true)
    k++
    deal()
  }

  function report() {
    if (!started || game.done || busy || sheetOpen()) return
    const str = s()
    if (solve(game.history)) {
      const btn = app.querySelector(".report")
      btn?.classList.remove("shake")
      void btn?.offsetWidth
      btn?.classList.add("shake")
      tone(140, 0.28, { type: "sawtooth", gain: 0.035, slide: 0.7 })
      losePager(str.falseAlarmCall)
      return
    }
    game.done = true
    busy = true
    board.markBug(explain(game.history).ids)
    board.update()
    tone(392, 0.16, { gain: 0.06 })
    tone(311.13, 0.32, { gain: 0.06, delay: 0.14 })
    cleared++
    hud()
    toast(els.stage, str.bugCall, 1200)
    setTimeout(() => {
      k++
      deal()
    }, reducedMotion() ? 700 : 1400)
  }

  function losePager(text) {
    pagers--
    hud()
    tone(988, 0.08, { type: "square", gain: 0.03 })
    tone(988, 0.08, { type: "square", gain: 0.03, delay: 0.14 })
    if (text) toast(els.stage, text)
    if (pagers <= 0) end()
  }

  function timeUp() {
    const str = s()
    game.done = true
    busy = true
    const sol = solve(game.history, GAP) ?? solve(game.history)
    if (sol) board.glideTo(sol)
    else board.markBug(explain(game.history).ids)
    board.update()
    losePager(sol ? str.wasFine : str.wasBug)
    if (pagers > 0)
      setTimeout(() => {
        k++
        deal()
      }, 1900)
  }

  function tick() {
    if (!started) return
    if (!pausedAt && !busy && !game.done) {
      const left = deadline - performance.now()
      els.timer.style.transform = `scaleX(${Math.max(0, left / limit)})`
      els.timer.classList.toggle("low", left < 10000)
      const secs = Math.ceil(left / 1000)
      if (secs !== els.lastSecs) {
        els.lastSecs = secs
        els.timerWrap.setAttribute("aria-valuenow", Math.max(0, secs))
        els.timerWrap.setAttribute("aria-valuetext", s().secondsLeft(Math.max(0, secs)))
        if (secs <= 5 && secs > 0) tone(1400, 0.03, { type: "sine", gain: 0.02 })
      }
      if (left <= 0) timeUp()
    }
    raf = requestAnimationFrame(tick)
  }

  function pause() {
    if (!pausedAt) pausedAt = performance.now()
  }

  function resume() {
    if (!pausedAt) return
    deadline += performance.now() - pausedAt
    pausedAt = 0
  }

  const onVis = () => (document.hidden ? pause() : !sheetOpen() && resume())

  function hud() {
    const str = s()
    if (!els.pagers) return
    els.pagers.replaceChildren(...[0, 1, 2].map((i) => {
      const n = icon("pager")
      n.classList.toggle("spent", i >= pagers)
      return n
    }))
    els.pagers.setAttribute("aria-label", str.pagersLeft(pagers))
    els.score.textContent = `${cleared} ${str.cleared}`
  }

  function end() {
    started = false
    cancelAnimationFrame(raf)
    const str = s()
    const best = store.get("linearize:best", 0)
    const isBest = cleared > best
    if (isBest) store.set("linearize:best", cleared)
    const url = `${location.origin}/desktop?path=${encodeURIComponent("~/games/linearize.html")}`
    const shareBtn = el("button", { class: "btn", type: "button" }, icon("share"), str.share)
    shareBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(str.shareText(cleared, day, url))
        toast(els.stage, str.copied)
      } catch {
        // clipboard blocked (permissions policy): nothing to do
      }
    })
    setTimeout(
      () =>
        showSheet(
          els.stage,
          el(
            "div",
            { class: "card result" },
            el("div", { class: "result-head" }, el("h2", {}, str.shiftOver), isBest ? el("span", { class: "badge" }, str.newBest) : null),
            el("p", { class: "score-big mono" }, String(cleared)),
            el("p", { class: "muted" }, str.shiftOverBody(cleared)),
            el(
              "div",
              { class: "actions" },
              el("button", { class: "btn primary", type: "button", autofocus: true, onclick: () => mount(oncallScreen()) }, icon("reset"), str.start),
              shareBtn,
              el("button", { class: "btn", type: "button", onclick: () => mount(menuScreen()) }, str.toMenu),
            ),
          ),
        ),
      900,
    )
  }

  function onKeys(e) {
    if (sheetOpen()) return
    const key = e.key.toLowerCase()
    if (key === "b") report()
  }

  addEventListener("keydown", onKeys)
  document.addEventListener("visibilitychange", onVis)
  return {
    render(keepSheet) {
      const str = s()
      const sheetEl = keepSheet ? app.querySelector(".sheet") : null
      els.host = el("div", { class: "board-host" })
      els.timer = el("div", { class: "timer-fill" })
      els.timerWrap = el("div", { class: "timer", role: "progressbar", "aria-label": str.oncall, "aria-valuemin": 0, "aria-valuemax": 75 }, els.timer)
      els.pagers = el("span", { class: "pagers", role: "img" })
      els.score = el("span", { class: "score mono" })
      app.replaceChildren(
        topBar({
          title: str.oncall,
          sub: str.shift(day),
          onBack: () => mount(menuScreen()),
          actions: [els.pagers, els.score, el("button", { class: "btn report", type: "button", title: `${str.report} (B)`, onclick: report }, icon("bug"), el("span", { class: "long" }, str.report), el("span", { class: "short" }, str.reportShort))],
        }),
        els.timerWrap,
        (els.stage = el("main", { class: "stage play" }, els.host)),
      )
      if (game) mountBoard()
      hud()
      if (sheetEl) els.stage.append(sheetEl)
      if (!started && !keepSheet && !game) {
        showSheet(
          els.stage,
          el(
            "div",
            { class: "card" },
            el("div", { class: "card-head" }, el("h2", {}, str.oncall)),
            el("p", { class: "muted" }, str.oncallRules),
            el("div", { class: "actions" }, el("button", { class: "btn primary", type: "button", autofocus: true, onclick: begin }, str.start)),
          ),
        )
      }
    },
    destroy() {
      started = false
      cancelAnimationFrame(raf)
      board?.destroy()
      removeEventListener("keydown", onKeys)
      document.removeEventListener("visibilitychange", onVis)
    },
  }

  function begin() {
    closeSheet()
    started = true
    deal()
    raf = requestAnimationFrame(tick)
  }
}

mount(menuScreen())
