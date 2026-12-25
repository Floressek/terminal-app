import { between, mix, pick, white, type default as Kit } from './kit';

const VOWELS: [number[], ...number[][]] = [
  [850, 1500, 2700, 3900],
  [650, 2100, 2800, 3800],
  [520, 2500, 3200, 4000],
  [720, 1150, 2650, 3700],
  [560, 1000, 2500, 3700],
];
const THROAT = [
  { q: 5.2, gain: 1.2 },
  { q: 8.4, gain: 1 },
  { q: 10.4, gain: 1 },
  { q: 11.5, gain: 0.45 },
];

/** Somebody whispers. The syllables are real, the words are not. */
export default function createWhisper(kit: Kit, out: AudioNode) {
  const place = kit.pan();
  const voice = kit.gain(1);
  kit.chain(voice, place, out);
  voice.connect(kit.echo(out, 0.12));
  const mouth = kit.gain(0);
  kit.chain(mouth, kit.filter('highpass', 300), voice);
  const breath = kit.loop(white);
  kit.chain(breath, kit.filter('highpass', 2500, 0.5), kit.gain(0.034), mouth);
  const throat = THROAT.map(({ q, gain }) => {
    const node = kit.filter('bandpass', 1000, q);
    kit.chain(breath, node, kit.gain(gain), mouth);
    return node;
  });
  const teeth = kit.filter('bandpass', 5600, 1.1);
  const hiss = kit.gain(0);
  kit.chain(kit.loop(white, 0.97), teeth, hiss, voice);

  let next = kit.context.currentTime + 0.4;

  function consonant(loud: number) {
    const kind = Math.random();
    if (kind < 0.27) {
      const length = between(0.07, 0.14);
      teeth.frequency.setTargetAtTime(pick([3100, 5600, 6400]), next, 0.005);
      hiss.gain.setTargetAtTime(0.033 * loud * between(0.6, 1), next, 0.018);
      hiss.gain.setTargetAtTime(0, next + length * 0.75, 0.018);
      mouth.gain.setTargetAtTime(0.026 * loud, next, 0.015);
      next += length;
    } else if (kind < 0.58) {
      mouth.gain.setTargetAtTime(0, next, 0.008);
      next += 0.045;
      hiss.gain.setTargetAtTime(0.017 * loud, next, 0.003);
      hiss.gain.setTargetAtTime(0, next + 0.012, 0.01);
    }
  }

  function vowel(loud: number) {
    const length = between(0.12, 0.27);
    const level = 0.26 * loud * between(0.6, 1);
    const shape = pick(VOWELS);
    throat.forEach(({ frequency }, i) =>
      frequency.setTargetAtTime((shape[i] ?? 1000) * between(0.95, 1.05), next, 0.025),
    );
    mouth.gain.setTargetAtTime(level, next, 0.025);
    mouth.gain.setTargetAtTime(level / 2, next + length * 0.7, 0.04);
    next += length;
  }

  return (until: number, level: number) => {
    next = level < 0.03 ? until : Math.max(next, kit.context.currentTime);
    while (next < until) {
      place.pan.setTargetAtTime(between(-0.95, 0.95), next, 0.02);
      const loud = level * between(0.6, 1);
      for (let left = between(3, 10); left > 0; left--) {
        consonant(loud);
        vowel(loud);
      }
      mouth.gain.setTargetAtTime(0, next, 0.05);
      next += between(0.4, mix(3.6, 1.6, Math.min(1, level)));
    }
  };
}
