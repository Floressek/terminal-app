import { between, mix, scattered, type Layer } from './kit';
import pink, { level } from './pink';

/** Hundreds of small drops a second: most of them quiet, a few loud. */
function drizzle(data: Float32Array, rate: number) {
  for (let left = (data.length / rate) * 580; left > 0; left--) {
    const start = Math.floor(between(0, data.length));
    const fall = rate * between(0.0008, 0.0017);
    let loud = Math.exp(0.85 * (between(-1, 1) + between(-1, 1) + between(-1, 1)));
    for (let i = start; i < start + fall * 6; i++) {
      const at = i % data.length;
      data[at] = (data[at] ?? 0) + loud * between(-1, 1);
      loud *= 1 - 1 / fall;
    }
  }
  level(data);
}

/** A downpour behind the blinds. In horror mode it goes away, and something drips in the room. */
const rain: Layer = {
  loudness: [0.0261, 0.103],
  create(kit, out) {
    const outside = kit.filter('lowpass', 4300, 0.5);
    const shower = kit.gain(1);
    kit.chain(shower, outside, out);
    kit.chain(kit.loop(drizzle), kit.gain(0.17), shower);
    kit.chain(kit.loop(pink), kit.filter('highpass', 990, 0.5), kit.gain(0.076), shower);
    kit.drift(shower.gain, 0.16, 0.05, 0.083, 0.31);
    const echo = kit.echo(out, 0.9);
    let dread = 0;
    const drops = kit.series(
      () => (dread > 0.5 ? between(1.05, 1.9) : scattered(4.75)),
      (at) => {
        const from = between(500, mix(1400, 980, dread));
        const drop = {
          at,
          tone: true,
          duration: between(0.03, 0.09),
          gain: mix(0.25 * Math.exp(between(-1, 0.6)), between(0.15, 0.3), dread),
          from,
          to: from * mix(0.85, 1.5, dread),
        };
        kit.burst(out, { ...drop, side: between(-0.7, 0.7) });
        if (dread > 0.05) kit.burst(echo, { ...drop, gain: drop.gain * dread });
      },
    );
    return {
      follow(to) {
        dread = to;
        kit.glide(outside.frequency, mix(4300, 850, dread), 1.2);
      },
      fill: drops,
    };
  },
};
export default rain;
