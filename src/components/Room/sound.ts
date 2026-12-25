interface Synth {
  context: AudioContext;
  out: GainNode;
  hum: GainNode;
  notes: OscillatorNode[];
}

interface Noise {
  duration: number;
  type?: BiquadFilterType;
  from: number;
  to?: number;
  q?: number;
  gain: number;
}

const VOLUME = 0.7;
const GESTURES = ['pointerdown', 'pointerup', 'keydown'] as const;
/** Hz. Deep bass is cut because on headphones it presses on the ears. */
const LOWEST = 90;
const HUM = [
  { frequency: 160, level: 0.011, flat: 120 },
  { frequency: 160, level: 0.005, flat: 125 },
  { frequency: 320, level: 0.005, flat: 165 },
  { frequency: 480, level: 0.0016, flat: 210 },
];

function createSynth(): Synth {
  const context = new AudioContext();
  const out = context.createGain();
  out.gain.value = 0;
  const floor = context.createBiquadFilter();
  floor.type = 'highpass';
  floor.frequency.value = LOWEST;
  out.connect(floor).connect(context.destination);

  const hum = context.createGain();
  hum.gain.value = 0;
  hum.connect(out);
  const notes = HUM.map(({ frequency, level }) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.value = level;
    oscillator.connect(gain).connect(hum);
    oscillator.start();
    return oscillator;
  });
  return { context, out, hum, notes };
}

/** Browsers block audio until the first click or key. */
const mayStart = () =>
  'AudioContext' in window && (navigator.userActivation?.hasBeenActive ?? true);

/** Synthesized sounds, no downloads. They start with the first gesture and pause in hidden tabs. */
export default class Sound {
  #on = false;
  #synth: Synth | null = null;
  #volume = 0;
  #level = 0;
  #dread = 0;

  constructor() {
    for (const gesture of GESTURES) window.addEventListener(gesture, this.#settle);
    document.addEventListener('visibilitychange', this.#settle);
  }

  turn(on: boolean) {
    this.#on = on;
    this.#settle();
  }

  #settle = () => {
    if (this.#on && mayStart()) this.#synth ??= createSynth();
    if (!this.#synth) return;
    const { context, out } = this.#synth;
    const volume = this.#on ? VOLUME : 0;
    if (volume !== this.#volume) {
      this.#volume = volume;
      out.gain.setTargetAtTime(volume, context.currentTime, 0.15);
    }
    if (document.hidden) void context.suspend();
    else if (this.#on && context.state !== 'running') void context.resume();
  };

  /** Called every frame. Follows the brightness of the screen, `dread` puts it out of tune. */
  hum(level: number, dread: number) {
    if (!this.#on || !this.#synth) return;
    const { context, hum, notes } = this.#synth;
    if (Math.abs(level - this.#level) >= 0.04) {
      this.#level = level;
      hum.gain.setTargetAtTime(level, context.currentTime, 0.05);
    }
    if (Math.abs(dread - this.#dread) < 0.02) return;
    this.#dread = dread;
    notes.forEach(({ detune }, i) =>
      detune.setTargetAtTime(-dread * (HUM[i]?.flat ?? 0), context.currentTime, 0.4),
    );
  }

  #noise({ duration, type = 'lowpass', from, to = from, q = 1, gain }: Noise) {
    if (!this.#on || this.#synth?.context.state !== 'running') return;
    const { context, out } = this.#synth;
    const now = context.currentTime;
    const length = Math.ceil(context.sampleRate * duration);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.exponentialRampToValueAtTime(to, now + duration);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(gain, now);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(envelope).connect(out);
    source.start();
  }

  step() {
    this.#noise({ duration: 0.11, from: 300 + Math.random() * 90, to: 130, gain: 0.24 });
    this.#noise({ duration: 0.05, type: 'bandpass', from: 1100, q: 1.4, gain: 0.035 });
  }

  door() {
    this.#noise({ duration: 0.32, from: 420, to: 130, gain: 0.4 });
    this.#noise({ duration: 0.06, type: 'bandpass', from: 1300, to: 800, q: 1.2, gain: 0.12 });
  }

  switchOn() {
    this.#noise({ duration: 0.03, type: 'highpass', from: 2400, gain: 0.16 });
    this.#noise({ duration: 0.35, from: 300, to: 120, gain: 0.35 });
  }

  key() {
    this.#noise({
      duration: 0.022,
      type: 'bandpass',
      from: 1700 + Math.random() * 900,
      q: 1.1,
      gain: 0.16,
    });
  }

  knock() {
    this.#noise({ duration: 0.05, type: 'bandpass', from: 900, to: 500, q: 3, gain: 0.7 });
  }

  click() {
    this.#noise({ duration: 0.025, type: 'highpass', from: 1800, gain: 0.3 });
  }

  cardboard() {
    this.#noise({ duration: 0.35, type: 'bandpass', from: 500, to: 1400, q: 0.8, gain: 0.25 });
  }

  heartbeat() {
    this.#noise({ duration: 0.13, from: 260, to: 110, gain: 0.5 });
    setTimeout(() => this.#noise({ duration: 0.16, from: 220, to: 100, gain: 0.36 }), 220);
  }

  tap() {
    const from = 2100 + Math.random() * 1400;
    this.#noise({ duration: 0.018, type: 'bandpass', from, q: 1.6, gain: 0.16 });
  }

  chalk() {
    this.#noise({ duration: 0.3, type: 'highpass', from: 2500, gain: 0.12 });
  }

  drive() {
    for (let i = 0; i < 6; i++)
      setTimeout(
        () =>
          this.#noise({
            duration: 0.09,
            type: 'bandpass',
            from: 240 + (i % 3) * 70,
            q: 5,
            gain: 0.8,
          }),
        i * 130,
      );
  }

  dispose() {
    this.#on = false;
    for (const gesture of GESTURES) window.removeEventListener(gesture, this.#settle);
    document.removeEventListener('visibilitychange', this.#settle);
    void this.#synth?.context.close();
    this.#synth = null;
  }
}
