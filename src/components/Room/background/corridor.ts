import { between, mix, white, type Layer } from './kit';

/** The fluorescent lamp behind the door. In horror mode it keeps going out. */
const corridor: Layer = {
  loudness: [0.0384, 0.0451],
  create(kit, out) {
    const lamp = kit.gain(1);
    lamp.connect(out);
    const buzz = kit.tone('sawtooth', 100);
    const glass = kit.filter('peaking', 1450, 1.2);
    glass.gain.value = 9;
    kit.chain(
      buzz,
      kit.filter('highpass', 420, 0.6),
      glass,
      kit.filter('lowpass', 4200),
      kit.gain(0.12),
      lamp,
    );
    const pulse = kit.gain(0.5);
    const mains = kit.gain(0.5);
    kit.tone('sine', 100).connect(mains);
    mains.connect(pulse.gain);
    kit.chain(kit.loop(white), kit.filter('bandpass', 3000, 0.8), pulse, kit.gain(0.021), lamp);
    kit.drift(lamp.gain, 0.12, 0.19, 0.47, 2.3);
    let dread = 0;
    const flicker = kit.series(
      () => mix(between(7, 15), between(0.7, 3.8), dread),
      (start) => {
        let at = start;
        for (let left = between(0, mix(2, 5, dread)); left > 0; left--) {
          const back = at + between(0.03, mix(0.07, 0.3, dread));
          lamp.gain.setTargetAtTime(0.05, at, 0.004);
          lamp.gain.setTargetAtTime(1, back, 0.006);
          kit.burst(out, {
            at: back,
            duration: 0.012,
            gain: between(0.009, 0.021),
            type: 'bandpass',
            from: between(2700, 3900),
            q: 2,
            side: 0.3,
          });
          at = back + between(0.04, 0.16);
        }
      },
    );
    return {
      follow(to) {
        dread = to;
        kit.glide(buzz.detune, -90 * dread);
      },
      fill: flicker,
    };
  },
};
export default corridor;
