import Background from './background/background';
import Kit, { type Burst } from './background/kit';

interface Synth {
  context: AudioContext;
  out: GainNode;
  kit: Kit;
  background: Background;
}

const VOLUME = 0.7;
const GESTURES = ['pointerdown', 'pointerup', 'keydown'] as const;
/** Hz. Deep bass is cut because on headphones it presses on the ears. */
const LOWEST = 90;

function createSynth(): Synth {
  const context = new AudioContext();
  const kit = new Kit(context);
  const out = kit.gain(0);
  kit.chain(out, kit.filter('highpass', LOWEST), context.destination);
  return { context, out, kit, background: new Background(kit, out) };
}

/** Browsers block audio until the first click or key. */
const mayStart = () =>
  'AudioContext' in window && (navigator.userActivation?.hasBeenActive ?? true);

/** Synthesized sounds, no downloads. They start with the first gesture and pause in hidden tabs. */
export default class Sound {
  #on = false;
  #synth: Synth | null = null;
  #volume = 0;
  #filling = setInterval(() => this.#fill(), 300);
  #resting: ReturnType<typeof setTimeout> | undefined;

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
    clearTimeout(this.#resting);
    if (document.hidden) void context.suspend();
    else if (!this.#on) this.#resting = setTimeout(() => void context.suspend(), 1000);
    else if (context.state !== 'running') void context.resume();
  };

  /** Called every frame. `power` is the brightness of the screen, `dread` goes from 0 to 1. */
  follow(power: number, dread: number) {
    if (this.#on) this.#synth?.background.follow(power, dread);
  }

  #fill = () => {
    if (this.#on && this.#synth?.context.state === 'running') this.#synth.background.fill();
  };

  #burst(burst: Burst) {
    if (!this.#on || this.#synth?.context.state !== 'running') return;
    this.#synth.kit.burst(this.#synth.out, burst);
  }

  step() {
    this.#burst({ duration: 0.11, from: 300 + Math.random() * 90, to: 130, gain: 0.24 });
    this.#burst({ duration: 0.05, type: 'bandpass', from: 1100, q: 1.4, gain: 0.035 });
  }

  door() {
    this.#burst({ duration: 0.32, from: 420, to: 130, gain: 0.4 });
    this.#burst({ duration: 0.06, type: 'bandpass', from: 1300, to: 800, q: 1.2, gain: 0.12 });
  }

  switchOn() {
    this.#burst({ duration: 0.03, type: 'highpass', from: 2400, gain: 0.16 });
    this.#burst({ duration: 0.35, from: 300, to: 120, gain: 0.35 });
  }

  key() {
    this.#burst({
      duration: 0.022,
      type: 'bandpass',
      from: 1700 + Math.random() * 900,
      q: 1.1,
      gain: 0.16,
    });
  }

  knock() {
    this.#burst({ duration: 0.05, type: 'bandpass', from: 900, to: 500, q: 3, gain: 0.7 });
  }

  click() {
    this.#burst({ duration: 0.025, type: 'highpass', from: 1800, gain: 0.3 });
  }

  cardboard() {
    this.#burst({ duration: 0.35, type: 'bandpass', from: 500, to: 1400, q: 0.8, gain: 0.25 });
  }

  heartbeat() {
    this.#burst({ duration: 0.13, from: 260, to: 110, gain: 0.5 });
    setTimeout(() => this.#burst({ duration: 0.16, from: 220, to: 100, gain: 0.36 }), 220);
  }

  tap() {
    const from = 2100 + Math.random() * 1400;
    this.#burst({ duration: 0.018, type: 'bandpass', from, q: 1.6, gain: 0.16 });
  }

  chalk() {
    this.#burst({ duration: 0.3, type: 'highpass', from: 2500, gain: 0.12 });
  }

  drive() {
    for (let i = 0; i < 6; i++)
      setTimeout(
        () =>
          this.#burst({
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
    clearInterval(this.#filling);
    clearTimeout(this.#resting);
    for (const gesture of GESTURES) window.removeEventListener(gesture, this.#settle);
    document.removeEventListener('visibilitychange', this.#settle);
    void this.#synth?.context.close();
    this.#synth = null;
  }
}
