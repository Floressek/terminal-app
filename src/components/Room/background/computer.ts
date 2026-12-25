import { between, mix, pick, type Layer } from './kit';
import pink from './pink';

const HUM = 231;
const TURN = { ordinary: 24, horror: 3.45 };

/** A fan and a hard disk. In horror mode the fan slows down and one blade scrapes. */
const computer: Layer = {
  loudness: [0.101, 0.15],
  create(kit, out) {
    const fan = kit.gain(1);
    fan.connect(out);
    const air = kit.filter('lowpass', 2300, 0.5);
    kit.chain(kit.loop(pink), kit.filter('highpass', 340, 0.5), air, kit.gain(0.042), fan);
    const motor = [1, 2, 3, 4, 5, 7].map((times) => {
      const note = kit.tone('sine', HUM * times);
      kit.chain(note, kit.gain(0.0128 / times ** 1.09), fan);
      return { times, note };
    });
    const turn = kit.tone('sine', TURN.ordinary);
    const wobble = kit.gain(0);
    turn.connect(wobble);
    wobble.connect(fan.gain);

    let dread = 0;
    const scrape = kit.series(
      () => mix(0.23, 0.58, dread),
      (at) => {
        if (Math.random() > dread * 0.85) return;
        const gain = between(0.009, 0.028) * dread;
        const from = between(1500, 1900);
        kit.burst(out, {
          at,
          duration: 0.07,
          gain,
          type: 'bandpass',
          from,
          to: 1300,
          q: 5,
          side: 0.2,
        });
      },
    );
    const disk = kit.series(
      () => between(2.5, 9),
      (start) => {
        let at = start;
        for (let left = between(3, 14); left > 0; left--) {
          const click = { at, side: -0.15 };
          kit.burst(out, {
            ...click,
            duration: 0.012,
            gain: between(0.009, 0.028),
            type: 'bandpass',
            from: between(900, 2100),
            q: 2.5,
          });
          kit.burst(out, {
            ...click,
            tone: true,
            duration: 0.03,
            gain: between(0.008, 0.02),
            from: between(290, 360),
          });
          at += pick([0.021, 0.034, 0.055, 0.12]);
        }
      },
    );
    return {
      follow(to) {
        dread = to;
        for (const { times, note } of motor)
          kit.glide(note.frequency, HUM * times * mix(1, 0.62, dread), 1.6);
        kit.glide(turn.frequency, mix(TURN.ordinary, TURN.horror, dread), 1.6);
        kit.glide(wobble.gain, mix(0.018, 0.42, dread), 1.6);
        kit.glide(air.frequency, mix(2300, 1100, dread), 1.6);
      },
      fill(until) {
        scrape(until);
        disk(until);
      },
    };
  },
};
export default computer;
