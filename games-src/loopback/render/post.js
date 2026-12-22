// Bloom, then a grade: vignette, grain, chromatic fringe, and the tape-rewind tear used when a loop restarts.
import * as THREE from "three"
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"
import { OutputPass } from "three/addons/postprocessing/OutputPass.js"
import { RenderPass } from "three/addons/postprocessing/RenderPass.js"
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js"
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js"

const Grade = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uRewind: { value: 0 },
    uHit: { value: 0 },
    uFade: { value: 0 },
    uVignette: { value: 1 },
    uGrain: { value: 0.035 },
    uTint: { value: new THREE.Color(1, 1, 1) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uRewind, uHit, uFade, uVignette, uGrain;
    uniform vec3 uTint;
    varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 uv = vUv;
      // tape tracking: bands slide sideways while rewinding
      float band = step(0.82, h(vec2(floor(uv.y * 38.0), floor(uTime * 24.0))));
      uv.x += (band * 0.06 + sin(uv.y * 90.0 + uTime * 40.0) * 0.004) * uRewind;
      uv.y += uRewind * 0.01 * sin(uTime * 60.0);
      vec2 c = uv - 0.5;
      float ca = 0.0015 + uRewind * 0.012 + uHit * 0.01;
      vec3 col;
      col.r = texture2D(tDiffuse, uv + c * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - c * ca).b;
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(col, vec3(lum) * vec3(0.75, 0.95, 1.15), uRewind * 0.75);
      col += vec3(0.6, 0.08, 0.04) * uHit * (0.4 + 0.6 * length(c));
      col *= uTint;
      col *= mix(1.0, smoothstep(0.95, 0.25, length(c * vec2(1.1, 1.0))), 0.55 * uVignette);
      col += (h(uv * 900.0 + fract(uTime) * 61.0) - 0.5) * uGrain * (0.6 + lum);
      col *= 1.0 - uRewind * 0.15 * step(0.5, fract(uv.y * 240.0));
      col *= 1.0 - uFade;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
}

export function makePost(renderer, scene, camera, quality) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2())
  const target = new THREE.WebGLRenderTarget(size.x, size.y, {
    type: THREE.HalfFloatType,
    samples: quality === "high" || quality === "ultra" ? 4 : 0,
  })
  const composer = new EffectComposer(renderer, target)
  const render = new RenderPass(scene, camera)
  composer.addPass(render)
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.6, 0.4, 1.05)
  bloom.enabled = quality !== "low"
  composer.addPass(bloom)
  const grade = new ShaderPass(Grade)
  composer.addPass(grade)
  composer.addPass(new OutputPass())
  return {
    composer,
    bloom,
    grade: grade.uniforms,
    setCamera(cam) {
      render.camera = cam
    },
    setScene(s) {
      render.scene = s
    },
    resize(w, h) {
      composer.setSize(w, h)
    },
  }
}
