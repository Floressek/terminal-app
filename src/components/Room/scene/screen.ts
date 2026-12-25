import {
  CanvasTexture,
  Color,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';
import type Tube from '../tube';
import { canvas2d } from './textures';

const GLASS = { width: 0.35, height: 0.268, bulge: 0.02 };
const PIXELS = { width: 1024, height: 784 };
const FONT = "'VT323', 'Courier New', monospace";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vNormalView = normalize(normalMatrix * normal);
    vec4 position4 = modelViewMatrix * vec4(position, 1.0);
    vPosition = position4.xyz;
    gl_Position = projectionMatrix * position4;
  }
`;

/** `uOpen`: height of the picture, 0 is a line. `uNear`: calmer glow, so text stays readable. */
const fragmentShader = /* glsl */ `
  uniform sampler2D uText;
  uniform vec3 uColor;
  uniform vec3 uBack;
  uniform float uTime;
  uniform float uLevel;
  uniform float uOpen;
  uniform float uGlitch;
  uniform float uNear;
  uniform float uHole;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vPosition;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float open = max(uOpen, 0.004);
    float y = centered.y / open;
    float inside = 1.0 - smoothstep(0.985, 1.0, abs(y));
    vec2 at = vec2(vUv.x, y * 0.5 + 0.5);

    float band = hash(vec2(floor(at.y * 26.0), floor(uTime * 14.0)));
    at.x += uGlitch * (band - 0.5) * 0.16 * step(0.45, band);

    float text = texture2D(uText, at).r;
    text = max(text, 0.5 * texture2D(uText, at - vec2(0.0022, 0.0)).r);

    float lines = at.y * 240.0;
    float detail = 1.0 - smoothstep(0.2, 0.7, fwidth(lines));
    float scan = 1.0 - 0.34 * detail * (0.5 + 0.5 * sin(lines * 6.2831853));

    float roll = smoothstep(0.0, 0.16, fract(at.y * 0.8 + uTime * 0.09)) * smoothstep(0.5, 0.16, fract(at.y * 0.8 + uTime * 0.09));
    float edge = 1.0 - 0.55 * pow(length(centered * vec2(0.74, 0.78)), 3.0);
    float noise = hash(floor(vUv * vec2(420.0, 320.0)) + fract(uTime) * 91.7) * 0.05;

    float belly = exp(-dot(centered, centered) * 1.1);
    vec3 raster = uBack * 0.5 + uColor * (0.012 + 0.07 * belly + 0.028 * roll + noise * 0.5) * mix(1.0, 0.16, uNear);
    vec3 light = (raster + uColor * text * 2.4 + vec3(1.0) * text * text * 0.35) * scan * edge * uLevel * inside;
    light += uColor * uLevel * inside * (1.0 - smoothstep(0.02, 0.3, uOpen)) * 5.0;

    vec3 normal = normalize(vNormalView);
    vec3 view = normalize(-vPosition);
    float fresnel = pow(clamp(1.0 - dot(normal, view), 0.0, 1.0), 3.0);
    vec3 glass = vec3(0.004, 0.006, 0.006) + vec3(0.05, 0.07, 0.08) * fresnel;

    gl_FragColor = vec4(glass + light, 1.0 - uHole);
  }
`;

export interface DrawOptions {
  size?: number;
  cursor?: boolean;
  center?: boolean;
}

export interface ScreenState {
  time: number;
  near: number;
  hole: boolean;
}

function createGlass() {
  const geometry = new PlaneGeometry(GLASS.width, GLASS.height, 24, 18);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) / (GLASS.width / 2);
    const y = position.getY(i) / (GLASS.height / 2);
    position.setZ(i, GLASS.bulge * (1 - x * x * 0.6) * (1 - y * y * 0.6) - GLASS.bulge * 1.1);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function createTextTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  return texture;
}

export default class Screen {
  readonly mesh: Mesh;
  #g = canvas2d(PIXELS.width, PIXELS.height);
  #texture = createTextTexture(this.#g.canvas);
  #drawn = '';
  #uniforms = {
    uText: { value: this.#texture },
    uColor: { value: new Color() },
    uBack: { value: new Color() },
    uTime: { value: 0 },
    uLevel: { value: 0 },
    uOpen: { value: 1 },
    uGlitch: { value: 0 },
    uNear: { value: 0 },
    uHole: { value: 0 },
  };

  constructor() {
    const uniforms = this.#uniforms;
    const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader });
    this.mesh = new Mesh(createGlass(), material);
    this.draw([]);
  }

  update({ color, back, level, open, power }: Tube, { time, near, hole }: ScreenState) {
    const uniforms = this.#uniforms;
    uniforms.uTime.value = time % 1000;
    uniforms.uColor.value.copy(color);
    uniforms.uBack.value.copy(back);
    uniforms.uLevel.value = level;
    uniforms.uOpen.value = open;
    uniforms.uGlitch.value = power < 1 ? 1 : 0;
    uniforms.uNear.value = near;
    uniforms.uHole.value = hole ? 1 : 0;
  }

  draw(lines: string[], { size = 40, cursor = true, center = false }: DrawOptions = {}) {
    const wanted = JSON.stringify([lines, size, cursor, center]);
    if (wanted === this.#drawn) return;
    this.#drawn = wanted;

    const g = this.#g;
    const { width, height } = PIXELS;
    const left = 64;
    const step = size * 1.08;
    g.fillStyle = '#000';
    g.fillRect(0, 0, width, height);
    g.fillStyle = '#fff';
    g.font = `${size}px ${FONT}`;
    g.textBaseline = 'top';

    const wrapped = lines.flatMap((line) => this.#wrap(line, width - left * 2));
    const visible = wrapped.slice(-Math.floor((height - 96) / step));
    const top = center ? (height - visible.length * step) / 2 : 52;
    visible.forEach((line, i) => g.fillText(line, left, top + i * step));
    if (cursor) {
      const row = Math.max(visible.length - 1, 0);
      g.fillRect(
        left + g.measureText(visible[row] ?? '').width + size * 0.08,
        top + row * step + size * 0.1,
        size * 0.42,
        size * 0.78,
      );
    }
    this.#texture.needsUpdate = true;
  }

  #wrap(line: string, width: number) {
    const out: string[] = [];
    let current = '';
    for (const word of line.split(' ')) {
      const next = current ? `${current} ${word}` : word;
      if (current && this.#g.measureText(next).width > width) {
        out.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    return [...out, current];
  }
}
