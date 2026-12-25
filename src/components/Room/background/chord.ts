import { mix, type Layer } from './kit';
import pink from './pink';

const NOTES = [
  { calm: 146.8, uneasy: 146.8, level: 0.012, rate: 0.031, side: -0.7 },
  { calm: 220, uneasy: 207.7, level: 0.018, rate: 0.043, side: 0.7 },
  { calm: 293.7, uneasy: 293.7, level: 0.016, rate: 0.037, side: -0.7 },
  { calm: 329.6, uneasy: 311.1, level: 0.012, rate: 0.053, side: 0.7 },
  { calm: 440, uneasy: 415.3, level: 0.008, rate: 0.061, side: -0.7 },
];

/** A soft chord that never stops changing. In horror mode half of it goes flat. */
const chord: Layer = {
  loudness: [0.312, 0.299],
  create(kit, out) {
    const lid = kit.filter('lowpass', 900);
    lid.connect(out);
    kit.chain(kit.loop(pink), kit.filter('bandpass', 700, 0.6), kit.gain(0.007), out);
    const notes = NOTES.map(({ calm, uneasy, level, rate, side }) => {
      const swell = kit.gain(level);
      kit.drift(swell.gain, level * 0.7, rate, rate * 1.7);
      swell.connect(lid);
      const pair = [-1, 1].map((half) => {
        const note = kit.tone('triangle', calm, half * 1.7);
        kit.chain(note, kit.pan(half * side), swell);
        return note.frequency;
      });
      return { calm, uneasy, pair };
    });
    return {
      follow(dread) {
        for (const { calm, uneasy, pair } of notes)
          for (const frequency of pair) kit.glide(frequency, mix(calm, uneasy, dread), 2.2);
        kit.glide(lid.frequency, mix(900, 1500, dread), 2.2);
      },
    };
  },
};
export default chord;
