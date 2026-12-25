import {
  CustomBlending,
  HalfFloatType,
  MathUtils,
  OneFactor,
  Vector2,
  WebGLRenderTarget,
  ZeroFactor,
  type Camera,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type Quality from '../quality';
import type { Size } from '../seat';

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uExposure: { value: 2.3 },
    uFade: { value: 0 },
    uAspect: { value: 1 },
    uHole: { value: 0 },
    uDread: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uExposure;
    uniform float uFade;
    uniform float uAspect;
    uniform float uHole;
    uniform float uDread;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

    void main() {
      vec2 centered = vUv - 0.5;
      vec2 split = centered * dot(centered, centered) * mix(0.006, 0.014, uDread);
      vec3 color = vec3(texture2D(tDiffuse, vUv - split).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + split).b);
      centered.x *= mix(1.0, uAspect, 0.4);
      float vignette = 1.0 - smoothstep(0.32, mix(0.98, 0.8, uDread), length(centered)) * mix(0.72, 0.92, uDread);
      color = film(color * uExposure * vignette);
      color = mix(color * 12.92, 1.055 * pow(max(color, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, color));
      float grain = hash(gl_FragCoord.xy + fract(uTime) * 517.0) - 0.5;
      color += grain * mix(0.032, 0.046, uDread);
      float solid = mix(1.0, texture2D(tDiffuse, vUv).a, uHole);
      gl_FragColor = vec4(color * uFade * solid, solid);
    }
  `,
};

interface Now {
  time: number;
  fade: number;
  near: number;
  hole: boolean;
  dread: number;
}

/** Bloom, tone mapping, vignette, grain. Keeps the alpha, so the hole in the glass stays open. */
export default function createPost(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.42, 0.62, 0.55);
  const pass = new ShaderPass(GradeShader);
  const grade = pass.uniforms as typeof GradeShader.uniforms;
  Object.assign(bloom.blendMaterial, {
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(pass);

  return {
    composer,
    resize({ width, height }: Size, { density, bloom: glows }: Quality) {
      composer.setPixelRatio(density);
      composer.setSize(width, height);
      bloom.enabled = glows;
      grade.uAspect.value = width / height;
    },
    render({ time, fade, near, hole, dread }: Now) {
      bloom.strength = MathUtils.lerp(0.42, 0.16, near);
      grade.uTime.value = time;
      grade.uFade.value = fade;
      grade.uHole.value = hole ? 1 : 0;
      grade.uDread.value = dread;
      composer.render();
    },
  };
}
