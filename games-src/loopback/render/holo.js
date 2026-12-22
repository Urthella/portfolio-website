// Light made solid: fresnel rim, crawling scanlines, a glitch that tears bands sideways.
import * as THREE from "three"

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uGlitch;
  varying vec3 vN;
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    float band = step(0.9, fract(sin(floor(w.y * 14.0 + uTime * 23.0) * 43758.5453)));
    w.x += band * uGlitch * 0.18 * sin(uTime * 91.0);
    w.z += band * uGlitch * 0.12 * cos(uTime * 77.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vN;
  varying vec3 vW;
  void main() {
    vec3 v = normalize(cameraPosition - vW);
    float fres = pow(clamp(1.0 - abs(dot(normalize(vN), v)), 0.0, 1.0), 2.2);
    float scan = 0.65 + 0.35 * sin(vW.y * 110.0 - uTime * 7.0);
    float sweep = smoothstep(0.0, 0.08, abs(fract(vW.y * 0.6 - uTime * 0.35) - 0.5));
    float a = (0.14 + fres * 0.95) * scan * (0.55 + 0.45 * sweep) * uOpacity;
    gl_FragColor = vec4(uColor * (0.7 + fres * 2.2), a);
  }
`

/** colour: linear rgb, may exceed 1 so bloom catches it. */
export function holoMaterial(color, opacity = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(...color) },
      uTime: { value: 0 },
      uGlitch: { value: 0 },
      uOpacity: { value: opacity },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
}

export const HOLO = {
  echo: [0.35, 0.95, 1.4],
  proj: [0.55, 1.2, 1.8],
  phantom: [1.6, 0.85, 0.3],
}

/** Soft additive gradient for light shafts and vision cones: bright at the top/apex, gone at the far end. */
export function shaftMaterial(color, strength = 0.12) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uStrength: { value: strength }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vW;
      void main() {
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vW;
      void main() {
        vec3 v = normalize(cameraPosition - vW);
        float edge = pow(clamp(abs(dot(normalize(vN), v)), 0.0, 1.0), 1.5);
        float fall = pow(clamp(vUv.y, 0.0, 1.0), 1.6);
        float dust = 0.85 + 0.15 * sin(vW.y * 9.0 + vW.x * 3.0 + uTime * 0.7);
        gl_FragColor = vec4(uColor, edge * fall * uStrength * dust);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
}
