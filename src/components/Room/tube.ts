import { Color, MathUtils } from 'three';
import { THEMES, type ThemeName } from '../../data/themes';
import { damp, ease } from './motion';

const { clamp } = MathUtils;

interface Outage {
  dark: number;
  flicker: number;
  over: number;
}
const CUT: Outage = { dark: 1.5, flicker: 2.3, over: 2.4 };
export const BLINK: Outage = { dark: 0.75, flicker: 0.75, over: 0.8 };

function asleep(t: number, calm: boolean) {
  if (calm) return 0.62 * 0.62;
  const wave =
    Math.sin(t * 1.3) * 0.5 + Math.sin(t * 2.9 + 1.7) * 0.3 + Math.sin(t * 0.47 + 4) * 0.2;
  const nervous = Math.sin(t * 23) * Math.sin(t * 7.1) * Math.sin(t * 1.9);
  const flicker =
    (0.62 + wave * 0.16) * (nervous > 0.52 ? 0.35 : 1) * (0.97 + 0.03 * Math.sin(t * 190));
  return flicker * 0.62;
}

const awake = (t: number, calm: boolean) =>
  1 + (calm ? 0 : 0.012 * Math.sin(t * 47) + 0.02 * Math.sin(t * 2.3));

const distance = (a: Color, b: Color) =>
  Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);

const colorsOf = (name: ThemeName) => ({
  color: new Color(THEMES[name].light),
  back: new Color(THEMES[name].back),
});

interface Now {
  time: number;
  boot?: number | null;
  party?: boolean;
}

/**
 * The screen as the main light of the room. `level` is its brightness (0.4 asleep, 1 awake), `open`
 * the height of the picture, `power` is 0 during an outage.
 */
export default class Tube {
  on = false;
  level = 0;
  open = 1;
  power = 1;
  settled = false;
  readonly color: Color;
  readonly back: Color;
  #aim: { color: Color; back: Color };
  #calm: boolean;
  #time = 0;
  #pulse = 0;
  #outage: (Outage & { since: number }) | null = null;
  #waiting: (() => void)[] = [];

  constructor(theme: ThemeName, { calm }: { calm: boolean }) {
    this.#calm = calm;
    this.#aim = colorsOf(theme);
    this.color = this.#aim.color.clone();
    this.back = this.#aim.back.clone();
  }

  setTheme(name: ThemeName) {
    this.#aim = colorsOf(name);
    this.settled = false;
  }

  print() {
    this.#pulse = 1;
  }

  cutPower(outage = CUT) {
    this.power = 0;
    this.settled = false;
    this.#outage = { ...outage, since: this.#time };
    return new Promise<void>((resolve) => {
      this.#waiting.push(resolve);
    });
  }

  update(dt: number, { time, boot = null, party = false }: Now) {
    this.#time = time;
    this.#updatePower();

    if (party) this.color.setHSL((time * 0.55) % 1, 1, 0.55);
    this.color.lerp(this.#aim.color, damp(4, dt));
    this.back.lerp(this.#aim.back, damp(4, dt));
    this.#pulse *= 1 - damp(9, dt);

    this.open = 1;
    let level = this.on ? awake(time, this.#calm) + this.#pulse * 0.12 : asleep(time, this.#calm);
    if (boot !== null) {
      const opening = boot - 0.16;
      this.open = opening < 0 ? 0 : ease(clamp(opening / 0.3, 0, 1));
      level = opening < 0 ? 1.1 : 1 + 1.1 * Math.exp(-opening * 4.5);
    }
    this.level = level * this.power;
    this.settled = !this.#outage && distance(this.color, this.#aim.color) < 0.01;
  }

  #updatePower() {
    if (!this.#outage) return;
    const { since, dark, flicker, over } = this.#outage;
    const t = this.#time - since;
    if (t < dark) this.power = 0;
    else if (t < flicker) this.power = Math.sin(t * 41) > 0.1 ? 0.55 : 0.05;
    else this.power = 1;
    if (t < over) return;
    this.#outage = null;
    for (const resolve of this.#waiting.splice(0)) resolve();
  }
}
