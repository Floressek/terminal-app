const TOO_SLOW = 36;
const PATIENCE = 50;

/** Lowers the resolution, then drops bloom, on machines that cannot keep up. */
export default class Quality {
  density: number;
  bloom = true;
  #average = 16;
  #frames = 0;

  constructor(density: number) {
    this.density = density;
  }

  /** Takes the length of the last frame. True when the quality has changed. */
  measure(ms: number) {
    if (ms > 400) return false;
    this.#average = this.#average * 0.94 + ms * 0.06;
    this.#frames += 1;
    if (this.#frames < PATIENCE || this.#average < TOO_SLOW) return false;
    this.#frames = 0;
    if (this.density > 0.9) this.density = Math.max(0.85, this.density * 0.75);
    else if (this.bloom) this.bloom = false;
    else return false;
    return true;
  }
}
