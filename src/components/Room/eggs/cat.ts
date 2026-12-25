import {
  CapsuleGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  Group,
  MathUtils,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { cable, mesh, standard } from '../scene/shapes';
import type { Surroundings } from './egg';

const target = new Vector3();

export default function createCat() {
  const fur = standard({ color: '#15130f', roughness: 0.92 });
  const shine = new MeshBasicMaterial({ color: '#000' });
  const slit = new MeshBasicMaterial({ color: '#000' });
  const cat = new Group();

  const head = new Group();
  const skull = mesh(new SphereGeometry(0.062, 26, 20), fur);
  skull.scale.set(1.08, 0.92, 0.95);
  head.add(skull);
  const muzzle = mesh(new SphereGeometry(0.026, 16, 12), fur, [0, -0.022, 0.05]);
  head.add(muzzle);
  const eyes = [-1, 1].map((side) => {
    head.add(
      mesh(new ConeGeometry(0.026, 0.058, 4), fur, [side * 0.038, 0.064, -0.004], {
        rotation: [0.05, Math.PI / 4, side * -0.24],
      }),
    );
    const eye = new Group();
    eye.position.set(side * 0.0245, 0.007, 0.0575);
    eye.rotation.y = side * 0.32;
    const iris = mesh(new CircleGeometry(0.0125, 24), shine, undefined, {
      cast: false,
      receive: false,
    });
    const pupil = mesh(new CircleGeometry(0.0118, 20), slit, [0, 0, 0.0006], {
      cast: false,
      receive: false,
    });
    pupil.scale.x = 0.3;
    eye.add(iris, pupil);
    head.add(eye);
    return eye;
  });

  const body = new Group();
  const trunk = mesh(new CapsuleGeometry(0.068, 0.11, 8, 20), fur, [0, 0.112, -0.03], {
    rotation: [0.26, 0, 0],
  });
  body.add(trunk, mesh(new SphereGeometry(0.085, 22, 16), fur, [0, 0.07, -0.055]));
  for (const side of [-1, 1])
    body.add(
      mesh(new CapsuleGeometry(0.017, 0.11, 6, 10), fur, [side * 0.03, 0.065, 0.045]),
      mesh(new SphereGeometry(0.02, 12, 10), fur, [side * 0.03, 0.012, 0.055]),
    );
  body.add(
    cable(
      [
        [0.03, 0.03, -0.12],
        [0.11, 0.018, -0.1],
        [0.135, 0.018, -0.01],
        [0.09, 0.018, 0.075],
        [0.03, 0.018, 0.09],
      ],
      0.013,
      fur,
      30,
    ),
  );
  head.position.set(0, 0.245, 0.02);
  cat.add(body, head);

  const color = new Color('#c9f25a');
  let nextBlink = 2;
  return {
    object: cat,
    body,
    head,
    update(dt: number, { camera, time, level }: Surroundings) {
      head.getWorldPosition(target);
      const toYou = cat.worldToLocal(camera.position.clone()).sub(head.position);
      head.rotation.y = MathUtils.damp(
        head.rotation.y,
        MathUtils.clamp(Math.atan2(toYou.x, toYou.z), -1.25, 1.25),
        2.2,
        dt,
      );
      head.rotation.x = MathUtils.damp(
        head.rotation.x,
        MathUtils.clamp(-Math.atan2(toYou.y, Math.hypot(toYou.x, toYou.z)), -0.6, 0.4),
        2.2,
        dt,
      );
      if (time > nextBlink + 0.16) nextBlink = time + 1.6 + Math.random() * 4.5;
      const open = time > nextBlink ? 0.06 : 1;
      eyes.forEach((eye) => eye.scale.set(1, open, 1));
      shine.color.copy(color).multiplyScalar(0.5 + 0.65 * level);
    },
  };
}
