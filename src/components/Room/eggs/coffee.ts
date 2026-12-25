import { CylinderGeometry, Group, MathUtils, TorusGeometry } from 'three';
import { DESK_TOP } from '../scene/layout';
import { around, lathe, mesh, standard, type Vec2 } from '../scene/shapes';
import type { Egg, Report } from './egg';
import createParticles from './particles';

const STEAM = /* glsl */ `
  float t = fract(uTime * (0.12 + seed.x * 0.06) + seed.y);
  float turn = uTime * 0.7 + seed.z * 6.28 + t * 4.0;
  p = vec3(sin(turn) * (0.008 + 0.026 * t) + 0.012 * sin(uTime * 0.6 + t * 5.0), t * 0.24, cos(turn * 0.8) * (0.008 + 0.02 * t));
  size = 0.016 + 0.05 * t;
  alpha = sin(t * 3.1416) * (0.3 + 0.7 * seed.z);
`;

export default function createCoffee(): Egg {
  const object = new Group();
  object.position.set(-0.4, DESK_TOP, -0.68);
  object.rotation.y = -0.7;
  const enamel = standard({ color: '#c9c3b4', roughness: 0.3 });
  const wall: Vec2[] = [
    [0, 0],
    [0.036, 0],
    [0.039, 0.004],
    [0.039, 0.088],
    [0.0375, 0.09],
    [0.036, 0.088],
    [0.036, 0.012],
    [0, 0.01],
  ];
  object.add(
    mesh(lathe(wall, 36), enamel),
    mesh(new TorusGeometry(0.024, 0.0055, 10, 24, Math.PI), enamel, [0.038, 0.047, 0], {
      rotation: [0, 0, -Math.PI / 2],
    }),
    mesh(
      new CylinderGeometry(0.0355, 0.0355, 0.002, 28),
      standard({ color: '#160b06', roughness: 0.15 }),
      [0, 0.066, 0],
      { cast: false },
    ),
  );
  const steam = createParticles(64, 12, STEAM);
  steam.points.position.y = 0.075;
  object.add(steam.points);

  let hot = false;
  return {
    id: 'coffee',
    label: 'Coffee',
    object,
    box: around([-0.39, 0.8, -0.68], [0.15, 0.14, 0.13]),
    view: { from: [-0.24, 1.08, -0.24], at: [-0.39, 0.82, -0.7] },
    get report(): Report {
      return ['coffee', hot ? 'ok' : 'missing'];
    },
    use(say) {
      say(hot ? 'Still warm.' : 'Still warm. Nobody has been here for years.');
      hot = true;
    },
    update(dt, { time, level, color, pixels }) {
      const { uTime, uLevel, uSize, uColor } = steam.uniforms;
      uTime.value = time;
      uSize.value = pixels;
      uColor.value.copy(color).lerp(uColor.value.clone().set('#cfe0e6'), 0.55);
      uLevel.value = MathUtils.damp(uLevel.value, hot ? 0.012 + 0.026 * level : 0, 1.4, dt);
      steam.points.visible = uLevel.value > 0.002;
    },
  };
}
