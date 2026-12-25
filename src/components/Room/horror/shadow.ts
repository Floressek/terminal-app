import { Group, MathUtils, MeshBasicMaterial, Vector3, type SpotLight } from 'three';
import { ROOM } from '../scene/layout';
import Hand from './hand';

const { lerp } = MathUtils;
const SIZE = 3.5;
const NEAR = 0.6;
const RATE = 1 / 11;

/** The claw on the wall: a hand nobody sees, held into the moonlight. */
export default class Shadow {
  readonly group = new Group();
  #hand: Hand;
  #moon: SpotLight;
  #tips: Vector3[];
  #next = 0;

  constructor(moon: SpotLight) {
    const unseen = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.#hand = new Hand(5, { skin: unseen, nail: unseen });
    this.#tips = Array.from({ length: 5 }, () => new Vector3());
    this.#moon = moon;
    this.#hand.group.scale.setScalar(SIZE);
    this.group.add(this.#hand.group);
    this.group.visible = false;
  }

  update(time: number, { shown, reach }: { shown: boolean; reach: number }) {
    if (shown === this.group.visible && (!shown || time < this.#next)) return;
    this.#next = time + RATE;
    this.group.visible = shown;
    this.#moon.shadow.needsUpdate = true;
    if (!shown) return;

    this.group.scale.setScalar(NEAR);
    this.group.position.copy(this.#moon.position).multiplyScalar(1 - NEAR);

    const { group } = this.#hand;
    group.position.set(
      lerp(1.9, 1.02, reach) + 0.05 * Math.sin(time * 0.31),
      lerp(2.5, 1.86, reach) + 0.04 * Math.sin(time * 0.23),
      ROOM.back,
    );
    group.rotation.set(
      Math.PI / 2,
      lerp(-0.7, -0.95, reach) + 0.05 * Math.sin(time * 0.37),
      0,
      'ZXY',
    );
    group.updateMatrix();
    this.#tips.forEach((tip, i) => {
      const close = 0.5 + 0.5 * Math.sin(time * 0.9 - i * 0.7);
      tip
        .set(
          (i - 2) * lerp(0.062, 0.04, close),
          lerp(-0.012, -0.05, close),
          lerp(0.285, 0.2, close),
        )
        .applyMatrix4(group.matrix);
    });
    this.#hand.touch(this.#tips);
  }
}
