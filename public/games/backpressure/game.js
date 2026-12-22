// Backpressure: the screens. Rules live in logic.js; this file draws them and takes input.

import { COST, MAX_ATTEMPTS, WAVES, createRun, deadLetter, pickUpgrade, setBreaker, setConcurrency, step } from "./logic.js"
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
  t,
  tone,
} from "../shared/kit.js"

const TICK = 0.05 // the logic always steps in 50 ms ticks, so a run is the same on every screen

/* ---------------------------------------------------------------- strings */

const S = {
  en: {
    title: "Backpressure",
    pitch: "You're on call for a job queue in front of a flaky API. Retries, rate limits, bad payloads, an outage, then launch day. Keep the error budget above zero.",
    start: "Start shift",
    startSub: "Six waves, then overtime",
    rules: "How it works",
    best: (w, n) => `best: wave ${w}, ${n} jobs`,
    back: "Back",
    mute: "Mute",
    unmute: "Unmute",
    pause: "Pause",
    resume: "Resume",
    paused: "Paused",
    queue: "Queue",
    workers: "Workers",
    api: "API",
    budget: "Error budget",
    concurrency: "Concurrency",
    fewer: "Fewer workers",
    more: "More workers",
    breaker: "Circuit breaker",
    open: "Open",
    closed: "Closed",
    breakerHint: "Open it to stop calling a dead API",
    probes: "Probes",
    quota: "Quota",
    perSec: (n) => `${n.toFixed(1)}/s`,
    health: "Error rate",
    idle: "idle",
    held: "held",
    stopped: "breaker open",
    dlq: "Dead letters",
    done: "Done",
    shed: "Shed",
    expired: "Expired",
    lost: "Lost",
    draining: "draining",
    wave: (n) => `Wave ${n}`,
    overtime: (k) => `Overtime ${k}`,
    go: "Go",
    chip: (j, state) => `Job ${j.id}${state}. Activate to dead-letter it.`,
    chipRetry: (n) => `, retrying, attempt ${n} of ${MAX_ATTEMPTS}`,
    chipPoison: ", bad payload (422)",
    codes: { 200: "OK", 422: "422 bad payload", 429: "429 too many", 503: "503 unavailable" },
    waves: {
      monday: {
        title: "Monday",
        tip: "Jobs arrive in the queue, workers call the API. Every failure eats error budget: dropped requests, expired jobs, lost data. Click a job to send it to the dead-letter queue.",
      },
      flaky: {
        title: "Flaky",
        tip: "The API now fails about one call in five. Failed calls retry by themselves, with exponential backoff. Watch the amber ones come back.",
      },
      payloads: {
        title: "Bad payloads",
        tip: "Some jobs can never succeed. A 422 turns them red. Dead-letter them before they retry, or each one burns five calls. A good job in the dead-letter queue is lost data.",
      },
      ratelimit: {
        title: "Rate limited",
        tip: "The API allows fewer calls per second now. Calls over the quota bounce with a 429 and burn an attempt. Turn concurrency down until the 429s stop.",
      },
      outage: {
        title: "Outage",
        tip: "The API will go down. Calling a dead API turns every job into lost data. Open the circuit breaker, and close it when the probes come back green.",
      },
      launch: { title: "Launch day", tip: "Everything at once, at launch-day traffic. Good luck." },
      overtime: { title: "Overtime", tip: "It only gets worse from here. How long can you hold?" },
    },
    cleared: (n) => `Wave ${n} cleared`,
    pick: "Pick one upgrade",
    waveSummary: (d) => `${d.completed} done · ${d.dropped} shed · ${d.expired} expired · ${d.lost} lost`,
    up: {
      worker: ["+1 worker", "Another worker slot, and concurrency up by one."],
      queue: ["Bigger queue", "Six more queue slots before you start shedding requests."],
      quota: ["Higher quota", "Negotiate 1.5 more calls per second and a bigger burst."],
      speed: ["Faster workers", "Every call takes 15% less time."],
      autodlq: ["Auto dead-letter", "Jobs that get a 4xx go straight to the dead-letter queue."],
      jitter: ["Retry jitter", "Spread retries out so they don't all come back at once."],
      breaker: ["Auto breaker", "Trips after four 5xx in a row, closes itself on a good probe."],
    },
    pm: "Postmortem",
    pmImpact: (s) => `Impact: ${s.dropped} requests shed, ${s.expired} jobs expired, ${s.lost} jobs lost.`,
    pmCleared: (n) => (n === 1 ? "You held the queue through 1 wave." : `You held the queue through ${n} waves.`),
    pmRoot: "Root cause",
    roots: {
      lost: "Retries ran out while the API was failing. Jobs were lost for good.",
      storms: "Bad payloads were retried until they gave up, hammering the API on the way.",
      dropped: "The queue filled up and new requests were turned away.",
      expired: "Jobs waited longer than anyone was willing to wait.",
    },
    pmActions: "Action items",
    actions: {
      lost: "Open the circuit breaker sooner during the next outage.",
      storms: "Dead-letter 422s on sight, or automate it.",
      dropped: "Buy capacity: workers, speed or a bigger queue.",
      expired: "Find the bottleneck: is it workers, quota or the breaker?",
      throttled: "Respect the rate limit: fewer workers, or jitter.",
    },
    pmStats: (s) => [
      ["done", s.completed],
      ["retries", s.retries],
      ["429s", s.throttled],
      ["dead-lettered", s.quarantined],
    ],
    again: "New shift",
    menu: "Menu",
    newBest: "New best",
    rulesTitle: "How it works",
    rulesList: [
      "Jobs wait in the queue. Each has a deadline: the bar under it.",
      "Workers take jobs and call the API. Failures retry with exponential backoff, up to five attempts.",
      "A full queue sheds new requests (−1). An expired job costs −2, a bad payload that retries to the end −3, a lost job −5.",
      "Your levers: dead-letter bad jobs, set concurrency, and the circuit breaker. Pick an upgrade after every wave.",
    ],
    keys: "Keyboard: Tab to a job and Enter dead-letters it, D dead-letters the first red job, [ and ] set concurrency, B flips the breaker, P pauses.",
    close: "Close",
  },
  tr: {
    title: "Backpressure",
    pitch: "Kararsız bir API'nin önündeki iş kuyruğunda nöbettesin. Yeniden denemeler, hız sınırları, bozuk yükler, bir kesinti, sonra lansman günü. Hata bütçesini sıfırın üstünde tut.",
    start: "Nöbete başla",
    startSub: "Altı dalga, sonra fazla mesai",
    rules: "Nasıl işler",
    best: (w, n) => `rekor: ${w}. dalga, ${n} iş`,
    back: "Geri",
    mute: "Sesi kapat",
    unmute: "Sesi aç",
    pause: "Duraklat",
    resume: "Devam et",
    paused: "Duraklatıldı",
    queue: "Kuyruk",
    workers: "İşçiler",
    api: "API",
    budget: "Hata bütçesi",
    concurrency: "Eşzamanlılık",
    fewer: "Daha az işçi",
    more: "Daha çok işçi",
    breaker: "Devre kesici",
    open: "Açık",
    closed: "Kapalı",
    breakerHint: "Ölü bir API'yi çağırmayı durdurmak için aç",
    probes: "Yoklamalar",
    quota: "Kota",
    perSec: (n) => `${n.toFixed(1)}/sn`,
    health: "Hata oranı",
    idle: "boşta",
    held: "beklemede",
    stopped: "kesici açık",
    dlq: "Ölü mektuplar",
    done: "Biten",
    shed: "Reddedilen",
    expired: "Süresi dolan",
    lost: "Kaybolan",
    draining: "boşalıyor",
    wave: (n) => `${n}. dalga`,
    overtime: (k) => `Fazla mesai ${k}`,
    go: "Başla",
    chip: (j, state) => `İş ${j.id}${state}. Ölü mektup kuyruğuna göndermek için seç.`,
    chipRetry: (n) => `, yeniden deneniyor, ${MAX_ATTEMPTS} denemeden ${n}.`,
    chipPoison: ", bozuk yük (422)",
    codes: { 200: "OK", 422: "422 bozuk yük", 429: "429 çok fazla", 503: "503 erişilemiyor" },
    waves: {
      monday: {
        title: "Pazartesi",
        tip: "İşler kuyruğa gelir, işçiler API'yi çağırır. Her hata bütçeden yer: reddedilen istekler, süresi dolan işler, kaybolan veri. Bir işe tıklarsan ölü mektup kuyruğuna gider.",
      },
      flaky: {
        title: "Kararsız",
        tip: "API artık her beş çağrıdan birinde hata veriyor. Başarısız çağrılar üstel geri çekilmeyle kendiliğinden yeniden denenir. Turuncuların geri dönüşünü izle.",
      },
      payloads: {
        title: "Bozuk yükler",
        tip: "Bazı işler asla başarılı olamaz. 422 onları kırmızıya boyar. Yeniden denenmeden ölü mektup kuyruğuna gönder, yoksa her biri beş çağrı yakar. Ölü mektup kuyruğundaki sağlam bir iş, kaybolan veridir.",
      },
      ratelimit: {
        title: "Hız sınırı",
        tip: "API artık saniyede daha az çağrıya izin veriyor. Kotayı aşan çağrılar 429 ile geri döner ve bir deneme yakar. 429'lar bitene kadar eşzamanlılığı düşür.",
      },
      outage: {
        title: "Kesinti",
        tip: "API çökecek. Ölü bir API'yi çağırmak her işi kayıp veriye çevirir. Devre kesiciyi aç, yoklamalar yeşile dönünce kapat.",
      },
      launch: { title: "Lansman günü", tip: "Hepsi bir arada, lansman günü trafiğiyle. Bol şans." },
      overtime: { title: "Fazla mesai", tip: "Buradan sonrası hep daha kötü. Ne kadar dayanabilirsin?" },
    },
    cleared: (n) => `${n}. dalga geçildi`,
    pick: "Bir yükseltme seç",
    waveSummary: (d) => `${d.completed} biten · ${d.dropped} reddedilen · ${d.expired} süresi dolan · ${d.lost} kaybolan`,
    up: {
      worker: ["+1 işçi", "Bir işçi yuvası daha, eşzamanlılık da bir artar."],
      queue: ["Daha büyük kuyruk", "İstek reddetmeye başlamadan önce altı yuva daha."],
      quota: ["Daha yüksek kota", "Saniyede 1,5 çağrı daha ve daha büyük bir patlama payı."],
      speed: ["Daha hızlı işçiler", "Her çağrı %15 daha kısa sürer."],
      autodlq: ["Otomatik ölü mektup", "4xx alan işler doğrudan ölü mektup kuyruğuna gider."],
      jitter: ["Yeniden deneme jitter'ı", "Yeniden denemeleri yayar, hepsi aynı anda geri gelmez."],
      breaker: ["Otomatik kesici", "Arka arkaya dört 5xx'te açılır, iyi bir yoklamada kendini kapatır."],
    },
    pm: "Olay sonrası rapor",
    pmImpact: (s) => `Etki: ${s.dropped} istek reddedildi, ${s.expired} işin süresi doldu, ${s.lost} iş kayboldu.`,
    pmCleared: (n) => `Kuyruğu ${n} dalga boyunca ayakta tuttun.`,
    pmRoot: "Kök neden",
    roots: {
      lost: "API hata verirken yeniden denemeler tükendi. İşler kalıcı olarak kayboldu.",
      storms: "Bozuk yükler pes edene kadar yeniden denendi ve API'yi dövdü.",
      dropped: "Kuyruk doldu ve yeni istekler geri çevrildi.",
      expired: "İşler, kimsenin beklemeye razı olmadığı kadar uzun bekledi.",
    },
    pmActions: "Yapılacaklar",
    actions: {
      lost: "Bir sonraki kesintide devre kesiciyi daha erken aç.",
      storms: "422'leri görür görmez ölü mektup kuyruğuna gönder ya da bunu otomatikleştir.",
      dropped: "Kapasite al: işçi, hız ya da daha büyük kuyruk.",
      expired: "Darboğazı bul: işçiler mi, kota mı, kesici mi?",
      throttled: "Hız sınırına saygı göster: daha az işçi ya da jitter.",
    },
    pmStats: (s) => [
      ["biten", s.completed],
      ["yeniden deneme", s.retries],
      ["429", s.throttled],
      ["ölü mektup", s.quarantined],
    ],
    again: "Yeni nöbet",
    menu: "Menü",
    newBest: "Yeni rekor",
    rulesTitle: "Nasıl işler",
    rulesList: [
      "İşler kuyrukta bekler. Her birinin bir son tarihi var: altındaki çubuk.",
      "İşçiler işleri alıp API'yi çağırır. Hatalar üstel geri çekilmeyle, en çok beş kez yeniden denenir.",
      "Dolu kuyruk yeni istekleri reddeder (−1). Süresi dolan iş −2, sonuna kadar denenen bozuk yük −3, kaybolan iş −5.",
      "Kolların: bozuk işleri ölü mektup kuyruğuna gönder, eşzamanlılığı ayarla, devre kesiciyi kullan. Her dalgadan sonra bir yükseltme seç.",
    ],
    keys: "Klavye: Tab ile bir işe gel, Enter ölü mektup kuyruğuna gönderir; D ilk kırmızı işi gönderir; [ ve ] eşzamanlılığı ayarlar; B kesiciyi çevirir; P duraklatır.",
    close: "Kapat",
  },
}

const s = () => t(S)
const app = document.getElementById("app")
const waveMeta = (r) => s().waves[r.w.key] ?? s().waves.overtime
const waveName = (r) => (r.w.key === "overtime" ? s().overtime(r.wave - WAVES.length + 1) : `${s().wave(r.wave + 1)} · ${waveMeta(r).title}`)

let current = null
function mount(screen) {
  closeSheet(true)
  current?.destroy?.()
  current = screen
  screen.render()
}
onLang(() => current?.render(true))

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

function closeButton() {
  const str = s()
  return el("button", { class: "btn icon", type: "button", "aria-label": str.close, title: str.close, onclick: () => closeSheet() }, icon("x"))
}

/* ------------------------------------------------------------------ menu */

function menuScreen() {
  return {
    render() {
      const str = s()
      const best = store.get("backpressure:best", null)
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
              modeRow(str.start, str.startSub, best ? str.best(best.wave, best.completed) : "", () => mount(shiftScreen()), true),
              modeRow(str.rules, "", "", rulesSheet),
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

/** Jobs sliding into a worker; one turns red and drops away. The whole game in four seconds. */
function demo() {
  return el(
    "div",
    { class: "bp-demo", "aria-hidden": "true" },
    el("div", { class: "d-queue" }, [0, 1, 2, 3].map((i) => el("span", { class: `d-chip${i === 1 ? " d-poison" : ""}`, style: `--i:${i}` }))),
    el("div", { class: "d-pipe" }),
    el("div", { class: "d-worker" }, el("span", { class: "d-fill" })),
  )
}

function rulesSheet() {
  const str = s()
  showSheet(
    app.querySelector(".stage"),
    el(
      "div",
      { class: "card" },
      el("div", { class: "card-head" }, el("h2", {}, str.rulesTitle), closeButton()),
      el("ol", { class: "rules" }, str.rulesList.map((line) => el("li", {}, line))),
      el("p", { class: "keys muted" }, str.keys),
    ),
    { onClose: () => closeSheet() },
  )
}

/* ----------------------------------------------------------------- shift */

function shiftScreen() {
  const seed = Math.floor(Math.random() * 2 ** 31)
  const run = createRun(seed)
  let raf = 0
  let last = 0
  let acc = 0
  let paused = true // each wave opens with its briefing
  let sheet = null // re-shows the open sheet after a language change
  let waveStart = { ...run.stats }
  let lastTick = 0 // throttles the "done" sound

  const chips = new Map() // job id -> element
  const slots = [] // worker slot -> job id
  const recent = [] // [time, code] of finished calls, for the error rate
  const probes = []
  const els = {}
  let geo = { chip: 40, gap: 6, cols: 6 }

  /* ---------- chrome ---------- */

  function render(keepSheet) {
    const str = s()
    els.budgetNum = el("span", { class: "b-num mono" })
    els.budgetFill = el("span", { class: "b-fill" })
    els.budget = el(
      "div",
      { class: "budget", role: "meter", "aria-label": str.budget, "aria-valuemin": 0, "aria-valuemax": 100 },
      el("span", { class: "b-label" }, str.budget),
      els.budgetNum,
      el("span", { class: "b-track" }, els.budgetFill),
    )
    els.pause = el("button", { class: "btn icon", type: "button", onclick: () => (paused ? resume() : pauseSheet()) })
    els.waveFill = el("div", { class: "wave-fill" })
    els.waveLabel = el("span", { class: "wave-label mono" })

    els.queue = el("div", { class: "queue", role: "list", "aria-label": str.queue })
    els.queueCount = el("span", { class: "mono muted" })
    els.workers = el("div", { class: "workers" })
    els.conc = el("span", { class: "conc-num mono", "aria-live": "polite" })
    els.minus = el("button", { class: "btn icon sm", type: "button", "aria-label": str.fewer, title: `${str.fewer} ([)`, onclick: () => nudge(-1) }, icon("minus"))
    els.plus = el("button", { class: "btn icon sm", type: "button", "aria-label": str.more, title: `${str.more} (])`, onclick: () => nudge(1) }, icon("plus"))

    els.health = el("span", { class: "health mono" })
    els.healthDot = el("span", { class: "dot" })
    els.quotaFill = el("span", { class: "q-fill" })
    els.quotaRate = el("span", { class: "mono muted" })
    els.breaker = el(
      "button",
      { class: "breaker", type: "button", role: "switch", title: `${str.breaker} (B)`, onclick: () => flip() },
      el("span", { class: "br-text" }, el("span", { class: "br-name" }, str.breaker), el("span", { class: "br-hint" }, str.breakerHint)),
      el("span", { class: "br-switch" }, el("span", { class: "br-knob" })),
    )
    els.probes = el("div", { class: "probes", "aria-label": str.probes })
    els.ledger = el("div", { class: "ledger" })

    app.replaceChildren(
      topBar({ title: waveName(run), onBack: () => mount(menuScreen()), actions: [els.budget, els.pause] }),
      el("div", { class: "wave-bar" }, els.waveFill, els.waveLabel),
      (els.stage = el(
        "main",
        { class: "stage bp" },
        el(
          "div",
          { class: "flow" },
          (els.qPanel = el("section", { class: "panel q-panel" }, el("div", { class: "panel-head" }, el("h2", {}, str.queue), els.queueCount), els.queue)),
          el(
            "section",
            { class: "panel w-panel" },
            el("div", { class: "panel-head" }, el("h2", {}, str.workers), el("div", { class: "stepper", role: "group", "aria-label": str.concurrency }, els.minus, els.conc, els.plus)),
            els.workers,
          ),
          el(
            "section",
            { class: "panel a-panel" },
            el("div", { class: "panel-head" }, el("h2", {}, str.api), el("span", { class: "health-wrap" }, els.healthDot, els.health)),
            el("div", { class: "quota" }, el("span", { class: "q-label" }, str.quota, els.quotaRate), el("span", { class: "q-track" }, els.quotaFill)),
            els.breaker,
            el("div", { class: "probe-row" }, el("span", { class: "muted" }, str.probes), els.probes),
          ),
        ),
        els.ledger,
      )),
    )
    chips.clear()
    buildWorkers()
    paintStatic()
    ro.disconnect()
    ro.observe(els.queue)
    paint()
    if (keepSheet && sheet) sheet()
  }

  const ro = new ResizeObserver(() => {
    const coarse = matchMedia("(pointer: coarse)").matches
    const chip = coarse ? 44 : 40
    const W = els.queue.clientWidth
    geo = { chip, gap: 6, cols: Math.max(1, Math.floor((W + 6) / (chip + 6))) }
    const rows = Math.ceil(run.s.queueCap / geo.cols)
    els.queue.style.height = `${rows * (chip + 6) - 6}px`
    paint()
  })

  function buildWorkers() {
    slots.length = run.s.workers
    els.workers.replaceChildren(
      ...Array.from({ length: run.s.workers }, (_, i) =>
        el("div", { class: "worker", "data-slot": i }, el("span", { class: "w-prog" }), el("span", { class: "w-label mono" }), el("span", { class: "w-code mono" })),
      ),
    )
  }

  function paintStatic() {
    const str = s()
    els.pause.replaceChildren(icon(paused ? "play" : "pause"))
    els.pause.setAttribute("aria-label", paused ? str.resume : str.pause)
    els.pause.title = `${paused ? str.resume : str.pause} (P)`
    els.breaker.setAttribute("aria-checked", run.breaker ? "true" : "false")
    els.breaker.classList.toggle("on", run.breaker)
    els.breaker.setAttribute("aria-label", `${str.breaker}: ${run.breaker ? str.open : str.closed}`)
    els.conc.textContent = `${run.concurrency}/${run.s.workers}`
    els.minus.disabled = run.concurrency <= 1
    els.plus.disabled = run.concurrency >= run.s.workers
    const st = run.stats
    els.ledger.replaceChildren(
      ledgerItem(str.done, st.completed, "good"),
      ledgerItem(str.dlq, st.quarantined, ""),
      ledgerItem(str.shed, st.dropped, "warn"),
      ledgerItem(str.expired, st.expired, "warn"),
      ledgerItem(str.lost, st.lost + st.storms, "bad"),
    )
  }

  const ledgerItem = (label, n, tone) => el("div", { class: `l-item ${tone}` }, el("span", { class: "l-num mono" }, String(n)), el("span", { class: "l-label" }, label))

  /* ---------- the frame ---------- */

  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000)
    last = now
    if (!paused && run.phase === "play") {
      acc += dt
      while (acc >= TICK && run.phase === "play") {
        step(run, TICK)
        react(run.events)
        acc -= TICK
      }
    }
    paint()
    raf = requestAnimationFrame(frame)
  }

  function react(events) {
    let dirty = false
    for (const e of events) {
      if (e.type === "start") {
        const free = slots.findIndex((x, i) => x == null && i < run.s.workers)
        slots[free < 0 ? 0 : free] = e.id
        exit(e.id, "start")
      } else if (e.type === "done" || e.type === "fail") {
        const slot = slots.indexOf(e.id)
        if (slot >= 0) slots[slot] = null
        flash(slot, e.type === "done" ? 200 : e.code)
        recent.push([run.t, e.type === "done" ? 200 : e.code])
        dirty = true
        if (e.type === "done" && performance.now() - lastTick > 90) {
          lastTick = performance.now()
          tone(880, 0.05, { type: "sine", gain: 0.02 })
        } else if (e.code === 503) tone(196, 0.09, { type: "square", gain: 0.018 })
        else if (e.code === 429) tone(330, 0.05, { type: "square", gain: 0.014 })
        else if (e.code === 422) tone(150, 0.14, { type: "sawtooth", gain: 0.03 })
      } else if (e.type === "drop") {
        hit(COST.drop)
        els.qPanel.classList.remove("shed")
        void els.qPanel.offsetWidth
        els.qPanel.classList.add("shed")
        tone(110, 0.08, { type: "sine", gain: 0.05 })
        dirty = true
      } else if (e.type === "expire") {
        exit(e.id, "expire")
        hit(COST.expired)
        dirty = true
      } else if (e.type === "dlq") {
        exit(e.id, "dlq")
        if (!e.poison) {
          hit(COST.lost)
          tone(220, 0.3, { type: "sawtooth", gain: 0.04, slide: 0.5 })
        } else if (e.reason === "exhausted") hit(COST.storm)
        else tone(520, 0.08, { type: "triangle", gain: 0.04 })
        dirty = true
      } else if (e.type === "probe") {
        probes.push(e.ok)
        if (probes.length > 6) probes.shift()
        tone(e.ok ? 1320 : 260, 0.06, { type: "sine", gain: 0.03 })
        paintProbes()
      } else if (e.type === "breaker") dirty = true
      else if (e.type === "waveEnd") waveEnd()
      else if (e.type === "over") gameOver()
    }
    if (dirty) paintStatic()
  }

  function paint() {
    if (!els.queue?.isConnected) return
    const str = s()
    // queue
    const live = new Set()
    run.queue.forEach((job, i) => {
      live.add(job.id)
      let chip = chips.get(job.id)
      if (!chip) {
        chip = el("button", { class: "chip enter", type: "button", role: "listitem", onclick: () => kill(job.id) }, el("span", { class: "c-id mono" }), el("span", { class: "c-ttl" }))
        chips.set(job.id, chip)
        els.queue.append(chip)
        setTimeout(() => chip.classList.remove("enter"), 200)
      }
      const x = (i % geo.cols) * (geo.chip + geo.gap)
      const y = Math.floor(i / geo.cols) * (geo.chip + geo.gap)
      chip.style.transform = `translate(${x}px, ${y}px)`
      const waiting = job.notBefore > run.t
      const state = job.revealed ? "poison" : waiting ? "retry" : "ready"
      if (chip.dataset.state !== state || chip.dataset.att !== String(job.attempts)) {
        chip.dataset.state = state
        chip.dataset.att = String(job.attempts)
        chip.className = `chip ${state}`
        chip.firstChild.textContent = job.revealed ? "422" : String(job.id)
        chip.setAttribute("aria-label", str.chip(job, job.revealed ? str.chipPoison : job.attempts ? str.chipRetry(job.attempts + 1) : ""))
      }
      chip.lastChild.style.transform = `scaleX(${Math.max(0, 1 - (run.t - job.born) / run.w.ttl)})`
      chip.lastChild.classList.toggle("low", run.t - job.born > run.w.ttl * 0.7)
    })
    for (const [id, chip] of chips) if (!live.has(id) && !chip.classList.contains("out")) exit(id, "start")
    els.queueCount.textContent = `${run.queue.length}/${run.s.queueCap}`

    // workers
    const cards = els.workers.children
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i]
      const wk = run.workers.find((w) => w.job.id === slots[i])
      const held = i >= run.concurrency
      card.classList.toggle("busy", !!wk)
      card.classList.toggle("held", !wk && (held || run.breaker))
      card.children[0].style.transform = `scaleX(${wk ? Math.min(1, (run.t - wk.start) / (wk.doneAt - wk.start)) : 0})`
      card.children[1].textContent = wk ? `#${wk.job.id}` : run.breaker ? str.stopped : held ? str.held : str.idle
    }

    // api
    while (recent.length && recent[0][0] < run.t - 3) recent.shift()
    const errs = recent.filter(([, c]) => c !== 200 && c !== 422).length
    const rate = recent.length ? errs / recent.length : 0
    els.health.textContent = `${str.health} ${Math.round(rate * 100)}%`
    els.healthDot.className = `dot ${rate > 0.6 ? "bad" : rate > 0.2 ? "warn" : "good"}`
    const cap = run.s.burst * run.w.quota
    els.quotaFill.style.transform = `scaleX(${Math.max(0, Math.min(1, run.tokens / cap))})`
    els.quotaRate.textContent = ` ${str.perSec(run.s.refill * run.w.quota)}`

    // budget + wave
    els.budgetNum.textContent = `${Math.round(run.budget)}%`
    els.budgetFill.style.transform = `scaleX(${run.budget / 100})`
    els.budget.classList.toggle("low", run.budget < 30)
    els.budget.setAttribute("aria-valuenow", Math.round(run.budget))
    const k = Math.min(1, run.t / run.w.duration)
    els.waveFill.style.transform = `scaleX(${k})`
    els.waveLabel.textContent = k >= 1 ? str.draining : `${Math.ceil(run.w.duration - run.t)}s`
  }

  function paintProbes() {
    els.probes.replaceChildren(...probes.map((ok) => el("span", { class: `probe ${ok ? "ok" : "no"}` })))
  }

  function exit(id, reason) {
    const chip = chips.get(id)
    if (!chip || chip.classList.contains("out")) return
    chips.delete(id)
    if (reducedMotion()) return chip.remove()
    chip.classList.add("out", `out-${reason}`)
    setTimeout(() => chip.remove(), reason === "start" ? 120 : 260)
  }

  function flash(slot, code) {
    const card = els.workers.children[slot]
    if (!card) return
    card.dataset.code = code
    card.children[2].textContent = s().codes[code]
    card.classList.remove("flash")
    void card.offsetWidth
    card.classList.add("flash")
  }

  /** A floating −n next to the budget: every cost is felt where it lands. */
  function hit(n) {
    const f = el("span", { class: "float mono" }, `−${n}`)
    els.budget.append(f)
    setTimeout(() => f.remove(), reducedMotion() ? 500 : 800)
  }

  /* ---------- input ---------- */

  function kill(id) {
    const seen = run.events.length // deadLetter appends its event to the last tick's list
    if (paused || !deadLetter(run, id)) return
    react(run.events.slice(seen))
    paint()
  }

  function nudge(d) {
    setConcurrency(run, run.concurrency + d)
    paintStatic()
  }

  function flip() {
    if (run.phase !== "play") return
    setBreaker(run, !run.breaker)
    tone(run.breaker ? 392 : 523, 0.08, { type: "square", gain: 0.03 })
    paintStatic()
  }

  function onKeys(e) {
    if (sheetOpen() || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toLowerCase()
    if (k === "p") {
      if (paused) resume()
      else pauseSheet()
    }
    else if (paused) return
    else if (k === "b") flip()
    else if (k === "[" || k === "-") nudge(-1)
    else if (k === "]" || k === "=" || k === "+") nudge(1)
    else if (k === "d") {
      const job = run.queue.find((j) => j.revealed)
      if (job) kill(job.id)
    } else return
    e.preventDefault()
  }

  const onVis = () => document.hidden && !paused && run.phase === "play" && pauseSheet()

  /* ---------- flow between waves ---------- */

  function setPaused(v) {
    paused = v
    paintStatic()
  }

  function resume() {
    closeSheet()
    sheet = null
    setPaused(false)
  }

  function pauseSheet() {
    if (run.phase !== "play") return
    setPaused(true)
    const str = s()
    sheet = pauseSheet
    showSheet(
      els.stage,
      el("div", { class: "card" }, el("h2", {}, str.paused), el("div", { class: "actions" }, el("button", { class: "btn primary", type: "button", autofocus: true, onclick: resume }, icon("play"), str.resume))),
      { onClose: resume },
    )
  }

  function briefing() {
    setPaused(true)
    const str = s()
    sheet = briefing
    showSheet(
      els.stage,
      el(
        "div",
        { class: "card briefing" },
        el("h2", {}, waveName(run)),
        el("p", { class: "muted" }, waveMeta(run).tip),
        el("div", { class: "actions" }, el("button", { class: "btn primary", type: "button", autofocus: true, onclick: resume }, str.go, icon("next"))),
      ),
      { onClose: resume },
    )
  }

  function waveEnd() {
    tone(523.25, 0.12, { gain: 0.05 })
    tone(659.25, 0.12, { gain: 0.05, delay: 0.1 })
    tone(783.99, 0.2, { gain: 0.05, delay: 0.2 })
    paintStatic()
    upgradeSheet()
  }

  function upgradeSheet() {
    const str = s()
    const d = Object.fromEntries(Object.entries(run.stats).map(([k, v]) => [k, v - waveStart[k]]))
    sheet = upgradeSheet
    const pick = (key) => {
      pickUpgrade(run, key)
      waveStart = { ...run.stats }
      slots.fill(null)
      for (const id of [...chips.keys()]) exit(id, "start")
      recent.length = 0
      probes.length = 0
      closeSheet(true)
      render(false)
      briefing()
    }
    const card = el(
      "div",
      { class: "card wide" },
      el("h2", {}, str.cleared(run.wave + 1)),
      el("p", { class: "muted" }, str.waveSummary(d)),
      el("p", { class: "pick-label" }, str.pick),
      el(
        "div",
        { class: "upgrades" },
        run.choices.map((key, i) =>
          el(
            "button",
            { class: "upgrade", type: "button", autofocus: i === 0 ? true : null, onclick: () => pick(key) },
            el("span", { class: "u-key mono" }, String(i + 1)),
            el("span", { class: "u-name" }, str.up[key][0]),
            el("span", { class: "u-desc" }, str.up[key][1]),
          ),
        ),
      ),
    )
    card.addEventListener("keydown", (e) => {
      const i = Number(e.key) - 1
      if (run.choices[i]) pick(run.choices[i])
    })
    showSheet(els.stage, card)
  }

  function gameOver() {
    const st = run.stats
    const cleared = run.wave
    const best = store.get("backpressure:best", null)
    const isBest = !best || cleared > best.wave || (cleared === best.wave && st.completed > best.completed)
    if (isBest) store.set("backpressure:best", { wave: cleared, completed: st.completed })
    tone(392, 0.2, { gain: 0.05 })
    tone(311.13, 0.2, { gain: 0.05, delay: 0.18 })
    tone(233.08, 0.5, { gain: 0.05, delay: 0.36 })
    paintStatic()
    setTimeout(() => postmortem(isBest), reducedMotion() ? 0 : 700)
  }

  function postmortem(isBest) {
    const str = s()
    const st = run.stats
    const cleared = run.wave
    // what hurt most, by budget spent
    const spent = { lost: st.lost * COST.lost, storms: st.storms * COST.storm, dropped: st.dropped * COST.drop, expired: st.expired * COST.expired }
    const order = Object.keys(spent).filter((k) => spent[k] > 0).sort((a, b) => spent[b] - spent[a])
    const items = [...order.slice(0, 2), ...(st.throttled > 20 ? ["throttled"] : [])].slice(0, 3)

    sheet = () => postmortem(isBest)
    showSheet(
          els.stage,
          el(
            "div",
            { class: "card wide postmortem" },
            el("div", { class: "result-head" }, el("h2", {}, `${str.pm} · INC-${String(seed % 10000).padStart(4, "0")}`), isBest ? el("span", { class: "badge" }, str.newBest) : null),
            el("p", {}, str.pmCleared(cleared)),
            el("p", { class: "muted" }, str.pmImpact(st)),
            order.length ? el("h3", {}, str.pmRoot) : null,
            order.length ? el("p", { class: "muted" }, str.roots[order[0]]) : null,
            items.length ? el("h3", {}, str.pmActions) : null,
            items.length ? el("ul", { class: "pm-actions" }, items.map((k) => el("li", {}, str.actions[k]))) : null,
            el(
              "dl",
              { class: "pm-stats" },
              str.pmStats(st).map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", { class: "mono" }, String(v)))),
            ),
            el(
              "div",
              { class: "actions" },
              el("button", { class: "btn primary", type: "button", autofocus: true, onclick: () => mount(shiftScreen()) }, icon("reset"), str.again),
              el("button", { class: "btn", type: "button", onclick: () => mount(menuScreen()) }, str.menu),
            ),
          ),
        )
  }

  addEventListener("keydown", onKeys)
  document.addEventListener("visibilitychange", onVis)

  return {
    render(keepSheet) {
      render(keepSheet)
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
        briefing()
      }
    },
    destroy() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener("keydown", onKeys)
      document.removeEventListener("visibilitychange", onVis)
    },
  }
}

mount(menuScreen())
