// Everyone in the room: Defne, her projection, her echoes, the crew's amber loops and the statues of
// earlier attempts. Bodies come from the simulation; this only draws them.
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { uniform } from "three/tsl"

import { holoMaterial, HOLO } from "./holo.js"
import { animate, makeRig } from "./rig.js"
import { suitMaterial } from "./suit.js"
import { surfaces } from "./textures.js"

// crew loops: which line summons them and where they walk
const PHANTOMS = {
  c1a_door: { path: [[-6.5, -11.5], [5.5, -12.5]], y: 0 },
  c1b_through: { path: [[-3.5, -16.5], [3.5, -15.5]], y: 0 },
  c1c_ghost: { path: [[-5.5, -13], [2.5, -12.5]], y: 4 },
  c2c_gate: { path: [[-4.5, -20], [4.5, -21]], y: 0 },
}
// where the old attempts stand in core access
const STATUES = [
  [-8.2, -1.5, 1.2], [-8.2, -4, 1.7], [-8.2, -9.5, 1.4], [-8.2, -12.5, 1.6],
  [8.2, -1.5, -1.3], [8.2, -4, -1.6], [8.2, -9.5, -1.5], [8.2, -13, -1.4], [8.2, -16.2, -1.7],
  [-5.5, -16.8, 0.4], [5.5, -16.8, -0.5], [-4.5, -9.8, 2.6],
]

export function makeActors(scene, quality) {
  const S = surfaces(quality)
  const accent = uniform(new THREE.Color(0xff5a1f))
  const cell = quality === "low" ? 0.017 : 0.011
  const suit = {
    body: suitMaterial(S.weave.map, accent),
    suit: new THREE.MeshStandardMaterial({ color: 0xb9bfc6, roughness: 0.68, metalness: 0.05, map: S.weave.map, normalMap: S.weave.normalMap, normalScale: new THREE.Vector2(0.4, 0.4) }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.45, metalness: 0.6 }),
    accent: new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.5, metalness: 0.1 }),
    visor: new THREE.MeshStandardMaterial({ color: 0x0a1a24, roughness: 0.05, metalness: 0.9, envMapIntensity: 1.6 }),
    glow: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x5ce1ff, emissiveIntensity: 3 }),
  }
  const group = new THREE.Group()
  scene.add(group)

  const player = makeRig(suit, { withHose: true, cell })
  group.add(player.root)

  const projMat = holoMaterial(HOLO.proj)
  const proj = makeRig(suit, { withHose: true, cell })
  proj.wear(projMat)
  proj.root.visible = false
  group.add(proj.root)

  const echoMats = [0, 1, 2].map(() => holoMaterial(HOLO.echo, 0.85))
  const echoes = echoMats.map((m) => {
    const r = makeRig(suit, { withHose: true, cell })
    r.wear(m)
    r.root.visible = false
    group.add(r.root)
    return r
  })

  const phantomMat = holoMaterial(HOLO.phantom, 0.8)
  const phantom = makeRig(suit, { cell })
  phantom.wear(phantomMat)
  phantom.root.visible = false
  group.add(phantom.root)
  let walk = null

  let statues = null
  const statueMat = holoMaterial([0.45, 0.62, 1.0], 0.55)

  function setAccent(hex) {
    suit.accent.color.set(hex)
    accent.value.set(hex)
  }

  function setLevel(level) {
    if (statues) {
      group.remove(statues)
      for (const m of statues.children) m.geometry.dispose()
      statues = null
    }
    walk = null
    phantom.root.visible = false
    if (level.id !== "c3a") return
    // frozen poses baked into two merged meshes (bodies, gear): a dozen live rigs would cost hundreds of draws
    const bodies = []
    const gear = []
    const r = makeRig(suit, { cell })
    const v = new THREE.Vector3()
    for (const [x, z, yaw] of STATUES) {
      r.st.init = false
      animate(r, { p: [x, 0, z], yaw, grounded: true }, 1 / 60, x * 3 + z)
      r.bones.upperArmL.rotation.x = -0.2 + Math.sin(x * z) * 0.5
      r.bones.upperArmR.rotation.x = 0.1 + Math.cos(x + z) * 0.6
      r.bones.head.rotation.x = 0.3
      r.root.updateMatrixWorld(true)
      const g = new THREE.BufferGeometry()
      const src = r.body.geometry.attributes.position
      const pos = new Float32Array(src.count * 3)
      for (let i = 0; i < src.count; i++) {
        r.body.applyBoneTransform(i, v.fromBufferAttribute(src, i)).applyMatrix4(r.body.matrixWorld).toArray(pos, i * 3)
      }
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3))
      g.setIndex(r.body.geometry.index)
      g.computeVertexNormals()
      bodies.push(g)
      for (const m of r.parts) {
        const pg = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
        for (const k of Object.keys(pg.attributes)) if (k !== "position" && k !== "normal") pg.deleteAttribute(k)
        gear.push(pg.applyMatrix4(m.matrixWorld))
      }
    }
    statues = new THREE.Group()
    statues.add(new THREE.Mesh(mergeGeometries(bodies), statueMat), new THREE.Mesh(mergeGeometries(gear), statueMat))
    group.add(statues)
  }

  /** A crew loop walks across while their line plays. */
  function summon(key) {
    const p = PHANTOMS[key]
    if (!p) return
    walk = { ...p, t: 0, len: Math.hypot(p.path[1][0] - p.path[0][0], p.path[1][1] - p.path[0][1]) }
    phantom.root.visible = true
  }

  const glitch = [0, 0, 0]
  function paradox(i) {
    glitch[i] = 1
  }

  // echoes and the projection build up from the feet when they (re)appear and come apart from the head when they go
  const HEIGHT = 2.1
  let lastLoopT = 0
  const phase = new Map() // rig -> { k: 0..1 built, out, y: feet height, last: [x, z] }
  function materialize(rig, mat, body, dt, restart) {
    let s = phase.get(rig)
    if (body) {
      if (!s || s.out || restart || Math.hypot(body.p[0] - s.last[0], body.p[2] - s.last[1]) > 1.5) s = { k: 0 }
      s.k = Math.min(1, s.k + dt * 2.4)
      s.y = body.p[1]
      s.last = [body.p[0], body.p[2]]
      phase.set(rig, s)
      mat.uniforms.uCut.value = s.k < 1 ? s.y + s.k * HEIGHT : 1e3
      return true
    }
    if (!s) return false
    s.out = true
    s.k -= dt * 3
    if (s.k <= 0) {
      phase.delete(rig)
      return false
    }
    mat.uniforms.uCut.value = s.y + s.k * HEIGHT
    return true
  }

  /** v: interpolated bodies for this frame. */
  function update(v, dt, t) {
    for (const m of [projMat, phantomMat, statueMat, ...echoMats]) m.uniforms.uTime.value = t
    // Defne
    animate(player, v.player, dt, t)
    // projection
    proj.root.visible = materialize(proj, projMat, v.proj, dt)
    if (v.proj) animate(proj, v.proj, dt, t)
    // echoes: a loop restart sends them all back to their first frame
    const restart = v.loopT < lastLoopT
    lastLoopT = v.loopT
    echoes.forEach((r, i) => {
      const e = v.echoes[i]
      glitch[i] = Math.max(0, glitch[i] - dt * 2)
      echoMats[i].uniforms.uGlitch.value = glitch[i] + (e?.scanned ? 0.5 + 0.5 * Math.sin(t * 30) : 0)
      r.root.visible = materialize(r, echoMats[i], e, dt, restart) || glitch[i] > 0
      if (!e) return
      animate(r, e, dt, t)
    })
    // a crew loop
    if (walk) {
      walk.t += dt
      const k = Math.min(1, (walk.t * 1.1) / walk.len)
      const [a, b] = walk.path
      const p = [a[0] + (b[0] - a[0]) * k, walk.y, a[1] + (b[1] - a[1]) * k]
      animate(phantom, { p, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), grounded: true }, dt, t)
      const fade = Math.min(1, walk.t / 0.8) * (k < 1 ? 1 : Math.max(0, 1 - (walk.t - walk.len / 1.1) / 1.2))
      phantomMat.uniforms.uOpacity.value = 0.8 * fade
      if (fade <= 0 && k >= 1) {
        walk = null
        phantom.root.visible = false
      }
    }
  }

  return { group, update, setLevel, summon, paradox, setAccent, player, proj }
}
