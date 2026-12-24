// Every surface is painted in code: no image files, so the whole game stays one HTML file.
// Textures cover 2 m x 2 m of world; geometry UVs are in metres / 2.
import * as THREE from "three"

const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** Tileable value noise: period p cells. */
function noise(x, y, p, s) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = x - xi
  const fy = y - yi
  const u = fx * fx * (3 - 2 * fx)
  const v = fy * fy * (3 - 2 * fy)
  const m = (a) => ((a % p) + p) % p
  const a = hash(m(xi), m(yi), s)
  const b = hash(m(xi + 1), m(yi), s)
  const c = hash(m(xi), m(yi + 1), s)
  const d = hash(m(xi + 1), m(yi + 1), s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x, y, p, s, oct = 4) {
  let t = 0
  let amp = 0.5
  for (let i = 0; i < oct; i++) {
    t += amp * noise(x, y, p, s + i * 17)
    x *= 2
    y *= 2
    p *= 2
    amp /= 2
  }
  return t
}

const canvas = (n) => {
  const c = document.createElement("canvas")
  c.width = c.height = n
  return c
}

/** Paint per pixel: fn(u, v) -> [albedo 0..1, height 0..1, rough 0..1] (+ optional rgb override). */
function paint(n, fn) {
  const alb = new Float32Array(n * n * 3)
  const hgt = new Float32Array(n * n)
  const rgh = new Float32Array(n * n)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      const r = fn(x / n, y / n)
      const rgb = r[3] ?? [r[0], r[0], r[0]]
      alb[i * 3] = rgb[0]
      alb[i * 3 + 1] = rgb[1]
      alb[i * 3 + 2] = rgb[2]
      hgt[i] = r[1]
      rgh[i] = r[2]
    }
  return { n, alb, hgt, rgh }
}

function toTexture(n, write, srgb) {
  const c = canvas(n)
  const g = c.getContext("2d")
  const img = g.createImageData(n, n)
  write(img.data)
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.anisotropy = 8
  return t
}

function bake({ n, alb, hgt, rgh }, strength = 2) {
  const map = toTexture(n, (d) => {
    for (let i = 0; i < n * n; i++) {
      d[i * 4] = Math.min(255, alb[i * 3] * 255)
      d[i * 4 + 1] = Math.min(255, alb[i * 3 + 1] * 255)
      d[i * 4 + 2] = Math.min(255, alb[i * 3 + 2] * 255)
      d[i * 4 + 3] = 255
    }
  }, true)
  const normalMap = toTexture(n, (d) => {
    const h = (x, y) => hgt[((y + n) % n) * n + ((x + n) % n)]
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const dx = (h(x + 1, y) - h(x - 1, y)) * strength
        const dy = (h(x, y + 1) - h(x, y - 1)) * strength
        const l = Math.hypot(dx, dy, 1)
        const i = (y * n + x) * 4
        d[i] = (-dx / l) * 127 + 128
        d[i + 1] = (dy / l) * 127 + 128
        d[i + 2] = (1 / l) * 127 + 128
        d[i + 3] = 255
      }
  })
  const roughnessMap = toTexture(n, (d) => {
    for (let i = 0; i < n * n; i++) {
      const v = Math.min(255, rgh[i] * 255)
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v
      d[i * 4 + 3] = 255
    }
  })
  return { map, normalMap, roughnessMap }
}

const groove = (d, w) => (d < w ? d / w : 1) // 0 in a seam, 1 on the panel
const near = (v, step) => {
  const f = (v / step) % 1
  return Math.min(f, 1 - f) * step
}

/** Wall panels: 1 m x 1 m plates with a raised band, bolts, grime running down. */
function panels(n) {
  return paint(n, (u, v) => {
    const g = groove(Math.min(near(u, 0.5), near(v, 0.5)), 0.006)
    const band = v % 0.5 > 0.36 && v % 0.5 < 0.42 ? 0.05 : 0
    const bx = near(u, 0.5)
    const by = near(v, 0.5)
    const bolt = Math.hypot(bx - 0.03, by - 0.03) < 0.008 ? 0.4 : 0
    const streak = fbm(u * 6, v * 0.8, 6, 3, 3)
    const grime = fbm(u * 4, v * 4, 4, 7) * 0.5 + streak * 0.5
    const lum = 0.8 + (fbm(u * 2, v * 2, 2, 11) - 0.5) * 0.12 - grime * 0.26 + band * 0.3
    const h = g * 0.6 + band * 2 + bolt
    return [lum * (0.35 + 0.65 * g), h, 0.45 + grime * 0.4]
  })
}

/** Floor: 1 m tiles and scuffs. Puddles are painted in world space by the floor material. */
function tiles(n) {
  return paint(n, (u, v) => {
    const g = groove(Math.min(near(u, 0.5), near(v, 0.5)), 0.004)
    const cell = hash(Math.floor(u * 2), Math.floor(v * 2), 5)
    const scuff = fbm(u * 8, v * 8, 8, 13)
    const lum = 0.74 + cell * 0.07 - scuff * 0.18
    return [lum * (0.4 + 0.6 * g), g * 0.5 + scuff * 0.08, 0.62 - scuff * 0.2]
  })
}

/** Ceiling: square panels with slotted vents. */
function ceiling(n) {
  return paint(n, (u, v) => {
    const g = groove(Math.min(near(u, 0.25), near(v, 0.25)), 0.004)
    const vent = (u * 4) % 1 > 0.3 && (u * 4) % 1 < 0.7 && (v * 32) % 1 > 0.5 && Math.floor(v * 4) % 2 === 0 ? 0 : 1
    const lum = 0.72 - fbm(u * 3, v * 3, 3, 31) * 0.15
    return [lum * vent * (0.5 + 0.5 * g), g * 0.4 + vent * 0.3, 0.7]
  })
}

/** Brushed metal with worn edges. */
function brushed(n) {
  return paint(n, (u, v) => {
    const b = noise(u * 2, v * 120, 2, 41) * 0.5 + noise(u * 4, v * 300, 4, 43) * 0.5
    const wear = fbm(u * 5, v * 5, 5, 47)
    return [0.5 + b * 0.18 - wear * 0.1, b * 0.15, 0.3 + wear * 0.35]
  })
}

/** Corrugated cargo crate. */
function crate(n) {
  return paint(n, (u, v) => {
    const rib = Math.sin(u * Math.PI * 2 * 16) * 0.5 + 0.5
    const frame = Math.min(near(u, 1), near(v, 1)) < 0.03 ? 1 : 0
    const dirt = fbm(u * 6, v * 6, 6, 53)
    const lum = 0.62 - dirt * 0.25 + frame * 0.08
    return [lum, frame ? 0.9 : rib * 0.5, 0.5 + dirt * 0.3]
  })
}

/** Floor grating: square holes over darkness. */
function grating(n) {
  return paint(n, (u, v) => {
    const hole = (u * 20) % 1 > 0.18 && (v * 20) % 1 > 0.18
    const rust = fbm(u * 6, v * 6, 6, 61)
    return [hole ? 0.04 : 0.55 - rust * 0.2, hole ? 0 : 1, hole ? 1 : 0.4]
  })
}

/** Diagonal hazard stripes. */
function hazard(n) {
  return paint(n, (u, v) => {
    const s = ((u + v) * 8) % 1 < 0.5
    const dirt = fbm(u * 8, v * 8, 8, 71)
    const k = 1 - dirt * 0.35
    return [0, 0.3 - dirt * 0.2, 0.55, s ? [0.95 * k, 0.72 * k, 0.12 * k] : [0.06, 0.06, 0.07]]
  })
}

/** Frost and cracks, for windows into the ice. */
function frost(n) {
  return paint(n, (u, v) => {
    const f = fbm(u * 3, v * 3, 3, 81, 5)
    const crack = Math.abs(fbm(u * 2, v * 2, 2, 83) - 0.5) < 0.012 ? 1 : 0
    const l = 0.55 + f * 0.45 + crack * 0.3
    return [0, f + crack, 0.15, [l * 0.78, l * 0.9, l]]
  })
}

/** Wear for the kit material, three masks in one: r grime and runs, g chips and scratches, b fine grain. */
function grime(n) {
  return toTexture(n, (d) => {
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const [u, v] = [x / n, y / n]
        const i = (y * n + x) * 4
        const blot = fbm(u * 4, v * 4, 4, 91)
        const run = fbm(u * 14, v * 1.5, 14, 93, 3)
        const scratch = Math.abs(fbm(u * 3 + v * 2, v * 9, 9, 95, 3) - 0.47) < 0.012 ? 0.3 : 0
        d[i] = 255 * Math.min(1, 0.95 - Math.max(0, blot - 0.42) * 0.9 - Math.max(0, run - 0.5) * 0.7)
        d[i + 1] = 255 * Math.min(1, fbm(u * 12, v * 12, 12, 97, 3) + 0.05 + scratch)
        d[i + 2] = 255 * (noise(u * 90, v * 90, 90, 99) * 0.5 + noise(u * 24, v * 24, 24, 98) * 0.5)
        d[i + 3] = 255
      }
  })
}

/** A tile of fabric weave for the suit. */
function weave(n) {
  return paint(n, (u, v) => {
    const w = Math.sin(u * Math.PI * 2 * 64) * Math.sin(v * Math.PI * 2 * 64) * 0.5 + 0.5
    return [0.85 + w * 0.08, w * 0.4, 0.75]
  })
}

let cache = null
/** All shared surfaces; size drops on low quality. */
export function surfaces(quality) {
  if (cache && cache.q === quality) return cache.s
  const n = quality === "low" ? 256 : 512
  const s = {
    panels: bake(panels(n), 3),
    tiles: bake(tiles(n), 2),
    ceiling: bake(ceiling(n), 2),
    brushed: bake(brushed(n), 1.5),
    crate: bake(crate(n), 2.5),
    grating: bake(grating(n), 4),
    hazard: bake(hazard(256), 1),
    frost: bake(frost(n), 2),
    weave: bake(weave(256), 1),
    grime: { map: grime(n) },
  }
  cache = { q: quality, s }
  return s
}

/** A sign: big text over a small line, painted on a dark plate. */
export function signTexture(big, small, { w = 1024, h = 256, color = "#e8edf2", accent = "#ff5a1f" } = {}) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const g = c.getContext("2d")
  g.fillStyle = "#0d1014"
  g.fillRect(0, 0, w, h)
  g.fillStyle = accent
  g.fillRect(0, 0, 18, h)
  g.fillStyle = color
  g.font = `600 ${h * 0.36}px Geist, system-ui, sans-serif`
  g.textBaseline = "middle"
  g.fillText(big, 56, h * 0.4)
  g.globalAlpha = 0.6
  g.font = `500 ${h * 0.16}px "Geist Mono", ui-monospace, monospace`
  g.fillText(small, 58, h * 0.76)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** A terminal screen: a header bar and rows of faint text. */
export function screenTexture(title, seed = 1) {
  const c = document.createElement("canvas")
  c.width = 512
  c.height = 320
  const g = c.getContext("2d")
  g.fillStyle = "#041014"
  g.fillRect(0, 0, 512, 320)
  g.fillStyle = "#7fe8ff"
  g.globalAlpha = 0.9
  g.font = '600 26px "Geist Mono", ui-monospace, monospace'
  g.fillText(title, 24, 44)
  g.globalAlpha = 0.35
  for (let i = 0; i < 9; i++) {
    const w = 120 + hash(i, seed, 3) * 340
    g.fillRect(24, 72 + i * 26, w, 8)
  }
  g.globalAlpha = 1
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
