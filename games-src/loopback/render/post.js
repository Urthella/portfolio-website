// The frame after the scene: ambient occlusion, wet-floor reflections, temporal AA, bloom from what glows,
// then a grade (tape-rewind tear, chromatic fringe, hit flash, per-room colour, vignette, grain).
import * as THREE from "three"
import {
  convertToTexture,
  densityFogFactor,
  dot,
  emissive,
  exponentialHeightFogFactor,
  float,
  floor,
  Fn,
  fract,
  getNormalFromDepth,
  getViewPosition,
  length,
  max,
  mix,
  mrt,
  mx_noise_float,
  output,
  pass,
  renderOutput,
  sample,
  screenUV,
  sin,
  smoothstep,
  step,
  uniform,
  vec2,
  vec3,
  vec4,
  velocity,
} from "three/tsl"
import { bloom } from "three/addons/tsl/display/BloomNode.js"
import { fxaa } from "three/addons/tsl/display/FXAANode.js"
import { ao } from "three/addons/tsl/display/GTAONode.js"
import { ssr } from "three/addons/tsl/display/SSRNode.js"
import { traa } from "three/addons/tsl/display/TRAANode.js"

/** One set of knobs shared by every pipeline (title and game), so main.js sets them once a frame. */
export const grade = {
  uTime: uniform(0),
  uRewind: uniform(0),
  uHit: uniform(0),
  uFade: uniform(0),
  uVignette: uniform(1),
  uGrain: uniform(0.022),
  uLift: uniform(new THREE.Color(0, 0, 0)),
  uGain: uniform(new THREE.Color(1, 1, 1)),
  uSat: uniform(1),
  uWet: uniform(0.35),
}

/** Distance haze plus a lit mist that pools below knee height. One node for every room; setAtmosphere() retunes it. */
const fogU = { color: uniform(new THREE.Color()), mist: uniform(new THREE.Color()), density: uniform(0.04) }
export const fogNode = Fn(() => {
  const haze = mix(output.rgb, fogU.color, densityFogFactor(fogU.density))
  return vec4(mix(haze, fogU.mist, exponentialHeightFogFactor(fogU.density.mul(2.2), 0.7).mul(0.55)), output.a)
})()
export function setAtmosphere(fog, lamp, density) {
  fogU.color.value.set(fog)
  fogU.mist.value.set(fog).lerp(new THREE.Color(lamp), 0.12)
  fogU.density.value = density
}

const hash = (p) => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453))

/** Where water stands on a floor, 0..1, from world xz: none in a dry room, plenty in the well. The floor material and the reflections share it. */
export const puddles = (xz) => {
  const edge = mix(0.85, 0.22, smoothstep(0.25, 0.85, grade.uWet))
  return smoothstep(edge, edge.add(0.07), mx_noise_float(xz.mul(0.5)).add(mx_noise_float(xz.mul(1.9)).mul(0.2)))
}

/** Floors (normals facing up) take reflections; puddles, found by world-space noise, take them fully. */
const wetness = (depth, normalView, cam) => {
  const nW = cam.world.mul(vec4(normalView, 0)).xyz
  const floorK = smoothstep(0.82, 0.96, nW.y)
  const pv = getViewPosition(screenUV, depth.sample(screenUV).r, cam.projInv)
  const pw = cam.world.mul(vec4(pv, 1)).xyz
  return floorK.mul(mix(grade.uWet.mul(0.35), float(1), puddles(pw.xz)))
}

/**
 * f: the graphics knobs in force ({ ao, ssr, bloom, aa, detail }, see gfx.js).
 * opts.reflect / opts.occlude switch SSR and AO off for scenes that do not want them (the title has a mirror lake).
 * Returns { render(), dispose() }.
 */
export function makePost(renderer, scene, camera, f, { reflect = true, occlude = true } = {}) {
  const useAo = f.ao && occlude
  const useSsr = f.ssr && reflect
  const pipeline = new THREE.RenderPipeline(renderer)
  pipeline.outputColorTransform = false
  const disposables = []

  const scenePass = pass(scene, camera)
  scenePass.setMRT(mrt({ output, emissive: vec4(emissive, 1), velocity }))
  disposables.push(scenePass)
  const color = scenePass.getTextureNode("output")
  const glow = scenePass.getTextureNode("emissive")
  const depth = scenePass.getTextureNode("depth")
  const vel = scenePass.getTextureNode("velocity")

  let hdr = color
  // ?view=ao|ssr|wet|glow shows one buffer instead of the frame
  const view = new URLSearchParams(location.search).get("view")
  let debugView = view === "glow" ? glow : null
  const needNormals = useAo || useSsr
  // camera nodes in a post pass mean the fullscreen quad's camera; these follow the scene's
  const cam = { projInv: uniform(camera.projectionMatrixInverse), world: uniform(camera.matrixWorld) }
  const normal = needNormals ? sample((uv) => getNormalFromDepth(uv, depth.value, cam.projInv)) : null
  if (useAo) {
    const aoPass = ao(depth, null, camera)
    aoPass.resolutionScale = 0.5
    aoPass.radius.value = 0.6
    aoPass.thickness.value = 1
    aoPass.useTemporalFiltering = true
    disposables.push(aoPass)
    const k = aoPass.getTextureNode().sample(screenUV).r
    // darken what is lit, leave what glows
    hdr = color.sub(glow).mul(k).add(glow)
    if (view === "ao") debugView = vec3(k)
  }
  if (useSsr) {
    const ssrPass = ssr(color, depth, normal, { camera, reflectNonMetals: true })
    ssrPass.resolutionScale = 0.5
    ssrPass.maxDistance.value = 24
    ssrPass.thickness.value = 0.3
    ssrPass.quality.value = 0.5
    disposables.push(ssrPass)
    const r = ssrPass.getTextureNode().sample(screenUV)
    const wet = wetness(depth, normal.sample(screenUV).xyz, cam)
    hdr = hdr.add(r.rgb.mul(wet))
    if (view === "ssr") debugView = r.rgb
    if (view === "wet") debugView = vec3(wet)
  }
  if (f.aa === 2) {
    const t = traa(hdr, depth, vel, camera)
    disposables.push(t)
    hdr = t
  }
  if (f.bloom) {
    // bloom only from what glows: the emissive target, plus anything the lights drive past white
    const src = glow.rgb.add(max(color.rgb.sub(2.6), 0).mul(0.5))
    const b = bloom(src, 1, f.detail === "low" || f.detail === "medium" ? 0.4 : 0.55, 0)
    disposables.push(b)
    hdr = vec4(hdr.rgb.add(b.rgb.mul(0.55)), 1)
  }

  const src = convertToTexture(hdr)
  const U = grade
  let out = Fn(() => {
    const uv0 = screenUV
    // tape tracking: bands slide sideways while rewinding
    const band = step(0.82, hash(vec2(floor(uv0.y.mul(38)), floor(U.uTime.mul(24)))))
    const uv = vec2(
      uv0.x.add(band.mul(0.06).add(sin(uv0.y.mul(90).add(U.uTime.mul(40))).mul(0.004)).mul(U.uRewind)),
      uv0.y.add(U.uRewind.mul(0.01).mul(sin(U.uTime.mul(60)))),
    )
    const c = uv.sub(0.5)
    const ca = U.uRewind.mul(0.012).add(U.uHit.mul(0.01)).add(0.0015)
    const hdrCol = vec3(src.sample(uv.add(c.mul(ca))).r, src.sample(uv).g, src.sample(uv.sub(c.mul(ca))).b)
    const lumH = dot(hdrCol, vec3(0.299, 0.587, 0.114))
    let col = mix(hdrCol, vec3(lumH).mul(vec3(0.75, 0.95, 1.15)), U.uRewind.mul(0.75))
    col = col.add(vec3(0.6, 0.08, 0.04).mul(U.uHit).mul(length(c).mul(0.6).add(0.4)))
    // to the screen, then grade in display space
    col = renderOutput(vec4(col, 1)).rgb
    const lum = dot(col, vec3(0.2126, 0.7152, 0.0722))
    col = mix(vec3(lum), col, U.uSat)
    col = col.mul(U.uGain).add(U.uLift.mul(float(1).sub(col)))
    col = col.mul(mix(float(1), smoothstep(0.95, 0.25, length(c.mul(vec2(1.1, 1)))), U.uVignette.mul(0.55)))
    col = col.add(hash(uv.mul(900).add(fract(U.uTime).mul(61))).sub(0.5).mul(U.uGrain).mul(lum.add(0.6)))
    col = col.mul(float(1).sub(U.uRewind.mul(0.15).mul(step(0.5, fract(uv.y.mul(240))))))
    return vec4(col.mul(float(1).sub(U.uFade)), 1)
  })()
  if (f.aa === 1) out = fxaa(out)
  pipeline.outputNode = debugView ? vec4(debugView.rgb, 1) : out

  return {
    render: () => pipeline.render(),
    dispose() {
      for (const d of disposables) d.dispose?.()
      pipeline.dispose()
    },
  }
}
