import { BoxGeometry, Group, MathUtils, PlaneGeometry } from 'three';
import { ROOM } from '../scene/layout';
import { around, mesh, standard, type Vec2 } from '../scene/shapes';
import { canvas2d, toTexture } from '../scene/textures';
import drawContours from './contours';
import type { Egg, Say } from './egg';

const SHOULDER: Vec2 = [0.53, 0.42];
const APPROACH: Vec2[] = [
  [0.13, 0.93],
  [0.22, 0.86],
  [0.2, 0.77],
  [0.31, 0.71],
  [0.42, 0.73],
  [0.47, 0.64],
  [0.39, 0.58],
  [0.44, 0.51],
  [0.56, 0.52],
  [0.6, 0.45],
  SHOULDER,
];
const SECONDS = 3.4;

export default function createMap(): Egg {
  const object = new Group();
  object.position.set(-0.98, 1.72, ROOM.back);
  const { g: sheet, summit } = drawContours(16);
  const almost = (from: number, to: number) => MathUtils.lerp(from, to, 0.75);
  const route: Vec2[] = [
    ...APPROACH,
    [almost(SHOULDER[0], summit[0]), almost(SHOULDER[1], summit[1])],
  ];
  const { width, height } = sheet.canvas;
  const g = canvas2d(width, height);
  g.drawImage(sheet.canvas, 0, 0);
  const texture = toTexture(g);
  object.add(
    mesh(
      new BoxGeometry(0.48, 0.62, 0.02),
      standard({ color: '#191512', roughness: 0.4 }),
      [0, 0, 0.01],
    ),
    mesh(
      new PlaneGeometry(0.44, 0.58),
      standard({ map: texture, roughness: 0.7 }),
      [0, 0, 0.0205],
      { cast: false },
    ),
  );

  const draw = (progress: number) => {
    g.drawImage(sheet.canvas, 0, 0);
    const reach = progress * (route.length - 1);
    const whole = Math.floor(reach);
    const points = route.slice(0, whole + 1);
    const [a, b] = route.slice(whole, whole + 2);
    if (a && b) {
      const part = reach - whole;
      points.push([a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part]);
    }
    g.strokeStyle = '#c02a16';
    g.lineWidth = 5;
    g.lineCap = g.lineJoin = 'round';
    g.setLineDash([11, 10]);
    g.beginPath();
    points.forEach(([x, y], i) => {
      if (i) g.lineTo(x * width, y * height);
      else g.moveTo(x * width, y * height);
    });
    g.stroke();
    g.setLineDash([]);
    texture.needsUpdate = true;
  };

  let clock: number | null = null;
  let speak: Say = () => {};
  return {
    id: 'map',
    label: 'Map',
    object,
    box: around([-0.98, 1.72, -1.39], [0.52, 0.66, 0.1]),
    view: { from: [-0.86, 1.64, -0.42], at: [-0.98, 1.7, -1.42] },
    use(say) {
      speak = say;
      clock = 0;
      say('No route on it. Yet.');
    },
    update(dt) {
      if (clock === null) return;
      clock += dt;
      const progress = Math.min(Math.max(clock - 0.7, 0) / SECONDS, 1);
      draw(progress);
      if (progress < 1) return;
      clock = null;
      speak('Top. Getting down is the harder half.');
    },
  };
}
