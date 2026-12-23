// Everyone in the room: Defne, her projection, her echoes, the crew's amber loops and the statues of
// earlier attempts. Bodies come from the simulation; this only draws them.
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { abs, clamp, color, dot, float, normalView, positionGeometry, positionViewDirection, pow, smoothstep, uniform } from "three/tsl"

import { characterGeometry, HELMET } from "./gear.js"
import { crewGeometry, LOOKS } from "./crew.js"
import { depthOnly, holoMaterial, HOLO } from "./holo.js"
import { animate, makeRig } from "./rig.js"
import { CHAIN } from "../story/director.js"
import { STAGE } from "../story/stage.js"
import { suitMaterial } from "./suit.js"
import { surfaces } from "./textures.js"

// where the old attempts stand in core access
const STATUES = [
  [-8.2, -1.5, 1.2], [-8.2, -4, 1.7], [-8.2, -9.5, 1.4], [-8.2, -12.5, 1.6],
  [8.2, -1.5, -1.3], [8.2, -4, -1.6], [8.2, -9.5, -1.5], [8.2, -13, -1.4], [8.2, -16.2, -1.7],
  [-5.5, -16.8, 0.4], [5.5, -16.8, -0.5], [-4.5, -9.8, 2.6],
]

/** The visor: clear when you look straight at her, a mirror at the edges, with two faint readouts low on the glass. */
function glass() {
  const m = new THREE.MeshStandardNodeMaterial({ color: 0x1b2a30, roughness: 0.05, metalness: 0.6, transparent: true, depthWrite: false })
  const rim = pow(clamp(float(1).sub(abs(dot(normalView, positionViewDirection))), 0, 1), 2.4)
  const p = positionGeometry
  const line = (y, w, half) => smoothstep(w * 2, w, abs(p.y.sub(y))).mul(smoothstep(half, half - 0.05, abs(p.x)))
  const hud = line(-0.6, 0.006, 0.4).add(line(-0.64, 0.004, 0.2))
  m.opacityNode = rim.mul(0.75).add(0.09).add(hud.mul(0.35)).min(1)
  m.emissiveNode = color(0x5ce1ff).mul(hud.mul(0.8))
  const g = new THREE.SphereGeometry(1, 36, 22, 0, Math.PI)
  const mesh = new THREE.Mesh(g, m)
  mesh.scale.set(...HELMET.r.map((r) => r - 0.007)) // inside the shell's wall
  return mesh
}

export function makeActors(scene, quality) {
  const S = surfaces(quality)
  const accent = uniform(new THREE.Color(0xff5a1f))
  const cell = { low: 0.017, medium: 0.013 }[quality] ?? 0.011 // body mesh resolution: phones on balanced get the middle one
  const left = uniform(1)
  const suit = {
    body: suitMaterial(S.weave.map, accent, left), // body and gear: one material, one draw
    dark: new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.45, metalness: 0.6 }), // the hose
  }
  const group = new THREE.Group()
  scene.add(group)

  const player = makeRig(characterGeometry(cell, true), suit, { withHose: true })
  const visor = glass()
  visor.position.fromArray(HELMET.c).sub(new THREE.Vector3(0, 1.6, 0)) // the head bone's rest place
  player.bones.head.add(visor)
  group.add(player.root)
  const light = characterGeometry(Math.max(cell, 0.017)) // figures of light share one body: no face, a solid visor, and up to four at once

  const projMat = holoMaterial(HOLO.proj)
  const proj = makeRig(light, suit, { withHose: true })
  proj.wear(projMat)
  proj.root.visible = false
  group.add(proj.root)

  const echoMats = [0, 1, 2].map(() => holoMaterial(HOLO.echo, 0.85))
  const echoes = echoMats.map((m) => {
    const r = makeRig(light, suit, { withHose: true })
    r.wear(m)
    r.root.visible = false
    group.add(r.root)
    return r
  })

  // the crew: solid light, so faces read; each figure fills the depth buffer first, then draws its nearest surface
  const phantomMat = holoMaterial(HOLO.phantom, 0.95, true)
  const depthMat = depthOnly()
  const cargo = new THREE.BoxGeometry(0.2, 0.3, 0.2)
  const phantoms = Object.keys(LOOKS).map(() => {
    const r = makeRig(light, suit)
    r.wear(phantomMat)
    const fill = new THREE.SkinnedMesh(light, depthMat)
    fill.bind(r.body.skeleton, r.body.bindMatrix)
    fill.frustumCulled = false
    fill.renderOrder = -1
    r.root.add(fill)
    const box = new THREE.Mesh(cargo, phantomMat)
    group.add(box)
    r.root.visible = box.visible = false
    group.add(r.root)
    return { r, fill, box, p: [0, 0, 0], look: new THREE.Vector3(), hold: new THREE.Vector3() }
  })
  let act = null // the crew's loop on now: { key, figures, t, end, who, k }

  let statues = null
  const statueMat = holoMaterial([0.45, 0.62, 1.0], 0.55)

  function setAccent(hex) {
    accent.value.set(hex)
  }

  function setLevel(level) {
    if (statues) {
      group.remove(statues)
      for (const m of statues.children) m.geometry.dispose()
      statues = null
    }
    act = null
    for (const f of phantoms) f.r.root.visible = f.box.visible = false
    if (level.id !== "c3a") return
    // frozen poses baked into one merged mesh: a dozen live rigs would cost a dozen draws plus their shadows
    const bodies = []
    const r = makeRig(characterGeometry(0.03), suit) // faint and still: a coarse body is plenty, and 12 dense ones were 233k triangles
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
    }
    statues = new THREE.Group()
    statues.add(new THREE.Mesh(mergeGeometries(bodies), statueMat))
    group.add(statues)
  }

  /** The crew's bodies a room's lines need, one per step: sculpting them takes a moment. */
  function* crewSteps(level) {
    const who = new Set([...level.triggers, ...(level.exits ?? [])].flatMap((t) => [t.say, CHAIN[t.say]]).flatMap((key) => (STAGE[key] ?? []).map((f) => f.who)))
    for (const w of who) {
      crewGeometry(w, Math.max(cell, 0.013) * 1.1)
      yield
    }
  }

  /** A line starts: who speaks it, for s seconds. The first line of a staged key brings its people in. */
  function summon(key, who, s) {
    if (STAGE[key] && act?.key !== key) {
      act = { key, t: 0, k: 0, end: 0, who: null, figures: STAGE[key] }
      act.figures.forEach((f, i) => {
        const { r, fill } = phantoms[i]
        r.body.geometry = fill.geometry = crewGeometry(f.who)
        r.root.scale.setScalar(LOOKS[f.who].scale)
        r.st.init = false
      })
    }
    if (!act) return
    if (act.key === key) act.end = act.t + s + 1.2
    act.who = act.key === key ? who : null
  }

  /** Where someone walking a path at 1.1 m/s is after t seconds: writes p, returns the way they face, or null once there. */
  function along(path, y, t, p) {
    let left = t * 1.1
    for (let i = 0; i < path.length - 1; i++) {
      const [a, b] = [path[i], path[i + 1]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (left < len) {
        p[0] = a[0] + ((b[0] - a[0]) * left) / len
        p[1] = y
        p[2] = a[1] + ((b[1] - a[1]) * left) / len
        return Math.atan2(b[0] - a[0], b[1] - a[1])
      }
      left -= len
    }
    const z = path.at(-1)
    p[0] = z[0]
    p[1] = y
    p[2] = z[1]
    return null
  }

  function playScene(dt, t) {
    const cast = act?.figures ?? []
    if (act) {
      act.t += dt
      let walking = false
      cast.forEach((f, i) => {
        const g = phantoms[i]
        const y = f.y ?? 0
        const way = along(f.path, y, act.t, g.p)
        if (way != null) walking = true
        const to = f.face ?? f.path.at(-1)
        const yaw = way ?? (f.face ? Math.atan2(to[0] - g.p[0], to[1] - g.p[2]) : g.r.st.yaw)
        const speaks = act.who === f.who && act.t < act.end - 1.2
        // whoever isn't speaking looks at the one who is
        const other = !speaks && cast.length > 1 && !f.carry ? cast.findIndex((o) => o.who === act.who) : -1
        const look = other >= 0 && cast.length < 4 ? g.look.set(phantoms[other].p[0], y + 1.6, phantoms[other].p[2]) : null
        const carry = f.carry ? g.hold.set(g.p[0] + Math.sin(yaw) * 0.3, y + 1.06, g.p[2] + Math.cos(yaw) * 0.3) : null
        animate(g.r, { p: g.p, yaw, grounded: true, look, carry, talk: speaks ? 1 : 0 }, dt, t + i * 1.7)
        if (carry) {
          g.box.position.copy(carry)
          g.box.rotation.y = yaw
        }
      })
      const going = act.t > act.end && !walking
      act.k = Math.max(0, Math.min(1, act.k + (going ? -dt * 1.5 : dt * 1.6)))
      phantomMat.uniforms.uCut.value = act.k < 1 ? (cast[0].y ?? 0) + act.k * HEIGHT : 1e3
      if (going && act.k <= 0) act = null
    }
    phantoms.forEach((g, i) => {
      g.r.root.visible = !!act && i < cast.length // set every frame: a warm-up frame shows them too
      g.fill.visible = g.r.root.visible && act.k >= 1 // while they build up, the depth would cut a hole
      g.box.visible = g.r.root.visible && !!cast[i].carry
    })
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

  /** v: interpolated bodies for this frame, and left: how much of the loop is still to run, 0..1. warm: show every figure at Defne's feet, so their shaders compile now. */
  function update(v, dt, t, warm = false) {
    for (const m of [projMat, phantomMat, statueMat, ...echoMats]) m.uniforms.uTime.value = t
    // Defne
    left.value = v.left ?? 1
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
    playScene(dt, t)
    if (warm) {
      phantoms[0].fill.visible = true
      for (const r of [proj, phantoms[0].r, ...echoes]) {
        r.root.visible = true
        r.root.position.copy(player.root.position)
      }
    }
  }

  return { group, update, setLevel, crewSteps, summon, paradox, setAccent, player, proj }
}
