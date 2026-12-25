import type { Box3, Color, Object3D, PerspectiveCamera } from 'three';
import type { EggId } from '../../../data/eggs';
import type { Vec3 } from '../scene/shapes';
import type Sound from '../sound';

export interface View {
  from: Vec3;
  at: Vec3;
}

export type Report = [name: string, state: string];

export type Say = (text: string) => void;

/** The room in this frame. `pixels` is the size of a metre, one metre away. */
export interface Surroundings {
  time: number;
  camera: PerspectiveCamera;
  color: Color;
  level: number;
  outside: number;
  party: boolean;
  haunted: boolean;
  pixels: number;
}

/** What an egg may use. `run` sits the visitor down and runs a command in the terminal. */
export interface Tools {
  sound: Sound;
  driveLight: (on: boolean) => void;
  run: (command: string) => void;
}

/**
 * Something in the room that reacts to a click. It can add light to the room (`glow`, 0 to 1), a
 * line to the boot log (`report`) and a message on the screen (`status`).
 */
export interface Egg {
  readonly id: EggId;
  readonly label: string;
  readonly object: Object3D;
  readonly box: Box3;
  readonly view: View;
  use(say: Say): void;
  update(dt: number, room: Surroundings): void;

  leave?(): void;
  readonly glow?: number;
  readonly report?: Report;
  readonly status?: string | null;
}
