// Everything flat with something on it: station screens, posters, labels, notes. One painted sheet, one material,
// so a room full of them is a single draw.
import * as THREE from "three"
import { attribute, float, texture, uv } from "three/tsl"

const W = 256
const H = 128
const COLS = 4
const C = { cyan: "#6fe6ff", amber: "#ffc266", green: "#7dffb0", red: "#ff6a55", violet: "#c79bff", ink: "#22262b", paper: "#e9e3d2" }

const screen = (g, title, color) => {
  g.fillStyle = "#04121a"
  g.fillRect(0, 0, W, H)
  g.strokeStyle = color
  g.globalAlpha = 0.14
  for (let x = 0; x < W; x += 16) g.strokeRect(x, 0, 0.5, H)
  for (let y = 0; y < H; y += 16) g.strokeRect(0, y, W, 0.5)
  g.globalAlpha = 1
  g.fillStyle = color
  g.font = "600 13px monospace"
  g.fillText(title, 8, 17)
  g.fillRect(8, 22, W - 16, 1)
}
const plot = (g, color, fn, x0 = 8, x1 = W - 8) => {
  g.strokeStyle = color
  g.lineWidth = 2
  g.beginPath()
  for (let x = x0; x <= x1; x += 2) g.lineTo(x, fn(x))
  g.stroke()
}
const lines = (g, color, rows, x = 8, y = 38, step = 13, size = 11) => {
  g.fillStyle = color
  g.font = `${size}px monospace`
  rows.forEach((r, i) => g.fillText(r, x, y + i * step))
}
const paper = (g, bg) => {
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
}
const wave = (x, a, b) => Math.sin(x * a) * Math.sin(x * b + 1.3)

// name: painter(g). Half-width pictures use the left half: see HALF.
const TILES = {
  vitals: (g) => {
    screen(g, "D. ARAL  ·  VITALS", C.green)
    plot(g, C.green, (x) => 62 - (x % 62 < 5 ? 26 : x % 62 < 9 ? -14 : 0))
    plot(g, C.cyan, (x) => 96 + Math.sin(x * 0.11) * 7)
    lines(g, C.amber, ["NO RECORD"], 178, 118)
  },
  spectrum: (g) => {
    screen(g, "EMISSION  ·  1550 nm", C.violet)
    for (let i = 0; i < 38; i++) {
      const v = 8 + 70 * Math.exp(-(((i - 23) / 3.4) ** 2)) + Math.abs(wave(i, 1.7, 0.9)) * 12
      g.fillStyle = `hsl(${250 - i * 5} 90% 66%)`
      g.fillRect(10 + i * 6.2, 118 - v, 4.4, v)
    }
  },
  map: (g) => {
    screen(g, "AYAZ  ·  DECKS", C.cyan)
    g.strokeStyle = C.cyan
    g.lineWidth = 1.5
    for (const [x, y, w, h] of [[14, 34, 40, 22], [60, 34, 30, 22], [96, 34, 46, 22], [14, 64, 54, 24], [74, 64, 34, 24], [114, 64, 28, 24], [60, 94, 48, 24]]) g.strokeRect(x, y, w, h)
    g.fillStyle = C.red
    g.fillRect(60, 94, 48, 24)
    lines(g, C.amber, ["LOWER DECKS", "FLOODED", "", "DAY 44"], 156, 46)
  },
  log: (g) => {
    screen(g, "HALE  ·  LOG", C.cyan)
    lines(g, C.cyan, ["05:57 wake sequence", "05:58 heating pod", "05:59 calling surface", "06:00 no answer", "06:00 waking operator", "06:01 hello, Defne"])
  },
  rings: (g) => {
    screen(g, "LATTICE  41/41", C.violet)
    g.strokeStyle = C.violet
    for (let r = 10; r < 46; r += 9) {
      g.globalAlpha = 1 - r / 70
      g.beginPath()
      g.arc(70, 76, r, 0, 7)
      g.stroke()
    }
    g.globalAlpha = 1
    g.fillStyle = "#fff"
    for (let i = 0; i < 41; i++) g.fillRect(140 + (i % 8) * 12, 38 + Math.floor(i / 8) * 13, 7, 7)
  },
  temps: (g) => {
    screen(g, "LAKE  +4.6 °C", C.amber)
    plot(g, C.amber, (x) => 112 - (x / W) ** 2 * 74 + wave(x, 0.3, 0.17) * 4)
    plot(g, "#31566a", () => 104)
  },
  warn: (g) => {
    screen(g, "DAY 44  ·  03:12", C.red)
    g.fillStyle = C.red
    g.font = "700 34px sans-serif"
    g.fillText("EVACUATE", 14, 66)
    g.font = "700 30px sans-serif"
    g.fillText("TAHLİYE", 14, 104)
  },
  hex: (g) => {
    screen(g, "PATTERN STORE", C.green)
    lines(g, C.green, [0, 1, 2, 3, 4, 5, 6].map((r) => Array.from({ length: 9 }, (_, i) => ((r * 37 + i * 91 + 13) % 256).toString(16).padStart(2, "0")).join(" ")), 8, 36, 13)
  },
  radar: (g) => {
    screen(g, "SURFACE RELAY", C.green)
    g.strokeStyle = C.green
    for (const r of [14, 28, 42]) {
      g.beginPath()
      g.arc(64, 76, r, 0, 7)
      g.stroke()
    }
    g.beginPath()
    g.moveTo(64, 76)
    g.lineTo(98, 50)
    g.stroke()
    lines(g, C.amber, ["RETRY", "1 288 412", "", "NO CARRIER"], 132, 50)
  },
  wave: (g) => {
    screen(g, "INFRARED  ·  LAKE SONG", C.cyan)
    plot(g, C.cyan, (x) => 72 + wave(x, 0.13, 0.031) * 34)
    plot(g, C.violet, (x) => 72 + wave(x, 0.21, 0.05) * 18)
  },
  gauges: (g) => {
    screen(g, "PUMPS 1–4", C.amber)
    ;[0.4, 1, 0.55, 0].forEach((v, i) => {
      const x = 36 + i * 61
      g.strokeStyle = v === 1 || v === 0 ? C.red : C.green
      g.lineWidth = 7
      g.beginPath()
      g.arc(x, 82, 22, Math.PI, Math.PI + Math.PI * Math.max(0.06, v))
      g.stroke()
      lines(g, g.strokeStyle, [v ? `${Math.round(v * 140)}%` : "STOP"], x - 14, 104)
    })
  },
  power: (g) => {
    screen(g, "BUS A  ·  400 V", C.green)
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i > 9 ? C.red : i > 7 ? C.amber : C.green
      g.fillRect(10 + i * 20, 40, 14, 74 - i * 3)
    }
  },
  station: (g) => {
    // a travel poster for the place itself
    const s = g.createLinearGradient(0, 0, 0, H)
    s.addColorStop(0, "#0d2038")
    s.addColorStop(1, "#2f6a86")
    g.fillStyle = s
    g.fillRect(0, 0, W, H)
    g.strokeStyle = "#6fffc0"
    for (let i = 0; i < 5; i++) {
      g.globalAlpha = 0.5 - i * 0.08
      g.lineWidth = 7
      plotRaw(g, (x) => 26 + i * 6 + Math.sin(x * 0.04 + i) * 9)
    }
    g.globalAlpha = 1
    g.fillStyle = "#e8f1f5"
    g.beginPath()
    g.moveTo(0, 94)
    g.lineTo(90, 78)
    g.lineTo(170, 90)
    g.lineTo(W, 76)
    g.lineTo(W, H)
    g.lineTo(0, H)
    g.fill()
    g.fillStyle = "#1a2a38"
    g.fillRect(104, 70, 40, 14)
    g.fillRect(118, 58, 4, 14)
    g.font = "700 20px sans-serif"
    g.fillText("AYAZ · 90° DOĞU", 40, 116)
  },
  crew: (g) => {
    // Aslı's group photo, day one: forty-one people, one of them blinking
    paper(g, "#f1ede2")
    g.fillStyle = "#8fb0c0"
    g.fillRect(10, 10, W - 20, H - 32)
    for (let i = 0; i < 41; i++) {
      const row = i < 13 ? 0 : i < 27 ? 1 : 2
      const n = [13, 14, 14][row]
      const k = i - [0, 13, 27][row]
      const x = 24 + (k * (W - 48)) / (n - 1)
      const y = 48 + row * 19
      g.fillStyle = ["#b23a2a", "#d8722a", "#2f4560", "#4c7a55"][(i * 7) % 4]
      g.fillRect(x - 7, y, 14, 24)
      g.fillStyle = ["#e0b596", "#c99a78", "#f0cdb0"][i % 3]
      g.beginPath()
      g.arc(x, y - 4, 5.5, 0, 7)
      g.fill()
    }
    g.fillStyle = "#f1ede2"
    g.fillRect(0, H - 22, W, 22)
    g.fillStyle = C.ink
    g.font = "italic 13px serif"
    g.fillText("1. gün · 41 kişi", 14, H - 7)
  },
  board: (g) => {
    // Kerem's whiteboard
    paper(g, "#eef1f2")
    g.fillStyle = "#1f5aa8"
    g.font = "700 20px sans-serif"
    g.fillText("7 Yedi", 14, 32)
    g.fillText("9 Dokuz", 14, 60)
    g.fillStyle = "#b03028"
    g.fillText("12 Mehmet ★", 14, 88)
    g.strokeStyle = "#1f5aa8"
    g.lineWidth = 2
    g.strokeRect(160, 24, 70, 46)
    g.beginPath()
    g.moveTo(160, 24)
    g.lineTo(230, 70)
    g.moveTo(195, 70)
    g.lineTo(195, 104)
    g.lineTo(225, 104)
    g.stroke()
  },
  menu: (g) => {
    paper(g, "#20282a")
    g.fillStyle = "#e9e3d2"
    g.font = "italic 700 20px serif"
    g.fillText("Menü", 14, 28)
    g.font = "15px serif"
    ;["Pzt  mercimek çorbası", "Sal  mercimek, Baran usulü", "Çar  Kerem (dua edin)", "Per  film + patlamış mısır"].forEach((t, i) => g.fillText(t, 14, 54 + i * 20))
  },
  notes: (g) => {
    paper(g, "#9a7a50")
    ;[[12, 12, 56, 46, "#f4e9a0"], [78, 20, 50, 40, "#f0f0ea"], [140, 10, 46, 56, "#bfe0ea"], [198, 24, 48, 40, "#f4c9a0"], [24, 70, 70, 44, "#f0f0ea"], [108, 76, 52, 42, "#f4e9a0"], [174, 74, 66, 44, "#d8ecc0"]].forEach(([x, y, w, h, c]) => {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
      g.fillStyle = "#555"
      for (let k = 0; k < 4; k++) g.fillRect(x + 6, y + 10 + k * 8, w - 14 - (k % 3) * 8, 2)
      g.fillStyle = C.red
      g.fillRect(x + w / 2 - 2, y + 2, 4, 4)
    })
  },
  books: (g) => {
    paper(g, "#1a1410")
    let x = 4
    for (let i = 0; x < W - 8; i++) {
      const w = 9 + ((i * 7) % 11)
      const h = 80 + ((i * 13) % 40)
      g.fillStyle = ["#8c3b2e", "#2f4d6b", "#c2a35c", "#456b52", "#d8d0bd", "#5a3f66", "#b8622f"][(i * 5) % 7]
      g.fillRect(x, H - h, w, h)
      g.fillStyle = "rgba(255,255,255,0.5)"
      g.fillRect(x + 2, H - h + 12, w - 4, 3)
      x += w + 1
    }
  },
  label: (g) => {
    paper(g, C.paper)
    g.fillStyle = C.ink
    g.font = "700 26px sans-serif"
    g.fillText("AYAZ 3410 m", 14, 40)
    for (let i = 0; i < 46; i++) g.fillRect(14 + i * 3.4, 56, (i * 7) % 3 ? 2 : 1, 44)
    g.font = "12px monospace"
    g.fillText("KAROT 212  ><((°>", 14, 118)
  },
  hazard: (g) => {
    paper(g, "#e0a91c")
    g.fillStyle = "#17150f"
    for (let x = -H; x < W + H; x += 48) {
      g.beginPath()
      g.moveTo(x, H)
      g.lineTo(x + 24, H)
      g.lineTo(x + 24 + H, 0)
      g.lineTo(x + H, 0)
      g.fill()
    }
  },
  cross: (g) => {
    paper(g, "#f2f4f4")
    g.fillStyle = "#c8322a"
    g.fillRect(50, 24, 28, 80)
    g.fillRect(24, 50, 80, 28)
  },
  cold: (g) => {
    paper(g, "#dcecf5")
    g.fillStyle = "#24587a"
    g.font = "700 34px sans-serif"
    g.fillText("−80 °C", 16, 54)
    g.font = "600 16px sans-serif"
    g.fillText("NUMUNE · DOKUNMA", 16, 92)
  },
  volt: (g) => {
    paper(g, "#e8b820")
    g.fillStyle = "#17150f"
    g.beginPath()
    for (const [x, y] of [[74, 16], [40, 70], [62, 70], [50, 112], [92, 54], [68, 54]]) g.lineTo(x, y)
    g.fill()
  },
  tape: (g) => {
    paper(g, "#d8d2c2")
    g.fillStyle = C.ink
    g.font = "italic 700 22px serif"
    g.fillText("göl şarkısı", 16, 46)
    g.font = "italic 16px serif"
    g.fillText("yavaş çal — L.", 16, 78)
  },
  flag: (g) => {
    paper(g, "#c8232c")
    g.fillStyle = "#fff"
    g.beginPath()
    g.arc(98, 64, 32, 0, 7)
    g.fill()
    g.fillStyle = "#c8232c"
    g.beginPath()
    g.arc(106, 64, 25.6, 0, 7)
    g.fill()
    g.fillStyle = "#fff"
    g.beginPath()
    for (let i = 0; i < 5; i++) g.lineTo(144 + Math.cos(Math.PI + i * 2.5133) * 16, 64 + Math.sin(Math.PI + i * 2.5133) * 16)
    g.fill()
  },
  chart: (g) => {
    paper(g, "#f0eee6")
    g.strokeStyle = "#35506b"
    g.lineWidth = 1
    for (let i = 0; i < 9; i++) {
      g.beginPath()
      for (let a = 0; a <= 40; a++) {
        const t = (a / 40) * Math.PI * 2
        const r = 12 + i * 6 + wave(a, 0.7, 0.3) * 5
        g.lineTo(110 + Math.cos(t) * r * 1.6, 64 + Math.sin(t) * r)
      }
      g.stroke()
    }
    g.fillStyle = C.red
    g.fillRect(107, 61, 6, 6)
    g.fillStyle = C.ink
    g.font = "12px sans-serif"
    g.fillText("Göl · 3410 m", 178, 120)
  },
}
const plotRaw = (g, fn) => {
  g.beginPath()
  for (let x = 0; x <= W; x += 4) g.lineTo(x, fn(x))
  g.stroke()
}
/** Pictures drawn in the left half of their tile: a square. */
const HALF = new Set(["cross", "volt"])
const NAMES = Object.keys(TILES)
export const SCREENS = ["vitals", "spectrum", "map", "log", "rings", "temps", "hex", "radar", "wave", "gauges", "power"]
const ROWS = Math.ceil(NAMES.length / COLS)

let sheet = null
function atlas() {
  const c = document.createElement("canvas")
  c.width = W * COLS
  c.height = H * ROWS
  const g = c.getContext("2d")
  NAMES.forEach((n, i) => {
    g.save()
    g.translate((i % COLS) * W, Math.floor(i / COLS) * H)
    g.beginPath()
    g.rect(0, 0, W, H)
    g.clip()
    TILES[n](g)
    g.restore()
  })
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

let mat = null
export function decalMaterial() {
  if (mat) return mat
  sheet ??= atlas()
  const m = new THREE.MeshStandardNodeMaterial({ envMapIntensity: 0.5 })
  const srf = attribute("srf", "vec4")
  const c = texture(sheet, uv())
  m.colorNode = c.rgb.mul(float(1).sub(srf.z.min(1)))
  m.emissiveNode = c.rgb.mul(srf.z)
  m.roughnessNode = srf.x
  m.metalnessNode = float(0)
  m.userData.shared = true
  mat = m
  return m
}

/** A picture from the sheet, w x h, centred at (x, y, z) facing +z in m's frame. glow: 0 printed, above 0 a lit screen. */
export function decal(m, name, x, y, z, w, h, glow = 0) {
  const i = NAMES.indexOf(name)
  const e = 0.004 // stay off the neighbouring picture
  const u0 = (i % COLS) / COLS + e
  const u1 = u0 + (HALF.has(name) ? 0.5 : 1) / COLS - 2 * e
  const v1 = 1 - Math.floor(i / COLS) / ROWS - e
  const v0 = v1 - 1 / ROWS + 2 * e
  const p = { r: 1, g: 1, b: 1, rough: glow ? 0.25 : 0.7, metal: 0, glow, blink: 0 }
  const b = m.vert(x - w / 2, y - h / 2, z, 0, 0, 1, u0, v0, p)
  m.vert(x + w / 2, y - h / 2, z, 0, 0, 1, u1, v0, p)
  m.vert(x + w / 2, y + h / 2, z, 0, 0, 1, u1, v1, p)
  m.vert(x - w / 2, y + h / 2, z, 0, 0, 1, u0, v1, p)
  m.idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
}
