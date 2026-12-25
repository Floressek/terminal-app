import type { Vec3 } from './shapes';

/** Where things stand, in metres. The desk is at the far wall, the door behind the visitor. */
export const ROOM = { left: -2.5, right: 2.5, back: -1.42, front: 4.9, height: 2.75 };
export const WINDOW = { z: 0.35, y: 1.55, width: 1.15, height: 1.05 };
export const DESK_TOP = 0.745;
export const CHAIR = { x: -0.98, z: -0.02, turn: 2.35, seat: 0.466 };

export const FRONT = -0.9;
export const SCREEN = { width: 0.335, height: 0.254 };
export const DRIVE: Vec3 = [0.12, DESK_TOP + 0.069, FRONT];
