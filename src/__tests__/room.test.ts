import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { Report } from '../components/Room/eggs/egg';
import { bootLines, screenText } from '../components/Room/messages';
import Quality from '../components/Room/quality';
import Tube, { BLINK } from '../components/Room/tube';
import Visit, { type Stage } from '../components/Room/visit';

const run = (seconds: number, step: (dt: number) => void, rate = 60) => {
  for (let frame = 0; frame < seconds * rate; frame++) step(1 / rate);
};

describe.each([15, 60, 144])('visit at %i frames per second', (rate) => {
  let visit: Visit;
  let stages: Stage[];
  let steps: number;
  const wait = (seconds: number) => run(seconds, (dt) => visit.update(dt), rate);

  beforeEach(() => {
    stages = [];
    steps = 0;
    visit = new Visit({ onStage: (stage) => stages.push(stage), onStep: () => (steps += 1) });
  });

  test('holding walks to the desk, letting go stops', () => {
    visit.hold(true);
    wait(1);
    visit.hold(false);
    wait(1);
    const stopped = visit.walked;
    wait(1);
    expect(visit.walked).toBeCloseTo(stopped, 2);
    visit.hold(true);
    wait(6);
    expect(stages).toEqual(['desk']);
    expect(steps).toBe(5);
  });

  test('sits, gets up and wanders off again', () => {
    visit.nudge(1);
    wait(8);
    visit.sit({ boot: true });
    wait(2);
    expect(visit).toMatchObject({ stage: 'sitting', booting: true });
    wait(1);
    expect(visit).toMatchObject({ stage: 'terminal', booting: false, seat: 1 });
    visit.stand();
    wait(2);
    visit.wander();
    wait(4);
    expect(stages).toEqual(['desk', 'sitting', 'terminal', 'leaving', 'desk', 'walk']);
    expect(visit.walked).toBeCloseTo(0.3, 1);
  });

  test('can sit straight down from the door', () => {
    visit.sit({ atOnce: true });
    expect(visit).toMatchObject({ walked: 1, seat: 1 });
    wait(0.2);
    expect(visit.stage).toBe('terminal');
  });

  test('ignores what makes no sense where the visitor is', () => {
    visit.wander();
    visit.stand();
    visit.sit();
    visit.sit();
    visit.nudge(1);
    expect(stages).toEqual(['sitting']);
  });
});

describe('tube', () => {
  let tube: Tube;
  let time: number;
  const wait = (seconds: number) =>
    run(seconds, (dt) => {
      time += dt;
      tube.update(dt, { time });
    });

  beforeEach(() => {
    time = 0;
    tube = new Tube('default', { calm: false });
  });

  test('glows less asleep than awake', () => {
    wait(1);
    const asleep = tube.level;
    tube.on = true;
    wait(1);
    expect(asleep).toBeLessThan(0.7);
    expect(tube.level).toBeCloseTo(1, 1);
  });

  test('is not settled before the power is back', async () => {
    tube.on = true;
    wait(1);
    expect(tube.settled).toBe(true);
    const back = vi.fn();
    void tube.cutPower().then(back);
    run(5, (dt) => {
      if (tube.settled) return;
      time += dt;
      tube.update(dt, { time });
    });
    await Promise.resolve();
    expect(back).toHaveBeenCalledOnce();
    expect(tube.power).toBe(1);
  });

  test('two outages at once end together, and nobody waits for ever', async () => {
    const [first, second] = [vi.fn(), vi.fn()];
    void tube.cutPower().then(first);
    wait(1);
    void tube.cutPower(BLINK).then(second);
    wait(2);
    await Promise.resolve();
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
    expect(tube.power).toBe(1);
  });

  test('takes a moment to change colour', () => {
    wait(1);
    tube.setTheme('retro');
    expect(tube.settled).toBe(false);
    wait(3);
    expect(tube.settled).toBe(true);
    expect(tube.color.b).toBeGreaterThan(tube.color.g);
  });
});

describe('what the screen says', () => {
  const now = {
    snapshot: null,
    reports: [],
    status: null,
    touch: false,
    haunted: false,
    blink: true,
  };
  const at = (stage: Stage, walked: number, clock = 1) => ({
    stage,
    walked,
    clock,
    booting: false,
  });

  test('the machine reports what the visitor did in the room', () => {
    const reports: Report[] = [
      ['coffee', 'missing'],
      ['cat', 'alive'],
    ];
    expect(bootLines(0.6, reports)).toEqual(['RAGx model 1']);
    expect(bootLines(3, reports)).toEqual([
      'RAGx model 1',
      'memory ....... 96 GB',
      'retriever .... ok',
      'reranker ..... ok',
      'coffee ....... missing',
      'cat .......... alive',
      'mounting /home/szymon',
    ]);
  });

  test.each([
    [at('walk', 0.1), ''],
    [at('walk', 0.5), 'hello?'],
    [at('desk', 1, 3), 'press any key'],
    [at('desk', 1, 15), 'still there?'],
  ])('%o says "%s"', (visit, line) => {
    expect(screenText({ ...now, visit })[0]).toEqual([line]);
  });

  test('it is less friendly when something else is in the room', () => {
    const says = (haunted: boolean) => screenText({ ...now, visit: at('desk', 1), haunted })[0];
    expect(says(true)).not.toEqual(says(false));
  });

  test('keeps what the terminal showed, and says when a disk is being read', () => {
    const visit = at('desk', 1);
    expect(screenText({ ...now, visit, snapshot: ['~$ ls'] })[0]).toEqual(['~$ ls', '']);
    expect(screenText({ ...now, visit, status: 'reading a:' })[0]).toEqual(['reading a:']);
  });
});

test('a slow machine loses resolution first, then the glow, then nothing more', () => {
  const quality = new Quality(2);
  const measure = (frames: number, ms: number) =>
    Array.from({ length: frames }, () => quality.measure(ms)).filter(Boolean).length;
  expect(measure(200, 16)).toBe(0);
  expect(measure(600, 60)).toBe(4);
  expect(quality).toMatchObject({ density: 0.85, bloom: false });
  expect(measure(600, 60)).toBe(0);
});
