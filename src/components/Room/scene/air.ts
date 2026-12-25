import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  Points,
  ShaderMaterial,
} from 'three';
import type Tube from '../tube';
import { SCREEN } from './layout';
import { additive, loft } from './shapes';
import { createRandom } from './textures';

function createBeam() {
  const uniforms = { uColor: { value: new Color() }, uLevel: { value: 0 } };
  const material = new ShaderMaterial({
    ...additive,
    side: DoubleSide,
    uniforms,
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vNormalView;
      varying vec3 vPosition;
      void main() {
        vAlong = clamp(position.z / 1.3, 0.0, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vPosition = p.xyz;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uLevel;
      varying float vAlong;
      varying vec3 vNormalView;
      varying vec3 vPosition;
      void main() {
        float facing = abs(dot(normalize(vNormalView), normalize(-vPosition)));
        float near = smoothstep(0.25, 1.1, length(vPosition));
        gl_FragColor = vec4(uColor * uLevel * pow(clamp(1.0 - vAlong, 0.0, 1.0), 2.4) * pow(facing, 1.6) * near * 0.075, 1.0);
      }
    `,
  });
  const { width, height } = SCREEN;
  const mesh = new Mesh(
    loft([
      { w: width * 0.96, h: height * 0.96, r: 0.03, z: 0.004 },
      { w: width * 2.1, h: height * 2, r: 0.12, z: 0.6 },
      { w: width * 3.5, h: height * 3.3, r: 0.24, z: 1.3 },
    ]),
    material,
  );
  return { mesh, uniforms };
}

function createDust(count: number) {
  const random = createRandom(77);
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    position.set([(random() - 0.5) * 2.6, 0.45 + random() * 1.5, -0.85 + random() * 3.4], i * 3);
    seed[i] = random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('seed', new BufferAttribute(seed, 1));

  const uniforms = {
    uColor: { value: new Color() },
    uLevel: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: 1 },
  };
  const material = new ShaderMaterial({
    ...additive,
    uniforms,
    vertexShader: /* glsl */ `
      attribute float seed;
      uniform float uTime;
      uniform float uSize;
      varying float vLight;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.11 + seed * 40.0) * 0.12;
        p.y += sin(uTime * 0.07 + seed * 71.0) * 0.1;
        p.z += cos(uTime * 0.09 + seed * 23.0) * 0.12;
        float far = length(p);
        vLight = smoothstep(0.45, 0.95, p.z / far) / (0.35 + far * far * 1.3) * (0.4 + seed);
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        vLight *= smoothstep(0.25, 0.7, -view.z);
        gl_PointSize = min(uSize * (0.5 + seed) / -view.z, 14.0);
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uLevel;
      varying float vLight;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4((uColor + 0.25) * uLevel * vLight * smoothstep(0.5, 0.1, d) * 0.5, 1.0);
      }
    `,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return { points, uniforms };
}

/** Haze and dust, visible only where the light of the screen falls. */
export default function createAir({ touch }: { touch: boolean }) {
  const beam = createBeam();
  const dust = createDust(touch ? 160 : 320);
  return {
    beam: beam.mesh,
    dust: dust.points,
    resize(height: number) {
      dust.uniforms.uSize.value = height * 0.0085;
    },
    update({ color, level }: Tube, time: number) {
      for (const { uniforms } of [beam, dust]) {
        uniforms.uColor.value.copy(color);
        uniforms.uLevel.value = level;
      }
      dust.uniforms.uTime.value = time;
    },
  };
}
