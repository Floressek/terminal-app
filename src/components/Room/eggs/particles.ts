import { BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial } from 'three';
import { additive } from '../scene/shapes';
import { createRandom } from '../scene/textures';

/** Soft round sprites. `motion` is GLSL that sets p, size and alpha from `seed` and uTime. */
export default function createParticles(count: number, seed: number, motion: string) {
  const random = createRandom(seed);
  const seeds = new Float32Array(count * 3).map(() => random());
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('seed', new BufferAttribute(seeds, 3));
  const uniforms = {
    uTime: { value: 0 },
    uLevel: { value: 0 },
    uSize: { value: 1 },
    uColor: { value: new Color('#fff') },
  };
  const points = new Points(
    geometry,
    new ShaderMaterial({
      ...additive,
      uniforms,
      vertexShader: /* glsl */ `
        attribute vec3 seed;
        uniform float uTime;
        uniform float uSize;
        varying float vAlpha;
        void main() {
          vec3 p = vec3(0.0);
          float size = 0.02;
          float alpha = 1.0;
          ${motion}
          vec4 view = modelViewMatrix * vec4(p, 1.0);
          vAlpha = alpha;
          gl_PointSize = uSize * size / -view.z;
          gl_Position = projectionMatrix * view;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uLevel;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(uColor * uLevel * vAlpha * exp(-d * d * 3.0) * smoothstep(1.0, 0.6, d), 1.0);
        }
      `,
    }),
  );
  points.frustumCulled = false;
  return { points, uniforms };
}
