import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import Sound from '../components/Room/sound';

const param = () => ({
  value: 0,
  setTargetAtTime() {},
  setValueAtTime() {},
  exponentialRampToValueAtTime() {},
});
const node = () => ({
  type: '',
  gain: param(),
  frequency: param(),
  detune: param(),
  playbackRate: param(),
  pan: param(),
  Q: param(),
  inputs: [] as unknown[],
  connect<Next extends { inputs?: unknown[] }>(next: Next) {
    next.inputs?.push(this);
    return next;
  },
  start() {},
  stop() {},
});

const speakers: Speaker[] = [];
class Speaker {
  state = 'running';
  currentTime = 0;
  sampleRate = 800;
  destination = node();
  played = 0;
  createGain = node;
  createBiquadFilter = node;
  createStereoPanner = node;
  createConvolver = node;
  createOscillator = node;
  createBuffer = (_: number, length: number) => {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  };
  constructor() {
    speakers.push(this);
  }
  createBufferSource() {
    this.played += 1;
    return node();
  }
  resume = () => this.#become('running');
  suspend = () => this.#become('suspended');
  close = () => this.#become('closed');
  #become(state: string) {
    this.state = state;
    return Promise.resolve();
  }
}

/** How many noises start while `action` runs. */
const played = (action: () => void) => {
  const before = speakers[0]?.played ?? 0;
  action();
  return (speakers[0]?.played ?? 0) - before;
};

const visitor = { hasBeenActive: false };
const click = () => {
  visitor.hasBeenActive = true;
  window.dispatchEvent(new Event('pointerdown'));
};
const look = (away: boolean) => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(away);
  document.dispatchEvent(new Event('visibilitychange'));
};

let sound: Sound;
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('AudioContext', Speaker);
  Object.defineProperty(navigator, 'userActivation', { value: visitor, configurable: true });
  visitor.hasBeenActive = false;
  speakers.length = 0;
  sound = new Sound();
});
afterEach(() => {
  sound.dispose();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test('waits for a sign of the visitor, as browsers want it', () => {
  sound.turn(true);
  sound.step();
  expect(speakers).toHaveLength(0);
  click();
  click();
  expect(speakers).toHaveLength(1);
  expect(played(() => sound.step())).toBeGreaterThan(0);
});

test('starts at once when the visitor clicked before there was a room', () => {
  click();
  sound.turn(true);
  expect(speakers).toHaveLength(1);
});

test('makes nothing of a click while it is off', () => {
  sound.turn(false);
  click();
  expect(speakers).toHaveLength(0);
});

test('is quiet in a tab nobody looks at, and saves nothing up for later', () => {
  click();
  sound.turn(true);
  look(true);
  expect(speakers[0]?.state).toBe('suspended');
  expect(played(() => sound.door())).toBe(0);
  expect(played(() => vi.advanceTimersByTime(2000))).toBe(0);
  look(false);
  expect(speakers[0]?.state).toBe('running');
  sound.turn(false);
  look(true);
  look(false);
  expect(speakers[0]?.state).toBe('suspended');
});

test('plays on by itself, as long as it is on', () => {
  click();
  sound.turn(true);
  expect(played(() => vi.advanceTimersByTime(400))).toBeGreaterThan(0);
  sound.turn(false);
  vi.advanceTimersByTime(2000);
  expect(speakers[0]?.state).toBe('suspended');
  sound.turn(true);
  expect(speakers[0]?.state).toBe('running');
});

test('lets no deep bass through to the speakers', () => {
  click();
  sound.turn(true);
  expect(speakers[0]?.destination.inputs).toEqual([
    expect.objectContaining({
      type: 'highpass',
      frequency: expect.objectContaining({ value: 90 }) as unknown,
    }),
  ]);
});

test('is gone with the room', () => {
  click();
  sound.turn(true);
  sound.dispose();
  expect(speakers[0]?.state).toBe('closed');
  click();
  expect(speakers).toHaveLength(1);
});
