// Set dressing the sim never sees: wall-mounted kit, floor markings, the lake's ice getting in, and small
// effects (steam, drips, sparks, diamond dust). Everything hugs walls or floors, so nothing blocks a route.
import * as THREE from "three"

import { boxesGeometry } from "./boxes.js"
import { jets, motes } from "./particles.js"

/** A seeded generator, so a room is dressed the same way every visit. */
function seeded(str) {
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

const hex = (n) => `#${n.toString(16).padStart(6, "0")}`

/** A wall readout: grid, a trace and a few lines of station text in the room's glow colour. */
function screenTexture(th, rnd) {
  return canvas(256, 160, (g, w, h) => {
    g.fillStyle = "#020405"
    g.fillRect(0, 0, w, h)
    g.strokeStyle = hex(th.glow)
    g.globalAlpha = 0.18
    for (let x = 0; x < w; x += 16) g.strokeRect(x, 0, 0.5, h)
    for (let y = 0; y < h; y += 16) g.strokeRect(0, y, w, 0.5)
    g.globalAlpha = 0.9
    g.lineWidth = 2
    g.beginPath()
    for (let x = 0; x <= w; x += 4) g.lineTo(x, 104 + Math.sin(x * 0.07 + rnd() * 6) * 14 + (rnd() - 0.5) * 8)
    g.stroke()
    g.fillStyle = hex(th.glow)
    g.font = "600 15px monospace"
    g.fillText(`AYAZ · ${th.sign[0]}`, 12, 24)
    g.globalAlpha = 0.6
    g.font = "12px monospace"
    g.fillText(`LAKE  +${(3 + rnd() * 2).toFixed(1)}°C`, 12, 46)
    g.fillText(`LATTICE  41/41  HELD`, 12, 62)
    g.fillText(`DAY  ${44 + Math.floor(rnd() * 3)}·0${Math.floor(rnd() * 9)}`, 150, 46)
  })
}

/** Worn yellow and black stripes, for the floor in front of doors. */
const hazardTexture = () =>
  canvas(256, 64, (g, w, h) => {
    g.fillStyle = "#14120c"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#e0a91c"
    for (let x = -h; x < w + h; x += 40) {
      g.beginPath()
      g.moveTo(x, h)
      g.lineTo(x + 20, h)
      g.lineTo(x + 20 + h, 0)
      g.lineTo(x + h, 0)
      g.fill()
    }
    g.globalCompositeOperation = "destination-out"
    for (let i = 0; i < 900; i++) {
      g.globalAlpha = Math.random() * 0.5
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 1 + Math.random() * 2)
    }
  })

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

export function dressKit({ level, th, B, q, group, mats, glowMat, tickers, sides, wallBehind, solidAt, solids }) {
  const rnd = seeded(level.id)
  const buckets = { metal: [], dark: [], rail: [], red: [], glow: [] }
  const emit = { steam: [], sparks: [] }

  // a box in a wall's own frame: along the wall from u, up from the floor, out from the surface
  const wallBox = (s, u, [a0, a1], [y0, y1], [o0, o1], bucket) => {
    const out = [s.fixed + s.dir * o0, s.fixed + s.dir * o1].sort((p, q) => p - q)
    buckets[bucket].push(
      s.a === "x" ? { min: [u + a0, y0, out[0]], max: [u + a1, y1, out[1]] } : { min: [out[0], y0, u + a0], max: [out[1], y1, u + a1] },
    )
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
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: screenTexture(th, rnd), emissiveIntensity: 1.1, roughness: 0.3 })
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
        wallBox(s, u, [-0.22, 0.22], [1.19, 1.76], [0.13, 0.145], "metal")
        wallBox(s, u, [0.12, 0.18], [1.64, 1.68], [0.145, 0.16], "glow")
        wallBox(s, u, [-0.04, 0.04], [1.8, B.h - 0.2], [0.03, 0.09], "rail")
        emit.sparks.push({ at: wallPoint(s, u + 0.1, 1.5, 0.2), s })
      } else if (kind === "vent") {
        wallBox(s, u, [-0.4, 0.4], [0.18, 0.72], [0, 0.05], "dark")
        for (let y = 0.24; y < 0.7; y += 0.08) wallBox(s, u, [-0.36, 0.36], [y, y + 0.025], [0.04, 0.08], "metal")
        emit.steam.push(wallPoint(s, u, 0.5, 0.25))
      } else if (kind === "screen") {
        wallBox(s, u, [-0.47, 0.47], [1.28, 1.92], [0, 0.07], "dark")
        flat(new THREE.PlaneGeometry(0.84, 0.52), screenMat, s, u, 1.6, 0.072)
      } else if (kind === "cabinet") {
        wallBox(s, u, [-0.2, 0.2], [0.95, 1.6], [0, 0.17], "red")
        wallBox(s, u, [-0.14, 0.14], [1.3, 1.52], [0.17, 0.18], "metal")
      } else if (kind === "cables") {
        const y = B.h - 0.7 - rnd() * 0.6
        for (let k = 0; k < 3; k++) {
          const sag = 0.25 + k * 0.12
          const pts = [-0.8, -0.4, 0, 0.4, 0.8].map((a) => new THREE.Vector3(...wallPoint(s, u + a, y - sag * (1 - (a / 0.8) ** 2) - k * 0.04, 0.06 + k * 0.03)))
          group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.018, 5), mats.dark))
        }
        wallBox(s, u, [-0.85, -0.75], [y - 0.05, y + 0.05], [0, 0.1], "metal")
        wallBox(s, u, [0.75, 0.85], [y - 0.05, y + 0.05], [0, 0.1], "metal")
      } else if (kind === "stencil") {
        flat(new THREE.PlaneGeometry(1.5, 0.75), stencilMat, s, u, 2.15, 0.01)
      }
    }
  }
  // a cable tray along every wall above head height (jumps top out under 3 m), with brackets and bundles
  if (B.h >= 4.5) {
    const ty = Math.min(B.h - 1.1, 3.4)
    for (const s of sides) {
      let start = null
      for (let u = s.from; u <= s.to + 0.001; u += 0.25) {
        const ok = u < s.to && wallBehind(s, u, ty) && !solidAt(solids, wallPoint(s, u, ty, 0.2))
        if (ok && start === null) start = u
        if ((!ok || u >= s.to) && start !== null) {
          const len = u - start
          if (len > 1.5) {
            const mid = start + len / 2
            const run = [-len / 2 + 0.05, len / 2 - 0.05]
            wallBox(s, mid, run, [ty, ty + 0.02], [0.05, 0.38], "metal")
            wallBox(s, mid, run, [ty, ty + 0.09], [0.36, 0.38], "metal")
            for (let k = 0; k < 3; k++) wallBox(s, mid, run, [ty + 0.02, ty + 0.06 + k * 0.012], [0.08 + k * 0.09, 0.15 + k * 0.09], "dark")
            for (let a = start + 0.4; a < u - 0.3; a += 1.5) wallBox(s, a, [-0.03, 0.03], [ty - 0.12, ty], [0, 0.38], "rail")
          }
          start = null
        }
      }
    }
  }

  const redMat = new THREE.MeshStandardMaterial({ color: 0x8c1d18, roughness: 0.55, metalness: 0.3 })
  const bucketMat = { metal: mats.metal, dark: mats.dark, rail: mats.rail, red: redMat, glow: glowMat(th.glow, 3) }
  for (const [k, list] of Object.entries(buckets)) {
    if (!list.length) continue
    const m = new THREE.Mesh(boxesGeometry(list, 1), bucketMat[k])
    m.receiveShadow = true
    group.add(m)
  }

  // ---- floor stripes in front of every door at floor level ----
  const stripeMat = new THREE.MeshStandardMaterial({ map: hazardTexture(), transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  for (const d of level.doors) {
    const [x0, y0, z0, x1, , z1] = d.box
    if (y0 > 0.05) continue
    const alongX = x1 - x0 > z1 - z0
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    for (const side of [-1, 1]) {
      const p = alongX ? [cx, 0.004, cz + side * 0.55] : [cx + side * 0.55, 0.004, cz]
      if (solidAt(solids, [p[0], 0.2, p[2]])) continue
      const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(x1 - x0, z1 - z0) + 0.2, 0.32), stripeMat)
      m.rotation.set(-Math.PI / 2, 0, alongX ? 0 : Math.PI / 2)
      m.position.set(...p)
      group.add(m)
    }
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
    for (const s of sides) {
      let start = null
      for (let u = s.from; u <= s.to + 0.001; u += 0.25) {
        const ok = u < s.to && wallBehind(s, u, 0.3) && wallBehind(s, u, fh)
        if (ok && start === null) start = u
        if ((!ok || u >= s.to) && start !== null) {
          const len = u - start
          if (len > 0.5) {
            const geo = new THREE.PlaneGeometry(len, fh)
            geo.attributes.uv.array.forEach((_, i, a) => i % 2 === 0 && (a[i] *= len / 2))
            flat(geo, frostMat, s, start + len / 2, fh / 2, 0.04)
          }
          start = null
        }
      }
    }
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
