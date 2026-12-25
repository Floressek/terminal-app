import {
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { additive, type Vec2, type Vec3 } from '../scene/shapes';
import { canvas2d, toTexture } from '../scene/textures';

const { damp } = MathUtils;

const CORNERS: [place: Vec3, apart: number][] = [
  [[-0.66, 1.36, -1.3], 0.062],
  [[-2.02, 2.18, -1.25], 0.075],
  [[0.33, 0.3, -1.2], 0.055],
  [[1.98, 0.62, -1.15], 0.07],
  [[-1.62, 0.7, -1.2], 0.05],
  [[0.44, 1.44, -1.32], 0.058],
  [[-0.3, 0.18, -1.15], 0.045],
];
const SHY = 0.2;

function drawEye() {
  const g = canvas2d(64, 64);
  const shine = g.createRadialGradient(32, 32, 3, 32, 32, 31);
  shine.addColorStop(0, '#fff8e6');
  shine.addColorStop(0.22, '#f3dcb0');
  shine.addColorStop(0.46, '#7d5533');
  shine.addColorStop(0.75, '#1c0f08');
  shine.addColorStop(1, '#000');
  g.fillStyle = shine;
  g.fillRect(0, 0, 64, 64);
  return toTexture(g);
}

interface Pair {
  eyes: Group;
  material: MeshBasicMaterial;
  open: number;
  nextBlink: number;
}

interface Now {
  time: number;
  camera: PerspectiveCamera;
  pointer: Vec2;
  comes: boolean;
  dark: boolean;
}

const seen = new Vector3();

function isNear(eyes: Group, camera: PerspectiveCamera, [x, y]: Vec2) {
  eyes.getWorldPosition(seen).project(camera);
  return Math.hypot(seen.x - x, seen.y + y) < SHY;
}

/** Eyes in the dark corners: one pair at most with the light on, all of them without it. */
export default class Watchers {
  readonly group = new Group();
  #pairs: Pair[];
  #current = 0;
  #hidden = 0;

  constructor() {
    const map = drawEye();
    const lens = new PlaneGeometry(0.024, 0.017);
    this.#pairs = CORNERS.map(([place, apart]) => {
      const material = new MeshBasicMaterial({ ...additive, map, color: '#000' });
      const eyes = new Group();
      for (const side of [-1, 1]) {
        const eye = new Mesh(lens, material);
        eye.position.x = (side * apart) / 2;
        eye.rotation.z = side * -0.16;
        eyes.add(eye);
      }
      eyes.position.set(...place);
      this.group.add(eyes);
      return { eyes, material, open: 0, nextBlink: 0 };
    });
  }

  shuffle() {
    this.#current = (this.#current + 1 + Math.floor(Math.random() * 3)) % this.#pairs.length;
    this.#hidden = 1.5;
  }

  update(dt: number, { time, camera, pointer, comes, dark }: Now) {
    this.#hidden = Math.max(0, this.#hidden - dt);
    this.#pairs.forEach((pair, i) => {
      const { eyes, material } = pair;
      if (i === this.#current && isNear(eyes, camera, pointer)) this.#hidden = 4;
      const daring = i === this.#current && !this.#hidden;
      const wanted = comes && (dark || daring) ? 1 : 0;
      pair.open = dark || !wanted ? damp(pair.open, wanted, 22, dt) : damp(pair.open, 1, 1.1, dt);
      eyes.visible = pair.open > 0.01;
      if (!eyes.visible) return;
      if (time > pair.nextBlink + 0.14) pair.nextBlink = time + 1.4 + Math.random() * 5;
      const lid = time > pair.nextBlink ? 0.08 : 1;
      eyes.scale.set(1, Math.max(0.02, pair.open * lid), 1);
      eyes.quaternion.copy(camera.quaternion);
      material.color.setScalar((dark ? 0.62 : 0.2) * Math.min(1, pair.open * 1.4));
    });
  }
}
