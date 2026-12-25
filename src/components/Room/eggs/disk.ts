import { BoxGeometry, Group, MathUtils, PlaneGeometry, Vector3 } from 'three';
import { DESK_TOP, DRIVE } from '../scene/layout';
import { around, mesh, standard, type Vec2 } from '../scene/shapes';
import { canvas2d, toTexture } from '../scene/textures';
import type { Egg, Tools } from './egg';

function label(text: string) {
  const g = canvas2d(256, 160);
  g.fillStyle = '#c9c2ad';
  g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#9c3a22';
  g.fillRect(0, 0, 256, 26);
  g.fillStyle = '#2a241c';
  g.font = "italic 700 58px 'Trebuchet MS', sans-serif";
  g.fillText(text, 20, 104);
  return toTexture(g);
}

const READ_FROM = 1.5;
const READ_UNTIL = 2.6;

interface Floppy {
  text: string;
  at: Vec2;
  turn: number;
  onTop?: boolean;
}

function createFloppies(floppies: Floppy[]) {
  const shell = standard({ color: '#1a1d22', roughness: 0.42 });
  const steel = standard({ color: '#8f9396', roughness: 0.35, metalness: 0.85 });
  return floppies.map(({ text, at: [x, z], turn, onTop }) => {
    const floppy = new Group();
    floppy.add(
      mesh(new BoxGeometry(0.09, 0.0033, 0.094), shell),
      mesh(
        new PlaneGeometry(0.07, 0.044),
        standard({ map: label(text), roughness: 0.8 }),
        [0, 0.0018, 0.021],
        { cast: false, rotation: [-Math.PI / 2, 0, 0] },
      ),
      mesh(new BoxGeometry(0.044, 0.0038, 0.026), steel, [0.004, 0, -0.034]),
    );
    floppy.position.set(x, DESK_TOP + 0.002 + (onTop ? 0.0036 : 0), z);
    floppy.rotation.y = turn;
    return floppy;
  });
}

export default function createDisk({ sound, driveLight, run }: Tools): Egg {
  const object = new Group();
  const blank = createFloppies([
    { text: '1986', at: [-0.64, -0.7], turn: 0.35 },
    { text: 'TAXES', at: [-0.52, -0.64], turn: 0.8 },
  ]);
  const [snake = new Group()] = createFloppies([
    { text: 'SNAKE', at: [-0.6, -0.715], turn: -0.12, onTop: true },
  ]);
  object.add(...blank, snake);

  const home = { position: snake.position.clone(), turn: snake.rotation.y };
  const slot = new Vector3(...DRIVE);
  const before = slot.clone().add(new Vector3(0, 0.004, 0.2));
  let clock: number | null = null;
  let inside = false;
  return {
    id: 'disk',
    label: 'Disks',
    object,
    box: around([-0.58, DESK_TOP + 0.02, -0.68], [0.28, 0.07, 0.22]),
    view: { from: [-0.16, 1.16, -0.16], at: [-0.24, 0.79, -0.8] },
    get status() {
      return clock !== null && clock > READ_FROM ? 'reading a:' : null;
    },
    use(say) {
      if (inside) return say('The rest are blank. And taxes.');
      inside = true;
      clock = 0;
      return say('SNAKE.EXE');
    },
    update(dt, { time }) {
      if (clock === null) return;
      if (clock <= READ_FROM && clock + dt > READ_FROM) sound.drive();
      clock += dt;
      const lift = MathUtils.smootherstep(clock, 0, 1.15);
      const push = MathUtils.smoothstep(clock, 1.3, 1.75);
      snake.position.lerpVectors(home.position, before, lift);
      snake.position.y += Math.sin(lift * Math.PI) * 0.09;
      snake.position.z = MathUtils.lerp(snake.position.z, slot.z - 0.06, push);
      snake.rotation.y = MathUtils.lerp(home.turn, 0, lift);
      driveLight(clock > READ_FROM && Math.sin(time * 34) > -0.2);
      if (clock < READ_UNTIL) return;
      clock = null;
      driveLight(false);
      run('snake');
    },
  };
}
