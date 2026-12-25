import { Group, Mesh, Vector3 } from 'three';
import Finger, { type Bones } from './finger';
import type { Flesh } from './flesh';
import Skin, { type Ring } from './skin';

const BONES: Bones = [0.084, 0.064, 0.049];
const LENGTHS = [0.93, 1.03, 1, 0.9, 0.76, 0.68];
const APART = 0.0205;
export const PALM = 0.092;

const ARM: Ring[] = [
  { at: 0, radius: 0.002 },
  { at: 0.1, radius: 0.017 },
  { at: 0.6, radius: 0.024 },
  { at: 1, radius: 0.019 },
  { at: 1.6, radius: 0.0175 },
  { at: 2, radius: 0.0185 },
  { at: 2.4, radius: 0.022 },
  { at: 2.75, radius: 0.0225 },
  { at: 2.95, radius: 0.014 },
  { at: 3, radius: 0.002 },
];
export const ELBOW = new Vector3(0, -0.12, -0.42);
const FOREARM = new Vector3(0, -0.05, -0.24);
const ACROSS = new Vector3(1, 0, 0);
const BACK = new Vector3(0, 1, 0.3).normalize();

interface Knuckle {
  finger: Finger;
  root: Vector3;
  at: Vector3;
}

/** Points along z, with its back along y and the fingers side by side along x. */
export default class Hand {
  readonly group = new Group();
  readonly count: number;
  #knuckles: Knuckle[];

  constructor(count: number, flesh: Flesh) {
    this.count = count;
    const middle = (count - 1) / 2;
    this.#knuckles = Array.from({ length: count }, (_, i) => {
      const long = LENGTHS[i] ?? 0.68;
      const [near, mid, far] = BONES;
      const finger = new Finger([near * long, mid * long, far * long], 0.76 + 0.14 * long, flesh);
      const off = (i - middle) / middle;
      const at = new Vector3(
        off * middle * APART,
        0.004 * (1 - off * off),
        PALM - 0.012 * off * off,
      );
      const root = new Vector3(at.x * 0.8, at.y - 0.002, at.z - 0.045);
      this.group.add(finger.group);
      return { finger, root, at };
    });
    this.group.add(this.#createArm(flesh));
  }

  #createArm({ skin }: Flesh) {
    const arm = new Skin(ARM, 16);
    arm.wrap([ELBOW, FOREARM, new Vector3(), new Vector3(0, 0, PALM)], ACROSS);
    const mesh = new Mesh(arm.geometry, skin);
    mesh.scale.set((this.count * APART + 0.004) / 0.045, 0.62, 1);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  /** `tips` are in the space the hand is in, not relative to the hand. */
  touch(tips: readonly Vector3[]) {
    this.group.updateMatrix();
    const inside = this.group.matrix.clone().invert();
    this.#knuckles.forEach(({ finger, root, at }, i) => {
      const tip = tips[i];
      if (tip) finger.touch(tip.clone().applyMatrix4(inside), { root, knuckle: at, back: BACK });
    });
  }
}
