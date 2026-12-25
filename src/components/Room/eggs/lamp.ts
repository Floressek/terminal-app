import {
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  MathUtils,
  MeshBasicMaterial,
  Object3D,
  ShapeGeometry,
  SphereGeometry,
  SpotLight,
  type Material,
} from 'three';
import { DESK_TOP, ROOM } from '../scene/layout';
import {
  around,
  castShadow,
  lathe,
  mesh,
  outline,
  standard,
  type Vec2,
  type Vec3,
} from '../scene/shapes';
import { createRandom } from '../scene/textures';
import type { Egg, Say, Tools, View } from './egg';

/** The Plough, from right ascension and declination, flattened onto the wall. */
const PLOUGH: Vec2[] = [
  [-12, -6.7],
  [-8.6, -1.1],
  [-4.3, 0],
  [1.2, 1],
  [4.3, -2.3],
  [11.8, 0.4],
  [11.5, 5.8],
];
const MEMORY = 45;
const BULB = 8;

function createStars() {
  const star = Array.from({ length: 10 }, (_, i): Vec2 => {
    const angle = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const radius = i % 2 ? 0.45 : 1;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const random = createRandom(8);
  const stickers: Vec3[] = [
    ...PLOUGH.map(([x, y]): Vec3 => [0.02 + x * 0.047, 2.36 + y * 0.036, 0.024]),
    ...Array.from({ length: 40 }, (): Vec3 => [
      -2.3 + random() * 4.6,
      2.12 + random() * 0.56,
      0.006 + random() * 0.009,
    ]).filter(([x]) => Math.abs(x) > 0.78),
  ];
  const stars = new InstancedMesh(
    new ShapeGeometry(outline(star)),
    new MeshBasicMaterial(),
    stickers.length,
  );
  const helper = new Object3D();
  stickers.forEach(([x, y, size], i) => {
    helper.position.set(x, y, ROOM.back + 0.004);
    helper.rotation.z = random() * 1.2;
    helper.scale.setScalar(size);
    helper.updateMatrix();
    stars.setMatrixAt(i, helper.matrix);
  });
  return stars;
}

function createStand(bulb: Material) {
  const enamel = standard({ color: '#1f3a34', roughness: 0.38, metalness: 0.2 });
  const steel = standard({ color: '#85898c', roughness: 0.3, metalness: 0.9 });
  const stand = new Group();
  stand.position.set(0.73, DESK_TOP, -1.26);
  stand.add(
    mesh(new CylinderGeometry(0.07, 0.078, 0.02, 36), enamel, [0, 0.01, 0]),
    mesh(new CylinderGeometry(0.006, 0.006, 0.34, 10), steel, [-0.03, 0.185, -0.012], {
      rotation: [-0.08, 0, 0.18],
    }),
    mesh(new SphereGeometry(0.013, 16, 12), steel, [-0.06, 0.352, -0.026]),
    mesh(new CylinderGeometry(0.006, 0.006, 0.26, 10), steel, [-0.095, 0.405, 0.084], {
      rotation: [1.15, 0, 0.3],
    }),
  );
  const head = new Group();
  head.position.set(-0.135, 0.455, 0.205);
  head.rotation.set(0.42, 0, -0.12);
  const shade: Vec2[] = [
    [0.016, 0.055],
    [0.022, 0.05],
    [0.03, 0.03],
    [0.062, -0.03],
    [0.066, -0.032],
    [0.063, -0.028],
    [0.028, 0.027],
    [0.016, 0.045],
  ];
  head.add(
    mesh(lathe(shade, 36), enamel),
    mesh(new SphereGeometry(0.02, 20, 14), bulb, [0, -0.008, 0], { cast: false, receive: false }),
  );
  stand.add(head);
  return { stand, head };
}

function createLight(head: Group) {
  const light = new SpotLight('#ffb765', 0, 0, 1.05, 0.7, 1.7);
  castShadow(light, {
    size: 768,
    near: 0.03,
    far: 4,
    bias: -0.002,
    normalBias: 0.01,
    radius: 4,
  });
  head.getWorldPosition(light.position);
  light.position.y -= 0.03;
  light.target.position.set(light.position.x - 0.16, 0, light.position.z + 0.34);
  return light;
}

export default function createLamp({ sound }: Tools): Egg {
  const object = new Group();
  const bulb = new MeshBasicMaterial({ color: '#000' });
  const { stand, head } = createStand(bulb);
  const light = createLight(head);
  const stars = createStars();
  object.add(stand, light, light.target, stars);

  let on = false;
  let level = 0;
  let charge = 0.32;
  let haunted = false;
  let burning = 0;
  let speak: Say = () => {};
  const paint = new Color('#b9ff9a');
  const warm = new Color('#ffcf90');

  return {
    id: 'lamp',
    label: 'Lamp',
    object,
    box: around([0.67, 0.98, -1.17], [0.3, 0.5, 0.36]),
    get view(): View {
      return on
        ? { from: [0.05, 1.42, 0.42], at: [0.16, 0.98, -1.1] }
        : { from: [0.0, 1.42, 1.0], at: [0.0, 2.02, -1.42] };
    },
    get glow() {
      return level;
    },
    use(say) {
      speak = say;
      on = !on;
      burning = 0;
      sound.click();
      if (haunted)
        say(on ? 'It hates the light. The bulb will not last.' : 'Why would you do that?');
      else say(on ? 'Cosy. Now switch it off.' : 'There is a sky in here after all.');
    },
    leave() {
      speak = () => {};
    },
    update(dt, room) {
      const { party, time } = room;
      haunted = room.haunted;
      burning += dt;
      if (on && haunted && burning > BULB) {
        on = false;
        sound.click();
        speak('And there goes the bulb.');
      }
      const failing = haunted && burning > BULB - 1.7 && Math.sin(time * 13) > 0.1;
      level = MathUtils.damp(level, on ? (failing ? 0.45 : 1) : 0, on ? 9 : 22, dt);
      charge = MathUtils.clamp(charge + (on ? dt / 1.5 : -dt / MEMORY), 0, 1);
      light.intensity = 1.5 * level;
      bulb.color.copy(warm).multiplyScalar(4 * level);
      const shine = (party ? 0.6 + 0.6 * Math.sin(time * 9) : charge ** 1.5) * (1 - level);
      stars.material.color
        .copy(paint)
        .multiplyScalar(0.008 + 0.85 * shine)
        .lerp(warm, level * 0.12);
    },
  };
}
