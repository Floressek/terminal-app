import { between, mix, pick, scattered, white, type Layer } from './kit';
import createWhisper from './whisper';

const BEAT = 0.52;
const CHORDS = [
  [220, 261.6, 329.6],
  [220, 293.7, 349.2],
  [207.7, 246.9, 329.6],
  [220, 261.6, 329.6],
];
const SCALE = [440, 493.9, 523.3, 587.3, 659.3, 698.5, 830.6, 880];

/** A waltz next to a station. In horror mode it goes out of tune, and somebody whispers. */
const radio: Layer = {
  loudness: [0.051, 0.049],
  create(kit, out) {
    const set = kit.filter('highpass', 700, 0.6);
    const reception = kit.gain(1);
    kit.chain(set, kit.filter('lowpass', 3000, 0.8), reception, out);
    kit.drift(reception.gain, 0.07, 0.21, 0.53, 1.3);
    kit.chain(kit.loop(white), kit.gain(0.087), set);
    const whistle = kit.tone('sine', 1450);
    const whistling = kit.gain(0.003);
    kit.chain(whistle, whistling, set);
    kit.drift(whistle.frequency, 520, 0.067, 0.143);
    kit.drift(whistling.gain, 0.003, 0.09, 0.23);
    const crackle = kit.series(
      () => scattered(13),
      (at) =>
        kit.burst(set, {
          at,
          duration: between(0.003, 0.012),
          gain: 0.052 * Math.exp(between(-1.5, 0.8)),
          type: 'bandpass',
          from: between(1300, 4500),
          q: 0.8,
        }),
    );

    const band = kit.gain(0.6);
    const near = kit.gain(0.55);
    kit.chain(band, kit.filter('lowpass', 2000), near, set);
    kit.drift(near.gain, 0.45, 0.047, 0.11);
    const tape = kit.tone('sine', 0.7);
    const pull = kit.gain(4);
    tape.connect(pull);
    /** Two reeds next to each other, as in an accordion. */
    const play = (at: number, frequency: number, length: number, level: number) => {
      for (const beating of [-4, 4]) {
        const reed = kit.context.createOscillator();
        const bellows = kit.gain(0);
        reed.type = 'sawtooth';
        reed.frequency.value = frequency;
        reed.detune.value = beating;
        pull.connect(reed.detune);
        bellows.gain.setTargetAtTime(level, at, 0.018);
        bellows.gain.setTargetAtTime(0, at + length, 0.05);
        kit.chain(reed, bellows, band);
        reed.start(at);
        reed.stop(at + length + 0.4);
      }
    };
    let bar = 0;
    let step = 4;
    const waltz = kit.series(
      () => 3 * BEAT,
      (at) => {
        const chord = CHORDS[bar++ % CHORDS.length] ?? [];
        chord.forEach((note, i) => {
          if (i === 0) play(at, note / 2, 0.42, 0.028);
          play(at + BEAT, note, 0.18, 0.02);
          play(at + 2 * BEAT, note, 0.18, 0.02);
        });
        const end = at + 3 * BEAT;
        for (let when = at; when < end - 0.1 * BEAT;) {
          const length = BEAT * pick([1, 1, 2, 0.5]);
          step = Math.min(SCALE.length - 1, Math.max(0, step + pick([-2, -1, -1, 1, 1, 2])));
          if (Math.random() < 0.88)
            play(when, SCALE[step] ?? 440, Math.min(length, end - when) * 0.85, 0.05);
          when += length;
        }
      },
    );

    const whisper = createWhisper(kit, set);
    let dread = 0;
    return {
      follow(to) {
        dread = to;
        kit.glide(tape.frequency, mix(0.7, 0.23, dread));
        kit.glide(pull.gain, mix(4, 110, dread));
        kit.glide(band.gain, mix(0.6, 0.35, dread));
      },
      fill(until) {
        crackle(until);
        waltz(until);
        whisper(until, 1.4 * dread);
      },
    };
  },
};
export default radio;
