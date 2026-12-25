import { Group, Matrix4, Mesh, PlaneGeometry, Vector3 } from 'three';
import type { Vec2 } from '../scene/shapes';
import type { Flesh } from './flesh';
import Skin from './skin';

export type Bones = readonly [near: number, middle: number, far: number];

const FAR_BEND = 0.66;
const TIGHTEST = 2.1;

const SHAPE: Vec2[] = [
  [0, 0.0072],
  [0.5, 0.0092],
  [0.86, 0.0104],
  [1, 0.0106],
  [1.16, 0.0099],
  [1.32, 0.0085],
  [1.5, 0.0074],
  [1.68, 0.0071],
  [1.82, 0.0076],
  [1.92, 0.0086],
  [2, 0.0089],
  [2.08, 0.0085],
  [2.2, 0.0073],
  [2.36, 0.0063],
  [2.55, 0.0059],
  [2.72, 0.0061],
  [2.86, 0.0068],
  [2.95, 0.0074],
  [3.02, 0.0075],
  [3.1, 0.007],
  [3.22, 0.0061],
  [3.38, 0.0056],
  [3.56, 0.0057],
  [3.72, 0.0055],
  [3.84, 0.0048],
  [3.92, 0.0037],
  [3.97, 0.0022],
  [4, 0.0002],
];
const NAIL = { length: 0.024, width: 0.0052, hook: 0.0042 };

/** Position of the fingertip seen from the knuckle, along and across the first bone. */
export function tipAt([near, middle, far]: Bones, bend: number) {
  const all = bend * (1 + FAR_BEND);
  return {
    along: near + middle * Math.cos(bend) + far * Math.cos(all),
    across: middle * Math.sin(bend) + far * Math.sin(all),
  };
}

/** How far the middle joint has to bend to put the tip at a distance from the knuckle. */
export function bendFor(bones: Bones, distance: number) {
  let open = 0;
  let closed = TIGHTEST;
  for (let i = 0; i < 14; i++) {
    const bend = (open + closed) / 2;
    const { along, across } = tipAt(bones, bend);
    if (Math.hypot(along, across) > distance) open = bend;
    else closed = bend;
  }
  return (open + closed) / 2;
}

function createNail() {
  const geometry = new PlaneGeometry(1, 1, 8, 12);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) + 0.5;
    const angle = position.getX(i) * 2.1;
    const narrow = Math.sqrt(1 - 0.94 * Math.max(0, (t - 0.42) / 0.58) ** 1.7);
    position.setXYZ(
      i,
      Math.sin(angle) * NAIL.width * narrow,
      (Math.cos(angle) * 0.9 - 0.12) * NAIL.width - NAIL.hook * t ** 2.4,
      (t - 0.32) * NAIL.length,
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

interface Place {
  root: Vector3;
  knuckle: Vector3;
  back: Vector3;
}

const nailShape = createNail();
const way = new Vector3();
const out = new Vector3();
const side = new Vector3();
const basis = new Matrix4();

/** Inverse kinematics for one finger: tell it what to touch and it bends its joints to reach it. */
export default class Finger {
  readonly group = new Group();
  #bones: Bones;
  #skin: Skin;
  #nail: Mesh;
  #inside = new Vector3();
  #first = new Vector3();
  #second = new Vector3();
  #third = new Vector3();
  #end = new Vector3();

  constructor(bones: Bones, thickness: number, { skin, nail }: Flesh) {
    this.#bones = bones;
    const rings = SHAPE.map(([at, radius]) => ({ at, radius: radius * thickness }));
    this.#skin = new Skin(rings, 4);
    const body = new Mesh(this.#skin.geometry, skin);
    body.frustumCulled = false;
    this.#nail = new Mesh(nailShape, nail);
    this.#nail.scale.setScalar(thickness);
    for (const mesh of [body, this.#nail]) mesh.castShadow = mesh.receiveShadow = true;
    this.group.add(body, this.#nail);
  }

  touch(tip: Vector3, { root, knuckle, back }: Place) {
    const [near, middle, far] = this.#bones;
    way.subVectors(tip, knuckle);
    const bend = bendFor(this.#bones, way.length());
    way.normalize();
    out.copy(back).addScaledVector(way, -back.dot(way)).normalize();
    side.crossVectors(out, way);

    const { along, across } = tipAt(this.#bones, bend);
    let angle = Math.atan2(across, along);
    const extend = (from: Vector3, to: Vector3, length: number) =>
      to
        .copy(from)
        .addScaledVector(way, Math.cos(angle) * length)
        .addScaledVector(out, Math.sin(angle) * length);
    this.#inside.copy(root);
    this.#first.copy(knuckle);
    extend(this.#first, this.#second, near);
    angle -= bend;
    extend(this.#second, this.#third, middle);
    angle -= bend * FAR_BEND;
    extend(this.#third, this.#end, far);
    this.#skin.wrap([this.#inside, this.#first, this.#second, this.#third, this.#end], side);

    way.subVectors(this.#end, this.#third).normalize();
    out.crossVectors(way, side);
    this.#nail.position.lerpVectors(this.#third, this.#end, 0.8);
    this.#nail.quaternion.setFromRotationMatrix(basis.makeBasis(side, out, way));
  }
}
