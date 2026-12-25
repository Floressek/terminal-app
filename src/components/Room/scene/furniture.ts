import { BoxGeometry, CylinderGeometry, Group, TorusGeometry, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CHAIR, DESK_TOP, FRONT, ROOM } from './layout';
import { cable, mesh, standard } from './shapes';
import { createRandom, toTexture, wood } from './textures';

function createDesk() {
  const group = new Group();
  const top = standard({
    map: toTexture(wood(3)),
    roughness: 0.46,
    bumpMap: toTexture(wood(3), { color: false }),
    bumpScale: 0.5,
  });
  const frame = standard({
    map: toTexture(wood(5, { width: 512, height: 256, count: 120 })),
    roughness: 0.6,
  });
  group.add(
    mesh(new RoundedBoxGeometry(1.7, 0.042, 0.84, 4, 0.008), top, [0, DESK_TOP - 0.021, -0.98]),
  );
  group.add(mesh(new BoxGeometry(1.52, 0.09, 0.024), frame, [0, DESK_TOP - 0.088, -0.62]));
  for (const x of [-0.78, 0.78]) {
    group.add(mesh(new BoxGeometry(0.024, 0.09, 0.68), frame, [x, DESK_TOP - 0.088, -0.98]));
    for (const z of [-1.34, -0.62])
      group.add(
        mesh(
          new CylinderGeometry(0.036, 0.022, DESK_TOP - 0.042, 4, 1),
          frame,
          [x, (DESK_TOP - 0.042) / 2, z],
          { rotation: [0, Math.PI / 4, 0] },
        ),
      );
  }
  return group;
}

function createChair() {
  const group = new Group();
  const material = standard({
    map: toTexture(wood(9, { width: 512, height: 256, count: 120, base: '#4a3020' })),
    roughness: 0.5,
  });
  group.add(mesh(new RoundedBoxGeometry(0.42, 0.03, 0.4, 4, 0.012), material, [0, 0.45, 0]));
  for (const x of [-0.18, 0.18]) {
    group.add(mesh(new CylinderGeometry(0.017, 0.013, 0.45, 10), material, [x, 0.225, 0.17]));
    group.add(
      mesh(new CylinderGeometry(0.014, 0.017, 0.92, 10), material, [x, 0.46, -0.18], {
        rotation: [-0.06, 0, 0],
      }),
    );
    group.add(
      mesh(new CylinderGeometry(0.009, 0.009, 0.34, 8), material, [x, 0.2, 0], {
        rotation: [Math.PI / 2, 0, 0],
      }),
    );
  }
  for (const y of [0.62, 0.74, 0.86])
    group.add(
      mesh(new RoundedBoxGeometry(0.36, 0.045, 0.014, 3, 0.006), material, [
        0,
        y,
        -0.185 - (y - 0.45) * 0.06,
      ]),
    );
  group.position.set(CHAIR.x, 0, CHAIR.z);
  group.rotation.y = CHAIR.turn;
  return group;
}

function createRope() {
  const group = new Group();
  const random = createRandom(31);
  const rope = standard({ color: '#b3502f', roughness: 0.85 });
  for (let i = 0; i < 9; i++) {
    const tall = 0.2 + random() * 0.035;
    const wide = 0.075 + random() * 0.03;
    const loop = mesh(
      new TorusGeometry(1, 0.045, 7, 44),
      rope,
      [(random() - 0.5) * 0.03, -tall, 0.03 + i * 0.009],
      { rotation: [0, 0, (random() - 0.5) * 0.14] },
    );
    loop.scale.set(wide, tall, 0.12);
    group.add(loop);
  }
  for (let i = 0; i < 4; i++) {
    const wrap = mesh(
      new TorusGeometry(0.045, 0.0085, 7, 24),
      rope,
      [0, -0.075 - i * 0.017, 0.062],
      { rotation: [Math.PI / 2, 0, 0] },
    );
    wrap.scale.set(1.15, 1, 1);
    group.add(wrap);
  }
  const steel = standard({ color: '#8a8f94', metalness: 0.9, roughness: 0.3 });
  group.add(
    mesh(new CylinderGeometry(0.007, 0.007, 0.11, 12), steel, [0, 0.004, 0.05], {
      rotation: [Math.PI / 2, 0, 0],
    }),
  );
  group.position.set(1.66, 1.9, ROOM.back);
  return group;
}

function createBooks() {
  const group = new Group();
  const paper = standard({ color: '#c5b896', roughness: 0.9 });
  const books: [color: string, w: number, h: number, d: number, turn: number][] = [
    ['#7a2a20', 0.17, 0.034, 0.235, 0.12],
    ['#28394a', 0.155, 0.026, 0.22, -0.1],
    ['#8a7440', 0.16, 0.04, 0.228, 0.22],
    ['#34422f', 0.135, 0.022, 0.2, -0.05],
  ];
  let y = DESK_TOP;
  for (const [color, w, h, d, turn] of books) {
    const book = new Group();
    const cloth = standard({ color, roughness: 0.78 });
    book.add(mesh(new BoxGeometry(w, 0.003, d), cloth, [0, 0.0015, 0]));
    book.add(mesh(new BoxGeometry(w, 0.003, d), cloth, [0, h - 0.0015, 0]));
    book.add(mesh(new BoxGeometry(0.004, h, d), cloth, [-w / 2 + 0.002, h / 2, 0]));
    book.add(mesh(new BoxGeometry(w - 0.012, h - 0.006, d - 0.012), paper, [0, h / 2, 0]));
    book.position.set(-0.58, y, -1.06);
    book.rotation.y = turn;
    group.add(book);
    y += h;
  }

  return group;
}

function createCables(rubber: Material) {
  const back = FRONT - 0.42;
  const strip = new Group();
  strip.add(
    mesh(
      new RoundedBoxGeometry(0.3, 0.035, 0.055, 3, 0.006),
      standard({ color: '#8c8779', roughness: 0.5 }),
    ),
  );
  strip.position.set(-1.82, 0.018, back + 0.1);
  strip.rotation.y = 0.12;
  return [
    cable(
      [
        [0.1, DESK_TOP + 0.05, back],
        [0.16, DESK_TOP - 0.02, back - 0.06],
        [0.2, 0.3, back - 0.05],
        [0.26, 0.03, back + 0.04],
        [0.5, 0.008, back + 0.3],
        [0.72, 0.008, -0.2],
        [0.5, 0.008, 0.5],
        [0.95, 0.008, 1.2],
        [1.45, 0.008, 1.5],
        [1.6, 0.008, 2.6],
        [2.44, 0.008, 3.1],
      ],
      0.0062,
      rubber,
      160,
    ),
    cable(
      [
        [-0.12, DESK_TOP + 0.05, back],
        [-0.2, 0.35, back - 0.06],
        [-0.3, 0.012, back + 0.08],
        [-0.75, 0.008, back + 0.2],
        [-1.2, 0.008, back + 0.06],
        [-1.7, 0.008, back + 0.1],
      ],
      0.005,
      rubber,
      70,
    ),
    strip,
  ];
}

export default function createFurniture(rubber: Material) {
  const group = new Group();
  group.add(createDesk(), createChair(), createRope(), createBooks(), ...createCables(rubber));
  return group;
}
