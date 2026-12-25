import { BoxGeometry, Color, Group, MathUtils, SpotLight, Vector3 } from 'three';
import { ROOM, WINDOW } from './layout';
import { black, castShadow, mesh, silhouette, type Vec2, type Vec3 } from './shapes';

const { clamp, lerp, smoothstep } = MathUtils;

const AJAR = -1.7;
const SHUT = { wait: 1.1, take: 2.4 };
const HELD = 0.7;
const DOORWAY = { x: 0.62, width: 0.92, height: 2.05 };
const MOON = new Color('#8fb2dc');
const BLOOD_MOON = new Color('#ff2a12');

const FIGURE: Vec2[] = [
  [0, 1.8],
  [0.05, 1.79],
  [0.085, 1.73],
  [0.09, 1.66],
  [0.075, 1.59],
  [0.052, 1.54],
  [0.054, 1.5],
  [0.12, 1.47],
  [0.2, 1.44],
  [0.24, 1.37],
  [0.262, 1.2],
  [0.28, 1.0],
  [0.292, 0.82],
  [0.28, 0.73],
  [0.252, 0.74],
  [0.242, 0.9],
  [0.222, 1.08],
  [0.186, 1.26],
  [0.17, 1.08],
  [0.166, 0.96],
  [0.186, 0.84],
  [0.196, 0.62],
  [0.184, 0.42],
  [0.174, 0.2],
  [0.18, 0.05],
  [0.2, 0],
  [0.1, 0],
  [0.098, 0.2],
  [0.094, 0.42],
  [0.06, 0.66],
  [0.012, 0.8],
];

const block = (size: Vec3, position: Vec3) =>
  mesh(new BoxGeometry(...size), black, position, { receive: false });

function createWall() {
  const { x, width, height } = DOORWAY;
  const { left, right, front, height: top } = ROOM;
  const parts: [from: number, to: number, low: number, high: number][] = [
    [left - 1, x - width / 2, 0, top + 1],
    [x + width / 2, right + 1, 0, top + 1],
    [x - width / 2, x + width / 2, height, top + 1],
  ];
  return parts.map(([from, to, low, high]) =>
    block([to - from, high - low, 0.1], [(from + to) / 2, (low + high) / 2, front]),
  );
}

function createLeaf() {
  const { x, width, height } = DOORWAY;
  const leaf = new Group();
  leaf.position.set(x - width / 2, 0, ROOM.front + 0.06);
  leaf.add(block([width + 0.04, height + 0.3, 0.045], [width / 2, height / 2 + 0.15, 0]));
  return leaf;
}

interface Setup {
  touch: boolean;
  calm: boolean;
  onShut: () => void;
}

interface Visitor {
  position: Vector3;
  seat: number;
  dread: number;
  followed: boolean;
}

/** The door behind the visitor. Only its light is seen: the lamp in the corridor, then the moon. */
export default class Door {
  readonly group = new Group();
  readonly light = new SpotLight('#ffab62', 0, 0, 0.2, 0.2, 0);
  #doorway = new Group();
  #leaf = createLeaf();
  #person = silhouette(FIGURE);
  #shutAt: number | null = null;
  #calm: boolean;
  #onShut: () => void;

  constructor({ touch, calm, onShut }: Setup) {
    this.#calm = calm;
    this.#onShut = onShut;
    this.#doorway.add(...createWall(), this.#leaf, this.#person);
    this.light.position.set(1.12, 2.35, ROOM.front + 5.8);
    this.light.target.position.set(0.08, 0.72, -1);
    castShadow(this.light, {
      size: touch ? 1024 : 2048,
      near: 1,
      far: 16,
      bias: -0.0008,
      normalBias: 0.02,
      radius: 7,
    });
    this.light.shadow.autoUpdate = true;
    this.group.add(this.#doorway, this.light, this.light.target);
  }

  update(time: number, { position, seat, dread, followed }: Visitor) {
    if (this.#shutAt !== null) {
      const seen = smoothstep(time - this.#shutAt, 0.3, 5);
      this.light.intensity = lerp(1.5, 2.1, dread) * seen * lerp(1, 0.3, seat);
      this.light.color.lerpColors(MOON, BLOOD_MOON, dread);
      return;
    }
    const wait = SHUT.wait + (followed ? HELD : 0);
    const t = clamp((time - wait) / SHUT.take, 0, 1);
    this.#leaf.rotation.y = AJAR * (1 - smoothstep(t, 0, 1));
    this.light.intensity = 2.6;
    this.#person.position.set(position.x, 0, position.z + 0.35);
    if (t < 1 && !this.#calm) return;
    this.#onShut();
    this.shut(time);
  }

  get isShut() {
    return this.#shutAt !== null;
  }

  shut(time: number) {
    if (this.#shutAt !== null) return;
    this.#shutAt = time;
    this.#doorway.visible = false;
    this.#becomeMoon();
  }

  #becomeMoon() {
    const { light } = this;
    const aim = new Vector3(1.15, 1.62, ROOM.back);
    const pane = new Vector3(ROOM.left, WINDOW.y, WINDOW.z);
    const away = pane.clone().sub(aim).normalize();
    light.color.copy(MOON);
    light.target.position.copy(aim);
    light.position.copy(pane).addScaledVector(away, 4.5);
    light.position.y += 0.62;
    light.shadow.autoUpdate = false;
    light.shadow.needsUpdate = true;
  }
}
