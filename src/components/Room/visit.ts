import { MathUtils } from 'three';
import { damp, ease } from './motion';

const { clamp, smoothstep } = MathUtils;

export const STEPS = 5;
export const PACE = 0.25;
const ARRIVED = 0.985;

const SIT = { wait: 0, lean: 1.15, open: 0.1 };
const BOOT = { wait: 1, lean: 1.6, open: 2.9 };
const GET_UP = 1.25;

export type Stage = 'walk' | 'desk' | 'sitting' | 'terminal' | 'leaving';

interface Listeners {
  onStage: (stage: Stage) => void;
  onStep: () => void;
}

/**
 * Where the visitor is and how they move. The only place that changes the stage: walk -> desk ->
 * sitting -> terminal -> leaving -> desk.
 */
export default class Visit {
  stage: Stage = 'walk';
  clock = 0;
  walked = 0;
  speed = 0;
  seat = 0;
  booting = false;
  #holding = false;
  #toGo = 0;
  #on: Listeners;

  constructor(listeners: Listeners) {
    this.#on = listeners;
  }

  get standing() {
    return this.stage === 'walk' || this.stage === 'desk';
  }

  hold(on: boolean) {
    this.#holding = on;
  }

  nudge(distance: number) {
    if (this.stage === 'walk') this.#toGo = clamp(this.#toGo + distance, -0.3, 1);
  }

  halt() {
    this.#toGo = 0;
  }

  /** Steps back from the desk until the whole room is in view. */
  wander() {
    if (this.stage !== 'desk') return;
    this.speed = 0;
    this.#enter('walk');
    this.#toGo = 0.3 - this.walked;
  }

  sit({ boot = false, atOnce = false } = {}) {
    if (this.stage === 'sitting' || this.stage === 'terminal') return;
    this.booting = boot;
    if (atOnce) this.walked = this.seat = 1;
    this.#enter('sitting');
  }

  stand() {
    if (this.stage === 'terminal') this.#enter('leaving');
  }

  update(dt: number) {
    this.clock += dt;
    if (this.stage === 'walk') this.#walk(dt);
    else if (this.stage === 'sitting') this.#sitDown();
    else if (this.stage === 'leaving') this.#getUp();
  }

  #enter(stage: Stage) {
    this.stage = stage;
    this.clock = 0;
    this.#on.onStage(stage);
  }

  #walk(dt: number) {
    let pace = this.#holding ? PACE : 0;
    if (!pace && Math.abs(this.#toGo) > 0.001) pace = Math.sign(this.#toGo) * PACE;
    if (pace > 0) pace *= smoothstep(1 - this.walked, -0.02, 0.1);
    this.speed += (pace - this.speed) * damp(5, dt);

    const before = this.walked;
    this.walked = clamp(before + this.speed * dt, 0, 1);
    this.#toGo = Math.abs(this.#toGo) < 0.001 ? 0 : this.#toGo - (this.walked - before);

    const footstep = (walked: number) => Math.floor(walked * STEPS + 0.5);
    if (footstep(before) !== footstep(this.walked)) this.#on.onStep();
    if (this.walked > ARRIVED && this.speed > 0) this.#enter('desk');
  }

  #sitDown() {
    const { wait, lean, open } = this.booting ? BOOT : SIT;
    this.seat = Math.max(this.seat, ease(clamp((this.clock - wait) / lean, 0, 1)));
    if (this.seat < 1 || this.clock <= open) return;
    this.booting = false;
    this.#enter('terminal');
  }

  #getUp() {
    this.seat = 1 - ease(clamp(this.clock / GET_UP, 0, 1));
    if (this.seat === 0) this.#enter('desk');
  }
}
