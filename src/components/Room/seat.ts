import { MathUtils, Quaternion, Vector3, type Object3D, type PerspectiveCamera } from 'three';
import { SCREEN } from './scene/layout';

const RATIO = SCREEN.width / SCREEN.height;

export interface Size {
  width: number;
  height: number;
}

/** Where the picture of the monitor lands on the page, in CSS pixels. */
export interface Glass extends Size {
  left: number;
  top: number;
}

export interface Seat {
  position: Vector3;
  quaternion: Quaternion;
  glass: Glass | null;
}

/** Where to sit: far enough to see the monitor around the glass, or right at it on a phone. */
export default function chooseSeat(
  monitor: Object3D,
  camera: PerspectiveCamera,
  { width, height }: Size,
): Seat {
  const { aspect } = camera;
  const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
  const close = aspect < 0.95 || width < 620;
  const tall = Math.min(height * 0.73, (width * 0.86) / RATIO);
  const lift = close ? 0 : 0.045;
  const distance = close
    ? Math.min(SCREEN.height / 2 / (half * 1.12), SCREEN.width / 2 / (half * aspect * 1.12))
    : SCREEN.height / 2 / (half * (tall / height));
  const glass = {
    left: (width - tall * RATIO) / 2,
    top: height / 2 - tall / 2 - lift * height,
    width: tall * RATIO,
    height: tall,
  };
  return {
    position: monitor.localToWorld(new Vector3(0, -lift * 2 * distance * half, distance - 0.02)),
    quaternion: monitor.getWorldQuaternion(new Quaternion()),
    glass: close ? null : glass,
  };
}
