import {
  Group,
  MathUtils,
  Vector3,
  type Object3D,
  type PerspectiveCamera,
  type SpotLight,
} from 'three';
import horror from '../../../data/horror';
import type { Report, Say } from '../eggs/egg';
import type { Vec2 } from '../scene/shapes';
import type { Seat } from '../seat';
import type Sound from '../sound';
import type Tube from '../tube';
import { BLINK } from '../tube';
import type Visit from '../visit';
import createFlesh from './flesh';
import Follower from './follower';
import Grip, {
  AROUND_A_PHONE,
  AROUND_THE_CASE,
  AWAY,
  COVERING,
  HOLDING,
  PEEKING,
  type Edge,
  type Fingers,
} from './grip';
import { isSeated, nerve, type Habit, type Moment } from './nerve';
import Shadow from './shadow';
import Watchers from './watchers';

const { clamp, damp, degToRad, lerp, smoothstep } = MathUtils;

const CASE = { side: 0.225, top: 0.174 };
const PHONE = 0.74;
const LAMP = 0.25;
const ARRIVAL = { dark: 1.1, flicker: 1.1, over: 1.15 };

interface HandPlan extends Habit {
  from: Vec2;
  fingers: Fingers;
}

const HANDS: HandPlan[] = [
  { from: [-1, 0], patience: [9, 26], fingers: { count: 5, apart: 0.032, offset: 0.025 } },
  { from: [1, 0], patience: [11, 28], fingers: { count: 6, apart: 0.031, offset: 0.03 } },
  {
    from: [0, 1],
    patience: [26, 46],
    late: true,
    fingers: { count: 5, apart: 0.034, offset: 0.012 },
  },
];
const FINGERS = HANDS.reduce((sum, { fingers }) => sum + fingers.count, 0);

interface Hand {
  plan: HandPlan;
  grip: Grip;
}

interface Setup {
  monitor: Object3D;
  tube: Tube;
  moon: SpotLight;
  sound: Sound;
  calm: boolean;
  say: Say;
}

interface Now {
  time: number;
  visit: Visit;
  seat: Seat;
  camera: PerspectiveCamera;
  lamp: number;
  night: boolean;
  busy: boolean;
}

/**
 * Runs horror mode. `on` means it may come, `here` that it has, which is not before the door is
 * shut. `dread` follows from 0 to 1 and drives the moon, the blinds, the sound and the picture.
 */
export default class Haunting {
  readonly group = new Group();
  readonly report: Report = ['fingers', String(FINGERS)];
  on = false;
  here = false;
  dread = 0;
  pointer: Vec2 = [0, 0];
  #monitor: Object3D;
  #tube: Tube;
  #sound: Sound;
  #calm: boolean;
  #say: Say;
  #flesh: ReturnType<typeof createFlesh>;
  #hands: Hand[];
  #shadow: Shadow;
  #watchers = new Watchers();
  #follower = new Follower();
  #phone: Seat | null = null;
  #since = 0;
  #still = 0;
  #nextBlink = 0;
  #nextBeat = 0;

  constructor({ monitor, tube, moon, sound, calm, say }: Setup) {
    this.#monitor = monitor;
    this.#tube = tube;
    this.#sound = sound;
    this.#calm = calm;
    this.#say = say;
    monitor.updateWorldMatrix(true, false);
    this.#flesh = createFlesh(monitor.matrixWorld);
    this.#hands = HANDS.map((plan) => {
      const grip = new Grip(this.#flesh, plan.fingers, () => sound.tap());
      grip.move(edgeAt(plan.from, CASE), AROUND_THE_CASE);
      monitor.add(grip.hand.group);
      return { plan, grip };
    });
    this.#shadow = new Shadow(moon);
    this.group.add(this.#shadow.group, this.#watchers.group, this.#follower.group);
  }

  turn(on: boolean) {
    this.on = on;
    if (on || !this.here) return;
    this.here = false;
    this.#say(horror.leaves);
  }

  /** Comes with a power cut, except for visitors who skipped straight to the terminal. */
  #arrive({ stage, clock }: Visit) {
    this.here = true;
    this.#since = 0;
    this.#still = 0;
    this.#nextBlink = 9;
    this.#nextBeat = 2;
    this.#watchers.shuffle();
    this.#say(horror.arrives);
    if (isSeated(stage) && clock < 1) return;
    this.#sound.door();
    if (this.#tube.power === 1) void this.#tube.cutPower(ARRIVAL);
  }

  /** The visitor did something, so the hands hold back. `loud` is a key or a click. */
  stir(loud: boolean) {
    this.#still = 0;
    if (!loud || !this.here || this.#calm) return;
    const hand = this.#hands[Math.floor(Math.random() * HANDS.length)];
    hand?.grip.twitch(Math.floor(Math.random() * hand.plan.fingers.count));
  }

  update(dt: number, { time, visit, seat, camera, lamp, night, busy }: Now) {
    this.#follower.update(time, this.on && !night ? camera.position : null);
    if (this.on && !this.here && night) this.#arrive(visit);
    const goal = this.here ? 1 : 0;
    this.dread = this.#calm ? goal : damp(this.dread, goal, 2.4, dt);
    if (Math.abs(this.dread - goal) < 0.002) this.dread = goal;
    this.#since += dt;
    this.#still += dt;

    const comes = this.here && lamp < LAMP;
    this.#flesh.light.copy(this.#tube.color).multiplyScalar(this.#tube.level * 0.62);
    const settled = this.#takeHold(visit, seat, camera);
    this.#reach(dt, time, comes && settled ? visit : null);
    const bold = smoothstep(this.#since, 1, 15) * lerp(0.75, 1, smoothstep(visit.walked, 0.1, 0.9));
    this.#shadow.update(this.#calm ? 0 : time, {
      shown: comes && night,
      reach: this.#calm ? 1 : bold,
    });
    this.#watchers.update(dt, {
      time: this.#calm ? 0 : time,
      camera,
      pointer: this.pointer,
      comes,
      dark: this.#tube.power < 0.3,
    });
    if (!comes || this.#calm) return;
    this.#beat(visit);
    if (!busy) this.#blink(visit);
  }

  /** Moves the hands between the monitor and the edges of a phone. False until they have let go. */
  #takeHold({ stage }: Visit, seat: Seat, camera: PerspectiveCamera) {
    const phone = !seat.glass && isSeated(stage) ? seat : null;
    if (phone === this.#phone) return true;
    if (this.#hands.some(({ grip }) => grip.reach > 0.05)) return false;
    this.#phone = phone;
    const distance = this.#monitor.worldToLocal(seat.position.clone()).z;
    const top = distance * Math.tan(degToRad(camera.fov / 2));
    for (const { plan, grip } of this.#hands) {
      if (!phone) grip.move(edgeAt(plan.from, CASE), AROUND_THE_CASE);
      else grip.move(edgeAt(plan.from, { side: top * camera.aspect, top }), AROUND_A_PHONE, PHONE);
    }
    return true;
  }

  #reach(dt: number, time: number, visit: Visit | null) {
    const calm = this.#calm;
    const moment: Moment | null = visit && {
      stage: visit.stage,
      walked: visit.walked,
      still: this.#still,
      dark: this.#tube.power < 1,
      onPhone: this.#phone !== null,
      calm,
    };
    this.#hands.forEach(({ plan, grip }, i) => {
      const pounces = moment?.dark && isSeated(moment.stage);
      const arrived = this.#since > (calm ? 0.3 : 1.3 + i * 0.9);
      const wanted = moment && (pounces || arrived) ? nerve(moment, plan) : AWAY;
      const jumps = calm || (pounces && grip.reach < wanted);
      if (!jumps) grip.update(dt, time, wanted);
      else if (Math.abs(grip.reach - wanted) > 0.5) grip.jump(wanted);
    });
  }

  #blink({ stage }: Visit) {
    if (this.#since < this.#nextBlink || (stage !== 'walk' && stage !== 'desk')) return;
    this.#nextBlink = this.#since + 11 + Math.random() * 9;
    void this.#tube.cutPower(BLINK);
    this.#sound.door();
    this.#watchers.shuffle();
    for (const { grip } of this.#hands)
      if (grip.reach > PEEKING) grip.jump(lerp(HOLDING, COVERING, Math.random()));
  }

  #beat({ stage, walked }: Visit) {
    if (this.#since < this.#nextBeat) return;
    const near = clamp(0.6 * walked + 0.4 * smoothstep(this.#still, 8, 30), 0, 1);
    this.#nextBeat = this.#since + lerp(1.7, 0.85, near);
    if (isSeated(stage) && !this.#hands.some(({ grip }) => grip.reach > HOLDING + 0.1)) return;
    this.#sound.heartbeat();
  }
}

function edgeAt([x, y]: Vec2, { side, top }: { side: number; top: number }): Edge {
  return { middle: new Vector3(x * side, y * top, 0), inward: new Vector3(-x, -y, 0) };
}
