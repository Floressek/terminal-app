import { BoxGeometry, ExtrudeGeometry, Group, Path, Shape } from 'three';
import { ROOM } from '../scene/layout';
import { around, mesh, standard } from '../scene/shapes';
import { toTexture, wood } from '../scene/textures';
import type { Egg, Say, Tools } from './egg';
import createParticles from './particles';

const HANG = 7;
const REST = 3;
const ROUNDS = 2;

const CHALK = /* glsl */ `
  float side = seed.x < 0.5 ? -1.0 : 1.0;
  vec3 way = vec3((seed.y - 0.5) * 0.5, seed.z * 0.3 - 0.05, 0.2 + seed.x * 0.35);
  float t = uTime;
  p = vec3(side * 0.16, 0.0, 0.05) + way * (1.0 - exp(-t * 2.6)) * 0.6 + vec3(0.0, -0.05 * t * t, 0.0);
  size = 0.014 + 0.085 * (1.0 - exp(-t * 1.6)) * (0.3 + seed.y);
  alpha = exp(-t * 1.5) * (0.2 + 0.8 * seed.z);
`;

function createBoard() {
  const width = 0.6;
  const height = 0.17;
  const [right, top] = [width / 2, height / 2];
  const front = new Shape();
  front.moveTo(-right + 0.03, -top);
  front.lineTo(right - 0.03, -top);
  front.quadraticCurveTo(right, -top, right, -top + 0.03);
  front.lineTo(right, top - 0.05);
  front.quadraticCurveTo(right - 0.02, top, right - 0.11, top);
  front.lineTo(0.09, top);
  front.quadraticCurveTo(0, top - 0.03, -0.09, top);
  front.lineTo(-right + 0.11, top);
  front.quadraticCurveTo(-right + 0.02, top, -right, top - 0.05);
  front.lineTo(-right, -top + 0.03);
  front.quadraticCurveTo(-right, -top, -right + 0.03, -top);
  const pocket = (x: number, y: number, w: number, h: number) => {
    const r = h / 2;
    const hole = new Path();
    hole.absarc(x + w / 2 - r, y, r, -Math.PI / 2, Math.PI / 2, false);
    hole.absarc(x - w / 2 + r, y, r, Math.PI / 2, (Math.PI * 3) / 2, false);
    front.holes.push(hole);
  };
  for (const side of [-1, 1]) {
    pocket(side * 0.225, 0.012, 0.085, 0.028);
    pocket(side * 0.115, 0.012, 0.062, 0.028);
    pocket(side * 0.215, -0.046, 0.1, 0.024);
    pocket(side * 0.095, -0.046, 0.044, 0.024);
  }
  pocket(0, -0.018, 0.05, 0.03);
  const grain = toTexture(
    wood(21, {
      base: '#a47c4f',
      dark: '#5e3c1e',
      light: '#d8b283',
      width: 512,
      height: 256,
      count: 130,
    }),
    { repeat: [1.6, 1.6] },
  );
  grain.offset.set(0.5, 0.5);
  return [
    mesh(
      new ExtrudeGeometry(front, {
        depth: 0.045,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 2,
      }),
      standard({ map: grain, roughness: 0.66 }),
      [0, 0, 0.012],
    ),
    mesh(
      new BoxGeometry(width - 0.04, height - 0.03, 0.014),
      standard({ color: '#4c331c' }),
      [0, -0.004, 0.005],
    ),
  ];
}

export default function createHangboard({ sound }: Tools): Egg {
  const object = new Group();
  object.position.set(1.0, 1.82, ROOM.back);
  const chalk = createParticles(130, 5, CHALK);
  object.add(...createBoard(), chalk.points);

  let clock: number | null = null;
  let told = '';
  let speak: Say = () => {};
  const count = (time: number) => {
    if (time >= ROUNDS * (HANG + REST)) return 'Done. Shake it out.';
    const t = time % (HANG + REST);
    return t < HANG ? `Hang ${Math.ceil(HANG - t)}` : `Rest ${Math.ceil(HANG + REST - t)}`;
  };

  return {
    id: 'hangboard',
    label: 'Hang',
    object,
    box: around([1.0, 1.82, -1.38], [0.66, 0.24, 0.14]),
    view: { from: [0.82, 1.7, -0.42], at: [1.0, 1.8, -1.4] },
    use(say) {
      speak = say;
      clock = 0;
      told = '';
      sound.chalk();
    },
    leave() {
      clock = null;
    },
    update(dt, { pixels, outside }) {
      chalk.points.visible = clock !== null && clock < 4;
      if (clock === null) return;
      clock += dt;
      chalk.uniforms.uTime.value = clock;
      chalk.uniforms.uSize.value = pixels;
      chalk.uniforms.uLevel.value = 0.012 + outside * 0.022;
      const text = count(clock);
      if (text !== told) speak(text);
      told = text;
    },
  };
}
