// Set dressing the sim never sees: wall-mounted kit, floor markings, the lake's ice getting in, and small
// effects (steam, drips, sparks, diamond dust). Everything hugs walls or floors, so nothing blocks a route.
import * as THREE from "three"

import { SCREENS } from "./decals.js"
import { jets, motes } from "./particles.js"

/** A seeded generator, so a room is dressed the same way every visit. */
export function seeded(str) {
  let h = 7
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0
  h = h % 2147483646 || 1
  return () => (h = (h * 16807) % 2147483647) / 2147483647
}

function canvas(w, h, draw) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  draw(c.getContext("2d"), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Each stretch of wall side s, scanned every 25 cm, where ok(u) holds for more than min metres: fn(start, len). */
function runs(s, ok, min, fn) {
  let start = null
  for (let u = s.from; u <= s.to + 0.001; u += 0.25) {
    const good = u < s.to && ok(u)
    if (good && start === null) start = u
    if (!good && start !== null) {
      if (u - start > min) fn(start, u - start)
      start = null
    }
  }
}

/** Stencilled zone code for a wall, chipped. */
const stencilTexture = (code, sub) =>
  canvas(512, 256, (g, w, h) => {
    g.fillStyle = "#e8e2d0"
    g.font = "700 150px sans-serif"
    g.fillText(code, 16, 160)
    g.font = "600 34px monospace"
    g.fillText(sub, 22, 220)
    g.globalCompositeOperation = "destination-out"
    for (let i = 0; i < 2200; i++) {
      g.globalAlpha = Math.random() * 0.7
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 6, 1 + Math.random() * 3)
    }
  })

/** Frost climbing a wall from the floor: dense at the bottom, ragged at the top. Tiles along x. */
const frostTexture = () => {
  const t = canvas(256, 128, (g, w, h) => {
    const grd = g.createLinearGradient(0, h, 0, 0)
    grd.addColorStop(0, "rgba(230,246,255,0.95)")
    grd.addColorStop(0.45, "rgba(200,232,255,0.35)")
    grd.addColorStop(1, "rgba(200,232,255,0)")
    g.fillStyle = grd
    g.fillRect(0, 0, w, h)
    g.globalCompositeOperation = "destination-out"
    for (let x = 0; x < w; x += 2) {
      const top = h * (0.2 + 0.5 * Math.abs(Math.sin(x * 0.05) * Math.sin(x * 0.013 + 1)))
      g.globalAlpha = 0.8
      g.fillRect(x, 0, 2, top)
    }
    for (let i = 0; i < 1500; i++) {
      g.globalAlpha = Math.random() * 0.4
      g.fillRect(Math.random() * w, Math.random() * h, 1, 1)
    }
  })
  t.wrapS = THREE.RepeatWrapping
  return t
}

/** k: the room's Mesher, which takes the solid parts; the rest (ice, frost, stencils, effects) goes straight into group. */
export function dressKit(k, { level, th, B, q, group, tickers, sides, wallBehind, solidAt, solids }) {
  const rnd = k.rnd
  const emit = { steam: [], sparks: [] }

  // a box in a wall's own frame: along the wall from u, up from the floor, out from the surface
  const wallBox = (s, u, [a0, a1], [y0, y1], [o0, o1], paint) => {
    const [n, f] = [s.fixed + s.dir * o0, s.fixed + s.dir * o1]
    if (s.a === "x") k.box(paint, u + a0, y0, n, u + a1, y1, f)
    else k.box(paint, n, y0, u + a0, f, y1, u + a1)
  }
  const wallPoint = (s, u, y, o) => (s.a === "x" ? [u, y, s.fixed + s.dir * o] : [s.fixed + s.dir * o, y, u])
  const facing = (s) => (s.a === "x" ? (s.dir > 0 ? 0 : Math.PI) : s.dir > 0 ? Math.PI / 2 : -Math.PI / 2)
  const flat = (geo, mat, s, u, y, o) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(...wallPoint(s, u, y, o))
    m.rotation.y = facing(s)
    group.add(m)
    return m
  }

  // ---- wall kit, in the bays between ribs (z walls skip the bays the lake windows use) ----
  const code = level.id.toUpperCase().replace(/^(C\d)(\w)$/, "$1-$2")
  const stencilMat = new THREE.MeshStandardMaterial({ map: stencilTexture(code, th.sign[1]), transparent: true, opacity: 0.55, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const want = [...th.fx.includes("steam") ? ["vent", "vent"] : [], ...th.fx.includes("sparks") ? ["junction"] : [], "stencil"]
  const pool = ["junction", "screen", "cabinet", "cables", "vent", "screen", "junction", "cables"]
  for (const s of sides) {
    const first = s.a === "x" ? 3 : 6
    const stride = s.a === "x" ? 3 : 6
    for (let u = s.from + first; u < s.to - 1.4; u += stride) {
      const clear = wallBehind(s, u - 0.55, 0.6) && wallBehind(s, u + 0.55, 2.4) && wallBehind(s, u, 1.5)
      if (!clear || [0.6, 1.5, 2.4].some((y) => solidAt(solids, wallPoint(s, u, y, 0.45)))) continue
      const kind = want.shift() ?? pool[Math.floor(rnd() * pool.length)]
      if (kind === "junction") {
        wallBox(s, u, [-0.26, 0.26], [1.15, 1.8], [0, 0.13], "dark")
        wallBox(s, u, [-0.22, 0.22], [1.19, 1.76], [0.13, 0.145], "grey")
        wallBox(s, u, [0.12, 0.18], [1.64, 1.68], [0.145, 0.16], "ledA")
        wallBox(s, u, [-0.04, 0.04], [1.8, B.h - 0.2], [0.03, 0.09], "steel")
        emit.sparks.push({ at: wallPoint(s, u + 0.1, 1.5, 0.2), s })
      } else if (kind === "vent") {
        wallBox(s, u, [-0.4, 0.4], [0.18, 0.72], [0, 0.05], "dark")
        for (let y = 0.24; y < 0.7; y += 0.08) wallBox(s, u, [-0.36, 0.36], [y, y + 0.025], [0.04, 0.08], "steel")
        emit.steam.push(wallPoint(s, u, 0.5, 0.25))
      } else if (kind === "screen") {
        wallBox(s, u, [-0.47, 0.47], [1.28, 1.92], [0, 0.07], "dark")
        k.at(...wallPoint(s, u, 1.6, 0.074), facing(s), () => {
          k.pic(SCREENS[Math.floor(rnd() * SCREENS.length)], 0, 0, 0, 0.86, 0.5, 1.4)
          k.light(0, 0, 0.3, [0.45, 0.85, 1], 0.35, 2.6)
        })
      } else if (kind === "cabinet") {
        wallBox(s, u, [-0.2, 0.2], [0.95, 1.6], [0, 0.17], "red")
        wallBox(s, u, [-0.14, 0.14], [1.3, 1.52], [0.17, 0.18], "white")
      } else if (kind === "cables") {
        const y = B.h - 0.7 - rnd() * 0.6
        for (let k2 = 0; k2 < 3; k2++) {
          const sag = 0.25 + k2 * 0.12
          const pts = [-0.8, -0.4, 0, 0.4, 0.8].map((a) => new THREE.Vector3(...wallPoint(s, u + a, y - sag * (1 - (a / 0.8) ** 2) - k2 * 0.04, 0.08 + k2 * 0.03)))
          k.tube(["rubber", "rubber", "red"][k2], pts.map((p) => p.toArray()), 0.018, { div: 12, seg: 5 })
        }
        wallBox(s, u, [-0.85, -0.75], [y - 0.05, y + 0.05], [0, 0.1], "steel")
        wallBox(s, u, [0.75, 0.85], [y - 0.05, y + 0.05], [0, 0.1], "steel")
      } else if (kind === "stencil") {
        flat(new THREE.PlaneGeometry(1.5, 0.75), stencilMat, s, u, 2.15, 0.036)
      }
    }
  }
  // a cable tray along every wall above head height (jumps top out under 3 m), with brackets and bundles
  if (B.h >= 4.5) {
    const ty = Math.min(B.h - 1.1, 3.4)
    for (const s of sides)
      runs(s, (u) => wallBehind(s, u, ty) && !solidAt(solids, wallPoint(s, u, ty, 0.2)), 1.5, (start, len) => {
        const mid = start + len / 2
        const run = [-len / 2 + 0.05, len / 2 - 0.05]
        wallBox(s, mid, run, [ty, ty + 0.02], [0.05, 0.38], "steel")
        wallBox(s, mid, run, [ty, ty + 0.09], [0.36, 0.38], "steel")
        for (let c = 0; c < 3; c++) wallBox(s, mid, run, [ty + 0.02, ty + 0.06 + c * 0.012], [0.08 + c * 0.09, 0.15 + c * 0.09], c === 1 ? "orange" : "rubber")
        for (let a = start + 0.4; a < start + len - 0.3; a += 1.5) wallBox(s, a, [-0.03, 0.03], [ty - 0.12, ty], [0, 0.38], "steel")
      })
  }

  // ---- ice: icicles under the ceiling, frost up the walls, crust in the corners ----
  if (th.ice > 0) {
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xd6ecff, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.85, emissive: 0x2a5878, emissiveIntensity: 0.45, envMapIntensity: 1.6 })
    const cone = new THREE.ConeGeometry(1, 1, 6).rotateX(Math.PI).translate(0, -0.5, 0) // tip down, base at y=0
    const shard = new THREE.IcosahedronGeometry(1, 0)
    const icicles = []
    const crust = []
    for (const s of sides) {
      for (let u = s.from + 0.2; u < s.to - 0.2; u += 0.3) {
        if (rnd() < th.ice * 0.7 && wallBehind(s, u, B.h - 0.3)) {
          // hang from the pipes under the ceiling (room.js runs them on walls over 6 m) or from the ceiling past them
          const k = s.to - s.from > 6 ? rnd() : 1
          const [y, o] = k < 0.4 ? [B.h - 0.36, 0.32] : k < 0.7 ? [B.h - 0.55, 0.5] : [B.h, 0.62 + rnd() * 0.5]
          const len = 0.15 + rnd() ** 3 * (0.35 + 0.9 * th.ice)
          icicles.push({ p: wallPoint(s, u, y, o + (rnd() - 0.5) * 0.06), r: 0.03 + rnd() * 0.05, len })
        }
        if (rnd() < th.ice * 0.25 && wallBehind(s, u, 0.2)) {
          for (let k = 0; k < 3; k++) {
            const r = 0.04 + rnd() * 0.12 * th.ice
            crust.push({ p: wallPoint(s, u + (rnd() - 0.5) * 0.3, r * 0.3, 0.03 + rnd() * 0.12), r })
          }
        }
      }
    }
    const m4 = new THREE.Matrix4()
    const quat = new THREE.Quaternion()
    const e = new THREE.Euler()
    const place = (geo, list, scale) => {
      if (!list.length) return
      const im = new THREE.InstancedMesh(geo, iceMat, list.length)
      list.forEach((it, i) => {
        quat.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6))
        if (geo === cone) quat.identity()
        im.setMatrixAt(i, m4.compose(new THREE.Vector3(...it.p), quat, new THREE.Vector3(...scale(it))))
      })
      group.add(im)
    }
    place(cone, icicles, (it) => [it.r, it.len, it.r])
    place(shard, crust, (it) => [it.r * 1.4, it.r * 0.7, it.r])

    const frostMat = new THREE.MeshBasicMaterial({ map: frostTexture(), transparent: true, opacity: 0.22 + th.ice * 0.3, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xbfe6ff })
    const fh = 0.5 + th.ice * 0.9
    for (const s of sides)
      runs(s, (u) => wallBehind(s, u, 0.3) && wallBehind(s, u, fh), 0.5, (start, len) => {
        const geo = new THREE.PlaneGeometry(len, fh)
        geo.attributes.uv.array.forEach((_, i, a) => i % 2 === 0 && (a[i] *= len / 2))
        flat(geo, frostMat, s, start + len / 2, fh / 2, 0.04)
      })
  }

  // ---- effects ----
  if (q >= 1) {
    const fx = []
    if (th.fx.includes("steam") && emit.steam.length)
      fx.push(jets(emit.steam, [0, 10, 16, 24][q], { vel: [0, 0.6, 0], spread: 0.16, life: 3.4, size: 0.6, grow: 3.4, color: 0xd8e4ec, opacity: 0.16, additive: false, fadeIn: 0.12, fadeOut: 0.3 }))
    if (th.fx.includes("sparks") && emit.sparks.length) {
      const { at, s } = emit.sparks[0]
      const out = s.a === "x" ? [0, 0, s.dir] : [s.dir, 0, 0]
      fx.push(jets([at], [0, 24, 36, 48][q], { vel: [out[0] * 1.4, 1.2, out[2] * 1.4], spread: 1.1, gravity: 9.8, life: 0.8, size: 0.045, color: new THREE.Color(3, 1.5, 0.45), opacity: 1, fadeIn: 0.01, fadeOut: 0.2, burst: 3.7 }))
    }
    if (th.fx.includes("drips")) {
      const spots = []
      for (let i = 0; i < 40 && spots.length < [0, 6, 10, 14][q]; i++) {
        const p = [B.x0 + 0.5 + rnd() * (B.x1 - B.x0 - 1), B.h - 0.12, B.z0 + 0.5 + rnd() * (B.z1 - B.z0 - 1)]
        if ([0.3, 1.5, 3, B.h - 0.5].some((y) => solidAt(solids, [p[0], y, p[2]]))) continue // open drop to the floor only
        spots.push(p)
      }
      const life = Math.sqrt((2 * (B.h - 0.12)) / 9.8)
      if (spots.length) fx.push(jets(spots, 2, { vel: [0, 0, 0], spread: 0, gravity: 9.8, life, size: 0.04, color: 0xcfe6ff, opacity: 0.8, fadeIn: 0.02, fadeOut: 0.98 }))
    }
    if (th.fx.includes("dust"))
      fx.push(motes([0, 160, 260, 400][q], { min: [B.x0, 0, B.z0], max: [B.x1, B.h, B.z1] }, { size: 0.028, color: 0xeef8ff, opacity: 0.85, fall: 0.14, sway: 0.35 }))
    for (const f of fx) {
      group.add(f)
      tickers.push((t) => f.tick(t))
    }
  }
}
