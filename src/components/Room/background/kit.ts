export interface Layer {
  /** Makes every layer equally loud: first its ordinary side, then horror. */
  loudness: readonly [ordinary: number, horror: number];
  create: (kit: Kit, out: AudioNode) => Sounding;
}

export interface Sounding {
  /** 0 is the ordinary room, 1 is horror. */
  follow: (dread: number) => void;
  /** Plans the single sounds up to a moment on the clock of the context. */
  fill?: (until: number) => void;
}

/** A short noise, or with `tone` a note, that starts at once and dies away. */
export interface Burst {
  at?: number;
  duration: number;
  gain: number;
  from: number;
  to?: number;
  tone?: boolean;
  type?: BiquadFilterType;
  q?: number;
  side?: number;
}

type Draw = (data: Float32Array, rate: number) => void;

const LOOP = 5;

export const between = (low: number, high: number) => low + Math.random() * (high - low);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const pick = <T>(list: readonly [T, ...T[]]): T =>
  list[Math.floor(Math.random() * list.length)] ?? list[0];
/** The wait for the next of so many per second, as irregular as rain. */
export const scattered = (perSecond: number) => -Math.log(1 - Math.random()) / perSecond;

export function white(data: Float32Array) {
  for (let i = 0; i < data.length; i++) data[i] = between(-1, 1);
}

/** What every sound of the room is made of. */
export default class Kit {
  readonly context: AudioContext;
  #loops = new Map<Draw, AudioBuffer>();

  constructor(context: AudioContext) {
    this.context = context;
  }

  gain(value: number) {
    const node = this.context.createGain();
    node.gain.value = value;
    return node;
  }

  filter(type: BiquadFilterType, frequency: number, q = 0.7) {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  }

  pan(side = 0) {
    const node = this.context.createStereoPanner();
    node.pan.value = side;
    return node;
  }

  chain(first: AudioNode, ...rest: AudioNode[]) {
    rest.reduce((from, to) => from.connect(to), first);
  }

  #recording(draw: Draw) {
    let buffer = this.#loops.get(draw);
    if (!buffer) {
      const { sampleRate } = this.context;
      buffer = this.context.createBuffer(1, sampleRate * LOOP, sampleRate);
      draw(buffer.getChannelData(0), sampleRate);
      this.#loops.set(draw, buffer);
    }
    return buffer;
  }

  /** Noise without an end. It is computed once, however many layers use it. */
  loop(draw: Draw, speed = 1) {
    const source = this.context.createBufferSource();
    source.buffer = this.#recording(draw);
    source.loop = true;
    source.playbackRate.value = speed;
    source.start(0, between(0, LOOP));
    return source;
  }

  tone(type: OscillatorType, frequency: number, detune = 0) {
    const node = this.context.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.detune.value = detune;
    node.start();
    return node;
  }

  /** Lets a value wander slowly around itself. */
  drift(param: AudioParam, depth: number, ...rates: number[]) {
    for (const rate of rates) {
      const amount = this.gain(depth / rates.length);
      this.tone('sine', rate * between(0.9, 1.1)).connect(amount);
      amount.connect(param);
    }
  }

  glide(param: AudioParam, value: number, within = 0.8) {
    param.setTargetAtTime(value, this.context.currentTime, within);
  }

  /** What goes into it comes back from the walls. */
  echo(out: AudioNode, level: number) {
    const { sampleRate } = this.context;
    const walls = this.context.createBuffer(2, sampleRate * 0.9, sampleRate);
    for (const channel of [0, 1]) {
      let soft = 0;
      walls.getChannelData(channel).forEach((_, i, data) => {
        soft += 0.28 * (between(-1, 1) - soft);
        data[i] = soft * Math.exp((-7 * i) / data.length);
      });
    }
    const node = this.context.createConvolver();
    node.buffer = walls;
    this.chain(node, this.gain(level), out);
    return node;
  }

  burst(out: AudioNode, burst: Burst) {
    const { at = this.context.currentTime, duration, gain, from, to = from, side } = burst;
    const { tone = false, type = 'lowpass', q = 1 } = burst;
    const envelope = this.gain(0);
    envelope.gain.setValueAtTime(gain, at);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    const slide = (pitch: AudioParam) => {
      pitch.setValueAtTime(from, at);
      pitch.exponentialRampToValueAtTime(to, at + duration);
    };
    if (tone) {
      const note = this.context.createOscillator();
      slide(note.frequency);
      note.connect(envelope);
      note.start(at);
      note.stop(at + duration);
    } else {
      const noise = this.context.createBufferSource();
      noise.buffer = this.#recording(white);
      const filter = this.filter(type, from, q);
      slide(filter.frequency);
      this.chain(noise, filter, envelope);
      noise.start(at, between(0, LOOP - duration), duration);
    }
    if (side === undefined) envelope.connect(out);
    else this.chain(envelope, this.pan(side), out);
  }

  /** Calls `play` for one moment after another. What it missed, it leaves out. */
  series(gap: () => number, play: (at: number) => void) {
    let next = this.context.currentTime + 0.1;
    return (until: number) => {
      next = Math.max(next, this.context.currentTime);
      while (next < until) {
        play(next);
        next += Math.max(0.01, gap());
      }
    };
  }
}
