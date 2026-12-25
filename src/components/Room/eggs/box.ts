import { BoxGeometry, Group, MathUtils, PlaneGeometry, Vector3 } from 'three';
import { CHAIR } from '../scene/layout';
import { around, mesh, standard, type Vec2 } from '../scene/shapes';
import { canvas2d, speckle, toTexture } from '../scene/textures';
import createCat from './cat';
import type { Egg, Report, Say, Tools } from './egg';

const W = 0.38;
const H = 0.27;
const D = 0.3;

function label() {
  const g = canvas2d(256, 160);
  g.strokeStyle = g.fillStyle = 'rgb(24 16 10 / .88)';
  g.lineWidth = 6;
  g.lineCap = 'round';
  const stroke = (...points: Vec2[]) => {
    g.beginPath();
    points.forEach(([x, y], i) => {
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.stroke();
  };
  stroke([60, 22], [58, 112]);
  stroke([112, 18], [108, 116]);
  g.beginPath();
  g.moveTo(80, 34);
  g.bezierCurveTo(78, 92, 142, 92, 142, 32);
  g.stroke();
  stroke([170, 22], [200, 66], [168, 114]);
  g.font = "italic 25px 'Trebuchet MS', sans-serif";
  g.fillText('do not look inside', 26, 148);
  return toTexture(g);
}

function createCrate() {
  const crate = new Group();
  crate.position.set(1.16, 0, -0.5);
  crate.rotation.y = -0.42;
  const card = standard({
    color: '#8d6a44',
    roughness: 0.92,
    bumpMap: toTexture(speckle(9), { color: false }),
    bumpScale: 0.4,
  });
  const thick = 0.007;
  crate.add(
    mesh(new BoxGeometry(W, thick, D), card, [0, thick / 2, 0]),
    mesh(new BoxGeometry(W, H, thick), card, [0, H / 2, D / 2]),
    mesh(new BoxGeometry(W, H, thick), card, [0, H / 2, -D / 2]),
    mesh(new BoxGeometry(thick, H, D), card, [W / 2, H / 2, 0]),
    mesh(new BoxGeometry(thick, H, D), card, [-W / 2, H / 2, 0]),
    mesh(
      new PlaneGeometry(0.2, 0.125),
      standard({ map: label(), transparent: true, roughness: 0.9 }),
      [-0.02, H * 0.52, D / 2 + thick / 2 + 0.001],
      { cast: false },
    ),
  );
  const flaps = [-1, 1].map((side) => {
    const flap = new Group();
    flap.position.set((side * W) / 2, H, 0);
    flap.add(mesh(new BoxGeometry(W / 2 - 0.003, thick, D - 0.004), card, [(-side * W) / 4, 0, 0]));
    crate.add(flap);
    return { flap, side };
  });
  return { crate, flaps };
}

export default function createBox({ sound }: Tools): Egg {
  const object = new Group();
  const { crate, flaps } = createCrate();
  const cat = createCat();
  object.add(crate, cat.object);

  let open = 0;
  let wanted = 0;
  let rise = 0;
  let alive = false;
  let out = false;
  let misses = 0;
  let haunted = false;
  let clock: number | null = null;
  let speak: Say = () => {};

  const intoBox = () => {
    crate.updateWorldMatrix(true, false);
    cat.object.position.copy(crate.localToWorld(new Vector3(0, -0.16 + rise * 0.17, 0.02)));
    cat.object.rotation.y = crate.rotation.y;
    cat.body.visible = false;
  };

  return {
    id: 'box',
    label: 'A box. Possibly with a cat',
    object,
    box: around([1.16, 0.15, -0.5], [0.5, 0.34, 0.46]),
    view: { from: [0.84, 0.86, 0.46], at: [1.15, 0.24, -0.48] },
    get report(): Report {
      return ['cat', alive ? 'alive' : 'unknown'];
    },
    use(say) {
      speak = say;
      if (alive) {
        say(out ? 'Empty. It found a better place to sit.' : 'It has seen you too.');
        return;
      }
      wanted = 0;
      clock = open > 0.1 ? -0.55 : -0.15;
      say('Looking...');
    },
    leave() {
      wanted = 0;
      if (alive && !out) out = true;
    },
    update(dt, room) {
      haunted = room.haunted;
      if (clock !== null) {
        clock += dt;
        if (clock > 0) {
          clock = null;
          wanted = 1;
          sound.cardboard();
          alive = Math.random() < 0.5 || misses >= 2;
          misses += alive ? 0 : 1;
          speak(
            alive
              ? `|1>  Alive, and it ${haunted ? 'is looking at something behind you' : 'has seen you'}.`
              : '|0>  No cat this time. Look again, it is a new box now.',
          );
        }
      }
      open = MathUtils.damp(open, wanted, 7, dt);
      rise = MathUtils.damp(rise, alive && wanted ? 1 : 0, 4, dt);
      flaps.forEach(({ flap, side }) => {
        flap.rotation.z = -side * open * 2.15;
      });
      if (out && rise < 0.02) {
        cat.object.position.set(CHAIR.x, CHAIR.seat, CHAIR.z);
        cat.object.rotation.y = 0.45;
        cat.body.visible = true;
      } else {
        intoBox();
      }
      cat.object.visible = out || rise > 0.02;
      if (cat.object.visible) cat.update(dt, room);
    },
  };
}
