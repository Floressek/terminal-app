import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

/** `at` counts joints: 1.5 is halfway between the second and the third. */
export interface Ring {
  at: number;
  radius: number;
}

const SIDES = 14;
const ROUND = 0.26;

const centre = new Vector3();
const along = new Vector3();
const across = new Vector3();
const up = new Vector3();
const before = new Vector3();
const after = new Vector3();
const spot = new Vector3();

function follow(joints: readonly Vector3[], at: number) {
  const bone = Math.min(Math.floor(at), joints.length - 2);
  const [from, to] = [joints[bone], joints[bone + 1]];
  if (!from || !to) return;
  centre.lerpVectors(from, to, at - bone);
  along.subVectors(to, from);

  const nearest = Math.round(at);
  const [previous, joint, next] = [joints[nearest - 1], joints[nearest], joints[nearest + 1]];
  if (!previous || !joint || !next || Math.abs(at - nearest) >= ROUND) return;
  const u = (at - nearest + ROUND) / (2 * ROUND);
  before.lerpVectors(joint, previous, ROUND);
  after.lerpVectors(joint, next, ROUND);
  centre
    .copy(before)
    .multiplyScalar((1 - u) ** 2)
    .addScaledVector(joint, 2 * u * (1 - u))
    .addScaledVector(after, u ** 2);
  along
    .subVectors(joint, before)
    .multiplyScalar(1 - u)
    .addScaledVector(after.sub(joint), u);
}

/** A tube over bones that can be pulled over new joints every frame. */
export default class Skin {
  readonly geometry = new BufferGeometry();
  #rings: readonly Ring[];
  #position: BufferAttribute;
  #normal: BufferAttribute;

  constructor(rings: readonly Ring[], bones: number) {
    this.#rings = rings;
    const count = rings.length * (SIDES + 1);
    const uv: number[] = [];
    const index: number[] = [];
    rings.forEach(({ at }, r) => {
      for (let i = 0; i <= SIDES; i++) {
        uv.push(i / SIDES, at / bones);
        if (r === 0 || i === SIDES) continue;
        const here = r * (SIDES + 1) + i;
        const back = here - SIDES - 1;
        index.push(back, here, back + 1, back + 1, here, here + 1);
      }
    });
    this.#position = new BufferAttribute(new Float32Array(count * 3), 3);
    this.#normal = new BufferAttribute(new Float32Array(count * 3), 3);
    this.geometry.setAttribute('position', this.#position);
    this.geometry.setAttribute('normal', this.#normal);
    this.geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    this.geometry.setIndex(index);
  }

  wrap(joints: readonly Vector3[], side: Vector3) {
    let vertex = 0;
    this.#rings.forEach(({ at, radius }, r) => {
      const next = this.#rings[r + 1] ?? { at, radius };
      follow(joints, at);
      const length = along.length() || 1;
      along.divideScalar(length);
      across.copy(side).addScaledVector(along, -side.dot(along)).normalize();
      up.crossVectors(along, across);
      const slope = (radius - next.radius) / Math.max((next.at - at) * length, 1e-5);
      for (let i = 0; i <= SIDES; i++) {
        const angle = (i / SIDES - 0.5) * 2 * Math.PI;
        spot.copy(across).multiplyScalar(Math.sin(angle)).addScaledVector(up, Math.cos(angle));
        this.#position.setXYZ(
          vertex,
          centre.x + spot.x * radius,
          centre.y + spot.y * radius,
          centre.z + spot.z * radius,
        );
        spot.addScaledVector(along, slope).normalize();
        this.#normal.setXYZ(vertex, spot.x, spot.y, spot.z);
        vertex += 1;
      }
    });
    this.#position.needsUpdate = true;
    this.#normal.needsUpdate = true;
  }
}
