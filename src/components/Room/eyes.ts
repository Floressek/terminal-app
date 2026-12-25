import {
  CatmullRomCurve3,
  MathUtils,
  Matrix4,
  PerspectiveCamera,
  Quaternion,
  Vector3,
} from 'three';
import type { View } from './eggs/egg';
import { damp } from './motion';
import type { Seat } from './seat';
import { PACE, STEPS } from './visit';
import type Visit from './visit';

const { clamp, degToRad, lerp, radToDeg, smoothstep } = MathUtils;

const LENS = 41;
const NARROWEST = 40;
const UP = new Vector3(0, 1, 0);
const PATH = new CatmullRomCurve3(
  [
    [0.58, 1.6, 3.05],
    [0.46, 1.6, 2.1],
    [0.2, 1.55, 1.2],
    [0.02, 1.44, 0.46],
  ].map(([x, y, z]) => new Vector3(x, y, z)),
);

const ahead = new Vector3();
const turn = new Quaternion();
const matrix = new Matrix4();

interface Now {
  time: number;
  visit: Visit;
  view?: View;
  chair: Seat;
}

/** The camera: follows the path to the desk, leans in to look at things, moves into the chair. */
export default class Eyes {
  camera = new PerspectiveCamera(LENS, 1, 0.02, 20);
  closeness = 0;
  target = { from: new Vector3(), at: new Vector3() };
  #closeUp = { position: new Vector3(), quaternion: new Quaternion() };
  #aim = { x: 0, y: 0 };
  #now = { x: 0, y: 0 };
  #calm: boolean;

  constructor({ calm }: { calm: boolean }) {
    this.#calm = calm;
  }

  look(x: number, y: number) {
    this.#aim.x = clamp(x, -1, 1);
    this.#aim.y = clamp(y, -1, 1);
  }

  resize(aspect: number) {
    const { camera } = this;
    const tall = 2 * Math.atan(Math.tan(degToRad(NARROWEST / 2)) / aspect);
    camera.aspect = aspect;
    camera.fov = Math.max(LENS, radToDeg(tall));
    camera.updateProjectionMatrix();
  }

  update(dt: number, { time, visit, view, chair }: Now) {
    const { camera } = this;
    const mix = damp(5, dt);
    this.#now.x += (this.#aim.x - this.#now.x) * mix;
    this.#now.y += (this.#aim.y - this.#now.y) * mix;

    this.#follow(visit, time);
    this.#leanIn(dt, view);
    const reach = lerp(lerp(1, 0.6, visit.walked), 0.22, this.closeness);
    camera.rotateOnWorldAxis(UP, -this.#now.x * 0.42 * reach);
    camera.rotateX(-this.#now.y * 0.2 * reach);

    if (visit.seat > 0) {
      camera.position.lerp(chair.position, visit.seat);
      camera.quaternion.slerp(chair.quaternion, visit.seat);
    }
  }

  #follow({ walked, speed }: Visit, time: number) {
    const { position } = this.camera;
    PATH.getPoint(walked, position);
    if (!this.#calm) {
      const stride = walked * STEPS * Math.PI;
      const effort = Math.abs(speed) / PACE;
      position.y += Math.abs(Math.sin(stride)) * 0.024 * effort + Math.sin(time * 1.1) * 0.0035;
      position.x += Math.sin(stride) * 0.012 * effort + Math.sin(time * 0.7) * 0.003;
    }
    this.camera.lookAt(ahead.set(0, lerp(1.0, 1.03, walked), -0.9));
  }

  #leanIn(dt: number, view?: View) {
    const { camera, target } = this;
    const { position, quaternion } = this.#closeUp;
    if (view) {
      target.at.set(...view.at);
      const back = camera.aspect < 0.8 ? 1.35 : 1;
      target.from
        .set(...view.from)
        .sub(target.at)
        .multiplyScalar(back)
        .add(target.at);
      turn.setFromRotationMatrix(matrix.lookAt(target.from, target.at, UP));
      const mix = this.closeness < 0.02 ? 1 : damp(4, dt);
      position.lerp(target.from, mix);
      quaternion.slerp(turn, mix);
    }
    this.closeness += ((view ? 1 : 0) - this.closeness) * (this.#calm ? 1 : damp(3.4, dt));
    if (this.closeness < 0.001) return;
    const t = smoothstep(this.closeness, 0, 1);
    camera.position.lerp(position, t);
    camera.quaternion.slerp(quaternion, t);
  }
}
