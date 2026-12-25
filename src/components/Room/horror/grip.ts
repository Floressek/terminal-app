import { MathUtils, Matrix4, Vector3 } from 'three';
import { damp, ease } from '../motion';
import type { Vec2 } from '../scene/shapes';
import type { Flesh } from './flesh';
import Hand, { PALM } from './hand';

const { lerp, clamp } = MathUtils;

/** Stances of a hand: behind the edge, fingertips over it, holding on, all over the glass. */
export const AWAY = 0;
export const PEEKING = 1;
export const HOLDING = 2;
export const COVERING = 3;

export interface Edge {
  middle: Vector3;
  inward: Vector3;
}

/** Places are [inward from the edge, out of the front] in metres, `lean` is in radians. */
interface Stance {
  knuckles: Vec2;
  tips: Vec2;
  lean: number;
}

export type Way = readonly [away: Stance, peeking: Stance, holding: Stance, covering: Stance];

export const AROUND_THE_CASE: Way = [
  { knuckles: [0.02, -0.3], tips: [-0.008, -0.12], lean: 0.3 },
  { knuckles: [-0.016, -0.12], tips: [-0.012, 0.004], lean: 0.14 },
  { knuckles: [-0.018, -0.07], tips: [0.031, 0.0065], lean: 0.14 },
  { knuckles: [-0.033, 0], tips: [0.115, 0.003], lean: 0.14 },
];

export const AROUND_A_PHONE: Way = [
  { knuckles: [-0.18, 0.012], tips: [-0.04, 0.003], lean: -1.5 },
  { knuckles: [-0.126, 0.012], tips: [0.001, 0.003], lean: -1.5 },
  { knuckles: [-0.118, 0.012], tips: [0.009, 0.003], lean: -1.5 },
  { knuckles: [-0.082, 0.012], tips: [0.043, 0.003], lean: -1.5 },
];

const LONGER = [0, 0.012, 0.009, 0, -0.014, -0.022];
const STRIDE = 0.017;
const STEP = 0.17;
const LIFT = 0.014;
const CREEP = 0.42;

const mix = (way: Way, reach: number): Stance => {
  const from = Math.min(Math.floor(reach), COVERING - 1);
  const t = reach - from;
  const [a, b] = [way[from] ?? way[0], way[from + 1] ?? way[3]];
  const between = (p: Vec2, q: Vec2): Vec2 => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  return {
    knuckles: between(a.knuckles, b.knuckles),
    tips: between(a.tips, b.tips),
    lean: lerp(a.lean, b.lean, t),
  };
};

/** A fingertip. It stays put until it is too far from where it should be, then takes a step. */
class Tip {
  readonly at = new Vector3();
  #from = new Vector3();
  #to = new Vector3();
  #time = STEP;

  get lifted() {
    return this.#time < STEP;
  }

  put(place: Vector3) {
    this.at.copy(place);
    this.#to.copy(place);
    this.#time = STEP;
  }

  farFrom(place: Vector3) {
    return this.#to.distanceTo(place) > STRIDE;
  }

  lift(place: Vector3) {
    this.#from.copy(this.at);
    this.#to.copy(place);
    this.#time = 0;
  }

  update(dt: number, up: Vector3) {
    if (!this.lifted) return false;
    this.#time += dt;
    const t = clamp(this.#time / STEP, 0, 1);
    this.at
      .lerpVectors(this.#from, this.#to, ease(t))
      .addScaledVector(up, Math.sin(t * Math.PI) * LIFT);
    return !this.lifted;
  }
}

export interface Fingers {
  count: number;
  apart: number;
  offset: number;
}

const basis = new Matrix4();
const out = new Vector3(0, 0, 1);
const across = new Vector3();
const forward = new Vector3();
const back = new Vector3();
const up = new Vector3();
const place = new Vector3();

/** A hand on an edge. It creeps in finger by finger and lets go all at once. */
export default class Grip {
  readonly hand: Hand;
  reach = AWAY;
  #fingers: Fingers;
  #tips: Tip[];
  #edge: Edge = { middle: new Vector3(), inward: new Vector3(1, 0, 0) };
  #way: Way = AROUND_THE_CASE;
  #onTap: () => void;
  #seed: number;

  constructor(flesh: Flesh, fingers: Fingers, onTap: () => void) {
    this.hand = new Hand(fingers.count, flesh);
    this.#fingers = fingers;
    this.#tips = Array.from({ length: fingers.count }, () => new Tip());
    this.#onTap = onTap;
    this.#seed = fingers.offset * 97 + fingers.count;
  }

  move(edge: Edge, way: Way, size = 1) {
    this.#edge = edge;
    this.#way = way;
    this.hand.group.scale.setScalar(size);
    this.jump(AWAY);
  }

  jump(reach: number) {
    this.reach = reach;
    this.#pose(0);
    this.#tips.forEach((tip, i) => tip.put(this.#wanted(i, 0)));
    this.hand.touch(this.#tips.map(({ at }) => at));
    this.hand.group.visible = reach > AWAY + 0.02;
  }

  twitch(i: number) {
    const tip = this.#tips[i % this.#tips.length];
    if (tip && !tip.lifted) tip.lift(tip.at);
  }

  update(dt: number, time: number, wanted: number) {
    const letsGo = wanted < this.reach - 0.02;
    this.reach = letsGo
      ? lerp(this.reach, wanted, damp(6, dt))
      : Math.min(wanted, this.reach + CREEP * dt);
    this.hand.group.visible = this.reach > AWAY + 0.02;
    if (!this.hand.group.visible) return;

    this.#pose(time);
    const { inward } = this.#edge;
    up.copy(out).addScaledVector(inward, this.reach < HOLDING ? -0.9 : -0.15);
    let steps = 0;
    this.#tips.forEach((tip, i) => {
      const there = this.#wanted(i, time);
      if (letsGo) {
        tip.put(tip.at.lerp(there, damp(14 - i, dt)));
      } else if (!tip.lifted && tip.farFrom(there) && steps < 2 && !this.#tips[i - 1]?.lifted) {
        tip.lift(there);
        steps += 1;
      }
      if (tip.update(dt, up)) this.#onTap();
    });
    this.hand.touch(this.#tips.map(({ at }) => at));
  }

  #pose(time: number) {
    const { knuckles, lean } = mix(this.#way, this.reach);
    const { middle, inward } = this.#edge;
    forward.copy(out).multiplyScalar(Math.cos(lean)).addScaledVector(inward, -Math.sin(lean));
    back.copy(out).multiplyScalar(-Math.sin(lean)).addScaledVector(inward, -Math.cos(lean));
    across.crossVectors(back, forward);
    const { group } = this.hand;
    group.quaternion.setFromRotationMatrix(basis.makeBasis(across, back, forward));
    group.position
      .copy(middle)
      .addScaledVector(inward, knuckles[0])
      .addScaledVector(out, knuckles[1])
      .addScaledVector(across, this.#fingers.offset + 0.002 * Math.sin(time * 0.7 + this.#seed))
      .addScaledVector(forward, -PALM + 0.002 * Math.sin(time * 1.1 + this.#seed));
  }

  #wanted(i: number, time: number) {
    const { tips } = mix(this.#way, this.reach);
    const { middle, inward } = this.#edge;
    const { count, apart, offset } = this.#fingers;
    const spread = clamp(this.reach - 1, 0, 1);
    const drift = Math.sin(time * 0.21 + i * 2.4 + this.#seed) * 0.009 * spread;
    const row = (i - (count - 1) / 2) * lerp(0.021, apart, spread);
    return place
      .copy(middle)
      .addScaledVector(inward, tips[0] + (LONGER[i] ?? 0) * (0.5 + 0.55 * spread) + drift)
      .addScaledVector(across, offset + row + drift * 0.6)
      .addScaledVector(out, tips[1])
      .clone();
  }
}
