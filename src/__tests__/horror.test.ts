import { act, renderHook } from '@testing-library/react';
import { MeshBasicMaterial, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { bendFor, tipAt, type Bones } from '../components/Room/horror/finger';
import Grip, {
  AROUND_THE_CASE,
  AWAY,
  COVERING,
  HOLDING,
  PEEKING,
} from '../components/Room/horror/grip';
import { nerve, type Moment } from '../components/Room/horror/nerve';
import horror from '../data/horror';
import { useGhost } from '../hooks/useGhost';

describe('a finger', () => {
  const bones: Bones = [0.08, 0.06, 0.05];
  const reachOf = (bend: number) => {
    const { along, across } = tipAt(bones, bend);
    return Math.hypot(along, across);
  };

  test.each([0.06, 0.1, 0.15, 0.185])('bends to touch what is %f m away', (distance) => {
    expect(reachOf(bendFor(bones, distance))).toBeCloseTo(distance, 4);
  });

  test('stretches for what is too far, and does not break', () => {
    expect(bendFor(bones, 1)).toBeCloseTo(0, 2);
    expect(reachOf(bendFor(bones, 1))).toBeCloseTo(0.19, 3);
  });
});

describe.each([20, 60])('a hand at %i frames per second', (rate) => {
  let grip: Grip;
  let time: number;
  const tap = vi.fn();
  const wait = (seconds: number, wanted: number) => {
    for (let frame = 0; frame < seconds * rate; frame++) {
      time += 1 / rate;
      grip.update(1 / rate, time, wanted);
    }
  };

  beforeEach(() => {
    time = 0;
    tap.mockClear();
    const skin = new MeshBasicMaterial();
    grip = new Grip({ skin, nail: skin }, { count: 5, apart: 0.03, offset: 0 }, tap);
    grip.move({ middle: new Vector3(0.2, 0, 0), inward: new Vector3(-1, 0, 0) }, AROUND_THE_CASE);
  });

  test('creeps in finger by finger, and lets go all at once', () => {
    wait(2, HOLDING);
    expect(grip.reach).toBeGreaterThan(AWAY);
    expect(grip.reach).toBeLessThan(HOLDING);
    wait(5, HOLDING);
    expect(grip.reach).toBe(HOLDING);
    expect(grip.hand.group.visible).toBe(true);
    expect(tap.mock.calls.length).toBeGreaterThan(5);
    wait(1.5, AWAY);
    expect(grip.hand.group.visible).toBe(false);
  });

  test('is somewhere else at once when nobody can see it', () => {
    grip.jump(COVERING);
    expect(grip.reach).toBe(COVERING);
    expect(tap).not.toHaveBeenCalled();
  });
});

describe('its nerve', () => {
  const moment: Moment = {
    stage: 'desk',
    walked: 1,
    still: 0,
    dark: false,
    onPhone: false,
    calm: false,
  };
  const habit = { patience: [9, 26] as [number, number] };

  test.each([
    ['hides the screen from the door', { stage: 'walk', walked: 0.2 }, COVERING],
    ['makes room for someone who comes closer', { stage: 'walk', walked: 0.8 }, HOLDING],
    ['holds on while the visitor does something', { stage: 'terminal' }, HOLDING],
    ['comes closer when nothing moves', { still: 30 }, COVERING],
    ['gives people time to read', { stage: 'terminal', still: 23 }, HOLDING],
    ['but not for ever', { stage: 'terminal', still: 70 }, COVERING],
    ['pounces when the light goes out', { stage: 'terminal', dark: true }, COVERING],
    ['leaves more of a small page free', { stage: 'terminal', onPhone: true }, PEEKING],
    ['has nothing to hold before the page is there', { stage: 'sitting', onPhone: true }, AWAY],
    ['keeps still for those who asked for it', { still: 60, dark: true, calm: true }, HOLDING],
  ] as const)('%s', (_, change, reach) => {
    expect(nerve({ ...moment, ...change }, habit)).toBe(reach);
  });

  test('one hand stays away until nobody expects it', () => {
    const late = { ...habit, late: true };
    expect(nerve(moment, late)).toBe(AWAY);
    expect(nerve({ ...moment, still: 60 }, late)).toBe(COVERING);
  });
});

describe('someone else at the keyboard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const wait = (seconds: number) =>
    act(() => {
      vi.advanceTimersByTime(seconds * 1000);
    });

  test('types when the visitor does not, letter by letter', () => {
    const { result } = renderHook(() => useGhost(true));
    wait(10);
    expect(result.current).toBe('');
    wait(5);
    const start = result.current;
    expect(start).not.toBe('');
    wait(5);
    expect(horror.typed).toContain(result.current);
    expect(result.current.startsWith(start)).toBe(true);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    });
    expect(result.current).toBe('');
  });

  test('stays away in the ordinary mode', () => {
    const { result } = renderHook(() => useGhost(false));
    wait(60);
    expect(result.current).toBe('');
  });
});
