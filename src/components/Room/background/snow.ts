import { between, mix, pick, scattered, white, type Layer } from './kit';

/** A screen without a signal. In horror mode it tears, and leaves holes of silence. */
const snow: Layer = {
  loudness: [0.051, 0.0844],
  create(kit, out) {
    const picture = kit.gain(1);
    const top = kit.filter('lowpass', 4300, 0.5);
    kit.chain(
      kit.loop(white),
      kit.filter('highpass', 1160, 0.5),
      top,
      kit.gain(0.087),
      picture,
      out,
    );
    kit.chain(
      kit.tone('sawtooth', 100),
      kit.filter('highpass', 300, 0.5),
      kit.filter('lowpass', 3500),
      kit.gain(0.006),
      out,
    );
    let dread = 0;
    const crackle = kit.series(
      () => scattered(14),
      (at) =>
        kit.burst(picture, {
          at,
          duration: between(0.002, 0.012),
          gain: 0.029 * Math.exp(between(-1.5, 0.8)),
          type: 'bandpass',
          from: between(1500, 6000),
          q: 0.8,
          side: between(-0.6, 0.6),
        }),
    );
    const tear = kit.series(
      () => mix(4, between(1.2, 5.5), dread),
      (start) => {
        if (Math.random() > dread) return;
        let at = start;
        for (let left = between(0, 4); left > 0; left--) {
          const back = at + pick([0.05, 0.09, 0.4, 1.1]);
          picture.gain.setTargetAtTime(0.02, at, 0.003);
          picture.gain.setTargetAtTime(1, back, 0.003);
          const gain = between(0.05, 0.14);
          kit.burst(out, {
            at: back,
            duration: 0.02,
            gain,
            type: 'bandpass',
            from: 1900,
            q: 0.8,
          });
          at = back + between(0.05, 0.25);
        }
      },
    );
    return {
      follow(to) {
        dread = to;
        kit.glide(top.frequency, mix(4300, 2900, dread));
      },
      fill(until) {
        crackle(until);
        tear(until);
      },
    };
  },
};
export default snow;
