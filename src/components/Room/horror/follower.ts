import { Group, MathUtils, Vector3 } from 'three';
import { black, silhouette, type Vec2 } from '../scene/shapes';
import Hand, { ELBOW } from './hand';

const { lerp, smoothstep } = MathUtils;

const BODY: Vec2[] = [
  [0, 1.78],
  [0.022, 1.78],
  [0.024, 1.72],
  [0.05, 1.69],
  [0.13, 1.675],
  [0.168, 1.64],
  [0.17, 1.57],
  [0.145, 1.48],
  [0.116, 1.28],
  [0.09, 1.04],
  [0.1, 0.9],
  [0.09, 0.5],
  [0.092, 0],
  [0.05, 0],
  [0.01, 0.84],
];
const HEAD: Vec2[] = [
  [0, 0.27],
  [0.034, 0.262],
  [0.057, 0.226],
  [0.063, 0.172],
  [0.056, 0.112],
  [0.045, 0.066],
  [0.026, 0.036],
  [0.022, -0.03],
];
const ARM: Vec2[] = [
  [0, 0.045],
  [0.034, 0.03],
  [0.03, -0.19],
  [0, -0.235],
];
const UPPER_ARM = 0.215;
const HAND = 1.25;
const FINGERS = [-2, -1, 0, 1, 2];
const BEHIND = 1;
const UNSEEN = { x: 0.05, y: -0.6 };

/** The second shadow in the light from the door, right behind the visitor. */
export default class Follower {
  readonly group = new Group();
  #head = silhouette(HEAD);
  #arm = silhouette(ARM);
  #hand = new Hand(FINGERS.length, { skin: black, nail: black });

  constructor() {
    this.#head.position.y = 1.76;
    this.#arm.position.set(0.145, 1.625, 0);
    this.#hand.group.scale.setScalar(HAND);
    this.group.add(silhouette(BODY), this.#head, this.#arm, this.#hand.group);
  }

  update(time: number, visitor: Vector3 | null) {
    this.group.visible = visitor !== null;
    if (!visitor) return;
    const rise = smoothstep(time, 0.8, 1.5);
    const aside = smoothstep(time, 1.3, 2.3);
    this.group.position.set(
      visitor.x + lerp(UNSEEN.x, 0.36, aside),
      lerp(UNSEEN.y, -0.07, rise),
      visitor.z + BEHIND,
    );
    this.#head.rotation.z = 0.42 * smoothstep(time, 2.3, 3.2);
    this.#reach(smoothstep(time, 1.5, 2.5));
  }

  #reach(out: number) {
    const upper = 1.17 * out;
    const lower = -1.85 * out;
    this.#arm.rotation.z = upper;
    const { group } = this.#hand;
    group.rotation.set(Math.PI / 2, lower, 0, 'ZXY');
    group.rotateZ(0.95);
    group.position
      .copy(ELBOW)
      .multiplyScalar(-HAND)
      .applyQuaternion(group.quaternion)
      .add(this.#arm.position);
    group.position.x += UPPER_ARM * Math.sin(upper);
    group.position.y -= UPPER_ARM * Math.cos(upper);
    group.updateMatrix();
    const tips = FINGERS.map(
      (i) => new Vector3(i * lerp(0.02, 0.05, out), -0.05, 0.25 - 0.012 * i * i),
    );
    this.#hand.touch(tips.map((tip) => tip.applyMatrix4(group.matrix)));
  }
}
