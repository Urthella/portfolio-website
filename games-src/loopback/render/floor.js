// What is on the floor: one picture per room, looked up by where you stand. Shade where walls and furniture meet it,
// years of feet, painted lanes, stripes at the doors, the room's number at the way in.
import * as THREE from "three"

const PX = 44 // pixels per metre

/** Returns { map, min: [x, z], size: [w, d] }: rgb is what covers the tiles, alpha how much. */
export function floorPicture(level, th, rnd, scale = 1) {
  const B = level.bounds
  const [w, d] = [B.x1 - B.x0, B.z1 - B.z0]
  const px = PX * scale
  const c = document.createElement("canvas")
  c.width = Math.round(w * px)
  c.height = Math.round(d * px)
  const g = c.getContext("2d")
  g.scale(px, px)
  g.translate(-B.x0, -B.z0)

  // slabs laid at different times, and a lighter walkway from the way in to the way out
  for (let x = B.x0; x < B.x1; x += 2)
    for (let z = B.z0; z < B.z1; z += 2) {
      const v = rnd()
      g.fillStyle = v < 0.5 ? `rgba(20,24,28,${(0.5 - v) * 0.22})` : `rgba(225,228,230,${(v - 0.5) * 0.16})`
      g.fillRect(x, z, 2, 2)
    }
  const lane = level.exit ? (level.exit[0] + level.exit[3]) / 2 : 0
  g.fillStyle = "rgba(232,232,226,0.13)"
  g.fillRect(-0.9, B.z0 + d / 2, 1.8, d / 2)
  g.fillRect(lane - 0.9, B.z0, 1.8, d / 2)
  if (Math.abs(lane) > 0.9) g.fillRect(Math.min(0, lane) - 0.9, B.z0 + d / 2 - 0.9, Math.abs(lane) + 1.8, 0.9)
  // cable trenches along both sides, under steel grilles
  for (const x of [B.x0 + 0.62, B.x1 - 1.0]) {
    g.fillStyle = "rgba(16,18,20,0.94)"
    g.fillRect(x, B.z0 + 0.4, 0.38, d - 0.8)
    g.fillStyle = "rgba(128,136,142,0.9)"
    for (let z = B.z0 + 0.42; z < B.z1 - 0.45; z += 0.1) g.fillRect(x + 0.03, z, 0.32, 0.055)
    g.fillStyle = "rgba(92,98,104,0.95)"
    for (const e of [x - 0.03, x + 0.36]) g.fillRect(e, B.z0 + 0.4, 0.05, d - 0.8)
    for (let z = B.z0 + 1.4; z < B.z1 - 0.5; z += 1.5) g.fillRect(x, z, 0.38, 0.06)
  }

  // paint next: it wears; dirt and shade go over it
  const yellow = "rgba(214,170,48,0.85)"
  const low = level.solids.filter((s) => s[1] < 0.05 && s[4] > 0.05 && s[0] < B.x1 && s[3] > B.x0 && s[2] < B.z1 && s[5] > B.z0)
  g.strokeStyle = yellow
  g.lineWidth = 0.07
  g.setLineDash([1.6, 0.18])
  g.strokeRect(B.x0 + 1.25, B.z0 + 1.25, w - 2.5, d - 2.5)
  g.setLineDash([])
  for (const o of level.doors) {
    const [x0, y0, z0, x1, , z1] = o.box
    if (y0 > 0.05) continue
    const alongX = x1 - x0 > z1 - z0
    const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2]
    for (const s of [-1, 1]) stripes(g, alongX ? cx : cx + s * 0.6, alongX ? cz + s * 0.6 : cz, alongX ? x1 - x0 : 0.42, alongX ? 0.42 : z1 - z0)
  }
  // the edge of a drop
  if (level.id === "c3b") for (const z of [-6.8, -13.2]) stripes(g, 0, z, w, 0.4)
  for (const p of level.plates)
    if (p.at[1] < 0.05) {
      const s = (p.size ?? ((p.need ?? 1) > 1 ? 1.8 : 1.2)) + 0.5
      g.lineWidth = 0.06
      g.strokeStyle = "rgba(225,228,230,0.75)"
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        g.beginPath()
        g.moveTo(p.at[0] + (a * s) / 2, p.at[2] + (b * s) / 2 - b * 0.35)
        g.lineTo(p.at[0] + (a * s) / 2, p.at[2] + (b * s) / 2)
        g.lineTo(p.at[0] + (a * s) / 2 - a * 0.35, p.at[2] + (b * s) / 2)
        g.stroke()
      }
    }
  // the number, readable as you come in
  const code = level.id === "fin" ? "41" : level.id.toUpperCase().replace(/^(C\d)(\w)$/, "$1-$2")
  g.save()
  g.fillStyle = "rgba(228,230,228,0.8)"
  g.font = "700 1.15px sans-serif"
  g.textAlign = "center"
  g.fillText(code, 0, level.port ? 3.55 : -1.6)
  g.font = "600 0.24px sans-serif"
  g.fillText(th.sign[1], 0, level.port ? 3.92 : -1.23)
  g.restore()
  g.globalCompositeOperation = "destination-out"
  for (let i = 0; i < w * d * 26; i++) {
    g.globalAlpha = rnd() * 0.75
    const r = 0.012 + rnd() ** 3 * 0.09
    g.fillRect(B.x0 + rnd() * w, B.z0 + rnd() * d, r * (1 + rnd() * 3), r)
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = "source-over"

  // old spills and a worn path up the middle
  for (let i = 0; i < w * d * 0.12; i++) {
    const [x, z, r] = [B.x0 + rnd() * w, B.z0 + rnd() * d, 0.25 + rnd() * 1.1]
    const s = g.createRadialGradient(x, z, 0, x, z, r)
    const a = 0.06 + rnd() * 0.14
    const tone = rnd() < 0.6 ? "18,16,14" : "70,52,34"
    s.addColorStop(0, `rgba(${tone},${a})`)
    s.addColorStop(0.7, `rgba(${tone},${a * 0.7})`)
    s.addColorStop(1, `rgba(${tone},0)`)
    g.fillStyle = s
    g.fillRect(x - r, z - r, r * 2, r * 2)
  }
  // drains
  for (let i = 0; i < 4; i++) {
    const [x, z] = [B.x0 + 1.6 + rnd() * (w - 3.2), B.z0 + 1.6 + rnd() * (d - 3.2)]
    if (low.some((s) => x > s[0] - 0.4 && x < s[3] + 0.4 && z > s[2] - 0.4 && z < s[5] + 0.4)) continue
    g.fillStyle = "rgba(20,22,24,0.95)"
    g.fillRect(x - 0.19, z - 0.19, 0.38, 0.38)
    g.fillStyle = "rgba(130,138,144,0.95)"
    for (let k = 0; k < 6; k++) g.fillRect(x - 0.16, z - 0.16 + k * 0.058, 0.32, 0.028)
  }

  // shade: a soft dark rim round everything that stands on the floor, and along the walls
  const shade = (x, z, sx, sz, blur, a) => {
    g.save()
    g.shadowColor = `rgba(0,0,0,${a})`
    g.shadowBlur = blur * px
    // the caster itself is drawn far away; only its shadow lands on the picture
    g.shadowOffsetX = 1000 * px
    g.fillStyle = "#000"
    g.fillRect(x - 1000, z, sx, sz)
    g.restore()
  }
  for (const s of low) {
    const [sw, sd] = [s[3] - s[0], s[5] - s[2]]
    shade(s[0], s[2], sw, sd, 0.5, 0.55)
    shade(s[0], s[2], sw, sd, 0.14, 0.6)
  }
  for (const [x, z, sx, sz] of [[B.x0 - 1, B.z0 - 1, w + 2, 1], [B.x0 - 1, B.z1, w + 2, 1], [B.x0 - 1, B.z0, 1, d], [B.x1, B.z0, 1, d]]) shade(x, z, sx, sz, 0.8, 0.6)

  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  map.flipY = false
  return { map, min: [B.x0, B.z0], size: [w, d] }
}

/** Yellow and black diagonals in a w x d box about (x, z). */
function stripes(g, x, z, w, d) {
  g.save()
  g.beginPath()
  g.rect(x - w / 2, z - d / 2, w, d)
  g.clip()
  g.fillStyle = "rgba(24,22,18,0.92)"
  g.fillRect(x - w / 2, z - d / 2, w, d)
  g.fillStyle = "rgba(222,172,40,0.95)"
  const l = w + d
  for (let a = -l; a < l; a += 0.36) {
    g.beginPath()
    g.moveTo(x + a, z + d / 2)
    g.lineTo(x + a + 0.18, z + d / 2)
    g.lineTo(x + a + 0.18 + d, z - d / 2)
    g.lineTo(x + a + d, z - d / 2)
    g.fill()
  }
  g.restore()
}
