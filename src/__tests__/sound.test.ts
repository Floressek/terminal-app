import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import Sound from '../components/Room/sound';

const param = () => ({
  value: 0,
  setTargetAtTime: vi.fn<(value: number, at: number, within: number) => void>(),
  setValueAtTime() {},
  exponentialRampToValueAtTime() {},
});
const node = () => ({
  gain: param(),
  frequency: param(),
  detune: param(),
  Q: param(),
  connect: <Node>(next: Node) => next,
  start() {},
});

const speakers: Speaker[] = [];
class Speaker {
  state = 'running';
  currentTime = 0;
  sampleRate = 8000;
  destination = node();
  played = 0;
  notes: ReturnType<typeof node>[] = [];
  createGain = node;
  createBiquadFilter = node;
  createBuffer = () => ({ getChannelData: () => new Float32Array(1) });
  constructor() {
    speakers.push(this);
  }
  createOscillator() {
    const note = node();
    this.notes.push(note);
    return note;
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
  vi.stubGlobal('AudioContext', Speaker);
  Object.defineProperty(navigator, 'userActivation', { value: visitor, configurable: true });
  visitor.hasBeenActive = false;
  speakers.length = 0;
  sound = new Sound();
});
afterEach(() => {
  sound.dispose();
  vi.restoreAllMocks();
});

test('waits for a sign of the visitor, as browsers want it', () => {
  sound.turn(true);
  sound.step();
  expect(speakers).toHaveLength(0);
  click();
  click();
  expect(speakers).toHaveLength(1);
  sound.step();
  expect(speakers[0]?.played).toBeGreaterThan(0);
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
  sound.door();
  expect(speakers[0]?.played).toBe(0);
  look(false);
  expect(speakers[0]?.state).toBe('running');
  sound.turn(false);
  look(true);
  look(false);
  expect(speakers[0]?.state).toBe('suspended');
});

test('hums without deep bass, also when horror mode puts it out of tune', () => {
  click();
  sound.turn(true);
  sound.hum(1, 1);
  const pitches = speakers[0]?.notes.map(({ frequency, detune }) => {
    const [cents = 0] = detune.setTargetAtTime.mock.lastCall ?? [];
    return frequency.value * 2 ** (cents / 1200);
  });
  expect(pitches).not.toHaveLength(0);
  expect(Math.min(...(pitches ?? []))).toBeGreaterThan(120);
});

test('is gone with the room', () => {
  click();
  sound.turn(true);
  sound.dispose();
  expect(speakers[0]?.state).toBe('closed');
  click();
  expect(speakers).toHaveLength(1);
});
