export const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Share of the way to a target to cover in this frame, the same at any frame rate. */
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
