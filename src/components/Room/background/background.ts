import chord from './chord';
import computer from './computer';
import corridor from './corridor';
import { mix, type Layer, type default as Kit } from './kit';
import radio from './radio';
import rain from './rain';
import snow from './snow';

interface Share {
  layer: Layer;
  share: number;
}

/** Heard only as much as the computer is awake. */
const MACHINE: Share[] = [
  { layer: computer, share: 0.24 },
  { layer: snow, share: 0.46 },
];
const PLACE: Share[] = [
  { layer: rain, share: 0.13 },
  { layer: radio, share: 0.4 },
  { layer: corridor, share: 0.24 },
  { layer: chord, share: 0.12 },
];
const VOLUME = 2;
/** How far the layers go to their horror side. */
const HORROR = 0.84;
/** Seconds that are planned ahead. `fill` has to be called more often than that. */
const AHEAD = 1.2;

/** The sound that is always there, mixed by ear. */
export default class Background {
  #kit: Kit;
  #machine: GainNode;
  #layers;
  #power = 0;
  #dread = 0;

  constructor(kit: Kit, out: AudioNode) {
    this.#kit = kit;
    this.#machine = kit.gain(0);
    this.#machine.connect(out);
    const start = (target: AudioNode) => {
      return ({ layer, share }: Share) => {
        const { gain, loud } = this.#fader(layer, share);
        gain.connect(target);
        return { gain: gain.gain, loud, ...layer.create(kit, gain) };
      };
    };
    this.#layers = [...MACHINE.map(start(this.#machine)), ...PLACE.map(start(out))];
    this.#mood(0);
  }

  #fader({ loudness: [ordinary, horror] }: Layer, share: number) {
    const loud = (dread: number) => VOLUME * share * mix(ordinary, horror, dread);
    return { gain: this.#kit.gain(loud(0)), loud };
  }

  /** Called every frame, so it leaves out what nobody would hear. */
  follow(power: number, dread: number) {
    if (Math.abs(power - this.#power) >= 0.04) {
      this.#power = power;
      this.#kit.glide(this.#machine.gain, power, 0.05);
    }
    if (Math.abs(dread - this.#dread) >= 0.02) {
      this.#dread = dread;
      this.#mood(dread * HORROR);
    }
  }

  #mood(dread: number) {
    for (const { gain, loud, follow } of this.#layers) {
      this.#kit.glide(gain, loud(dread), 1.2);
      follow(dread);
    }
  }

  fill() {
    for (const { fill } of this.#layers) fill?.(this.#kit.context.currentTime + AHEAD);
  }
}
