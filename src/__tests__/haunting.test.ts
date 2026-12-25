import { Object3D, PerspectiveCamera, Quaternion, SpotLight, Vector3 } from 'three';
import { beforeEach, expect, test, vi } from 'vitest';
import Haunting from '../components/Room/horror/haunting';
import type { Seat } from '../components/Room/seat';
import Sound from '../components/Room/sound';
import Tube from '../components/Room/tube';
import Visit from '../components/Room/visit';
import horror from '../data/horror';

vi.mock('../utils/canvas', () => {
  const gradient = { addColorStop() {} };
  return {
    context2d: (canvas: HTMLCanvasElement) =>
      new Proxy({ canvas }, { get: (_, name) => (name === 'canvas' ? canvas : () => gradient) }),
  };
});

const FRAME = 1 / 30;
const camera = new PerspectiveCamera();
const seat: Seat = {
  position: new Vector3(0, 0, 0.5),
  quaternion: new Quaternion(),
  glass: { left: 0, top: 0, width: 400, height: 300 },
};
const say = vi.fn();
let haunting: Haunting;
let visit: Visit;
let tube: Tube;
let time: number;

const wait = (seconds: number, { night }: { night: boolean }) => {
  for (let t = 0; t < seconds; t += FRAME) {
    time += FRAME;
    visit.update(FRAME);
    tube.update(FRAME, { time });
    haunting.update(FRAME, { time, visit, seat, camera, lamp: 0, night, busy: false });
  }
};

beforeEach(() => {
  time = 0;
  say.mockClear();
  visit = new Visit({ onStage() {}, onStep() {} });
  tube = new Tube('default', { calm: false });
  haunting = new Haunting({
    monitor: new Object3D(),
    tube,
    moon: new SpotLight(),
    sound: new Sound(),
    calm: false,
    say,
  });
  haunting.turn(true);
});

test('waits until the door is shut, and comes in the dark', () => {
  wait(3, { night: false });
  expect(haunting).toMatchObject({ here: false, dread: 0 });
  expect(tube.power).toBe(1);
  wait(0.2, { night: true });
  expect(haunting.here).toBe(true);
  expect(tube.power).toBe(0);
  expect(say.mock.calls).toEqual([[horror.arrives]]);
  wait(5, { night: true });
  expect(haunting.dread).toBe(1);
  expect(tube.power).toBe(1);
});

test('makes no scene for someone who went straight to the terminal', () => {
  visit.sit({ atOnce: true });
  wait(0.5, { night: true });
  expect(haunting.here).toBe(true);
  expect(tube.power).toBe(1);
});

test('says goodbye, but only if it was there', () => {
  haunting.turn(false);
  expect(say).not.toHaveBeenCalled();
  haunting.turn(true);
  wait(5, { night: true });
  haunting.turn(false);
  expect(say).toHaveBeenLastCalledWith(horror.leaves);
  wait(5, { night: true });
  expect(haunting).toMatchObject({ here: false, dread: 0 });
});
