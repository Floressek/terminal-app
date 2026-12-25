import {
  Color,
  Group,
  HemisphereLight,
  MathUtils,
  PointLight,
  SpotLight,
  Vector3,
  type Object3D,
} from 'three';
import type Eyes from '../eyes';
import type Tube from '../tube';
import { castShadow } from './shapes';

const { lerp } = MathUtils;
const WHITE = new Color('#fff');
const FILL_OFFSET = new Vector3(0.22, 0.3, 0);

interface Now {
  tube: Tube;
  seat: number;
  eyes: Eyes;
  glow: number;
}

/** The light the screen throws, what the room throws back, and eyes getting used to the dark. */
export default class Lights {
  readonly group = new Group();
  #tube = new SpotLight('#fff', 0, 0, 1.2, 0.85, 1.9);
  #bounce = new PointLight('#fff', 0, 4, 2);
  #fill = new PointLight('#fff', 0, 2.2, 1.6);
  #ambient = new HemisphereLight('#8fa6bd', '#1c1510', 0.03);

  constructor(monitor: Object3D, { touch }: { touch: boolean }) {
    monitor.updateWorldMatrix(true, false);
    this.#tube.position.copy(monitor.localToWorld(new Vector3(0, 0, 0.03)));
    this.#tube.target.position.copy(monitor.localToWorld(new Vector3(0, -0.12, 1)));
    castShadow(this.#tube, {
      size: touch ? 768 : 1536,
      near: 0.04,
      far: 8,
      bias: -0.0012,
      normalBias: 0.012,
      radius: 5,
    });
    this.#bounce.position.set(0.05, 1.32, -0.2);
    this.group.add(this.#tube, this.#tube.target, this.#bounce, this.#fill, this.#ambient);
  }

  update({ tube, seat, eyes, glow }: Now) {
    const { color, level } = tube;
    this.#tube.color.copy(color);
    this.#tube.intensity = 4.2 * level * (tube.on ? 1 : 0.8);
    this.#bounce.color.copy(color).lerp(WHITE, 0.25);
    this.#bounce.intensity = 0.16 * level * lerp(1, 0.45, seat);
    this.#ambient.intensity = 0.11 + 0.08 * level + 0.5 * glow;

    const { from, at } = eyes.target;
    this.#fill.position.copy(at).lerp(from, 0.45).add(FILL_OFFSET);
    this.#fill.color.copy(color).lerp(WHITE, 0.72);
    this.#fill.intensity = 0.2 * eyes.closeness * (1 - glow);
  }
}
