import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type Tube from '../tube';
import { DESK_TOP, DRIVE, FRONT, SCREEN } from './layout';
import Screen, { type DrawOptions, type ScreenState } from './screen';
import { cable, loft, mesh, point, type Vec3 } from './shapes';
import { canvas2d, speckle, toTexture } from './textures';

const TILT = 0.07;
const KEY = 0.0262;
const CAP = 0.0222;
const plain = (count: number) => Array<number>(count).fill(1);
const ROWS = [
  [1.5, ...plain(12), 2],
  [1.5, ...plain(12), 1.5],
  [1.8, ...plain(11), 2.2],
  [2.3, ...plain(10), 2.7],
  [1.5, 1.2, 1.2, 7, 1.2, 1.2, 1.7],
];

function createMaterials() {
  const grain = toTexture(speckle(4), { color: false, repeat: [3, 3] });
  const plastic = (color: string, roughness = 0.58) =>
    new MeshStandardMaterial({ color, roughness, bumpMap: grain, bumpScale: 0.25 });
  return {
    shell: plastic('#a89c80'),
    dark: plastic('#2a2825', 0.5),
    keys: { light: plastic('#b7ad95'), dark: plastic('#5d584d'), accent: plastic('#b0452a') },
    hole: new MeshStandardMaterial({ color: '#050505', roughness: 0.9 }),
    metal: new MeshStandardMaterial({ color: '#8d8a83', roughness: 0.35, metalness: 0.8 }),
    rubber: new MeshStandardMaterial({ color: '#171615', roughness: 0.75 }),
  };
}

type Materials = ReturnType<typeof createMaterials>;

function badge() {
  const g = canvas2d(512, 112);
  g.fillStyle = '#17191a';
  g.fillRect(0, 0, 512, 112);
  g.strokeStyle = '#b9b2a0';
  g.lineWidth = 5;
  g.strokeRect(6, 6, 500, 100);
  g.fillStyle = '#d8d1bd';
  g.font = "italic 700 76px 'Trebuchet MS', Verdana, sans-serif";
  g.textBaseline = 'middle';
  g.fillText('RAGx', 34, 60);
  g.font = "400 40px 'Trebuchet MS', Verdana, sans-serif";
  g.fillStyle = '#c9512e';
  g.fillText('model 1', 316, 63);
  return toTexture(g);
}

function glowFalloff() {
  const g = canvas2d(4, 64);
  const gradient = g.createLinearGradient(0, 0, 0, 64);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(0.35, '#6d6d6d');
  gradient.addColorStop(1, '#0b0b0b');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 4, 64);
  return toTexture(g);
}

function createCase({ shell, dark, hole }: Materials) {
  const group = new Group();
  const small = { cast: false };
  group.position.set(0, DESK_TOP + 0.055, FRONT - 0.2);
  const led = mesh(
    new BoxGeometry(0.007, 0.0035, 0.002),
    new MeshBasicMaterial({ color: '#000' }),
    [0.052, 0.003, 0.2015],
    small,
  );
  group.add(
    mesh(new RoundedBoxGeometry(0.47, 0.1, 0.4, 4, 0.009), shell),
    mesh(new BoxGeometry(0.17, 0.03, 0.004), dark, [DRIVE[0], 0.012, 0.2]),
    mesh(new BoxGeometry(0.15, 0.0035, 0.004), hole, [DRIVE[0], 0.014, 0.2012]),
    mesh(new BoxGeometry(0.028, 0.012, 0.012), dark, [0.165, 0.012, 0.203]),
    led,
  );
  for (let i = 0; i < 11; i++)
    group.add(
      mesh(new BoxGeometry(0.004, 0.045, 0.004), hole, [-0.2 + i * 0.012, 0, 0.1995], small),
    );
  for (const x of [-0.2, 0.2])
    for (const z of [-0.16, 0.16])
      group.add(mesh(new CylinderGeometry(0.012, 0.012, 0.012, 12), hole, [x, -0.053, z]));
  return { group, led };
}

function createHousing(shell: Material) {
  const y = -0.021;
  return mesh(
    loft([
      point(-0.4, 0),
      { w: 0.19, h: 0.16, r: 0.02, z: -0.4, sharp: true },
      { w: 0.24, h: 0.21, r: 0.03, z: -0.33 },
      { w: 0.34, h: 0.3, r: 0.035, y: -0.008, z: -0.21 },
      { w: 0.425, h: 0.366, r: 0.03, y, z: -0.12 },
      { w: 0.432, h: 0.372, r: 0.03, y, z: -0.062, sharp: true },
      { w: 0.424, h: 0.364, r: 0.028, y, z: -0.06, sharp: true },
      { w: 0.424, h: 0.364, r: 0.028, y, z: -0.054, sharp: true },
      { w: 0.446, h: 0.386, r: 0.028, y, z: -0.052, sharp: true },
      { w: 0.45, h: 0.39, r: 0.027, y, z: -0.014 },
      { w: 0.446, h: 0.386, r: 0.026, y, z: -0.004 },
      { w: 0.434, h: 0.374, r: 0.022, y, z: 0, sharp: true },
      { w: 0.362, h: 0.281, r: 0.03, z: 0 },
      { w: 0.354, h: 0.273, r: 0.028, z: -0.003, sharp: true },
    ]),
    shell,
  );
}

function createFrame() {
  return mesh(
    loft([
      { w: 0.354, h: 0.273, r: 0.028, z: -0.003, sharp: true },
      { w: 0.344, h: 0.263, r: 0.027, z: -0.013 },
      { w: SCREEN.width, h: SCREEN.height, r: 0.026, z: -0.02 },
    ]),
    new MeshStandardMaterial({ color: '#1b1a18', roughness: 0.42, emissiveMap: glowFalloff() }),
    undefined,
    { cast: false },
  );
}

function createControls({ dark, metal }: Materials) {
  const y = -0.176;
  const small = { cast: false };
  const standing: Vec3 = [Math.PI / 2, 0, 0];
  const led = mesh(
    new CylinderGeometry(0.0028, 0.0028, 0.003, 12),
    new MeshBasicMaterial({ color: new Color('#ff7a1c') }),
    [0.146, y, 0.001],
    { ...small, rotation: standing },
  );
  const knobs = [0.045, 0.08].flatMap((x) => [
    mesh(new CylinderGeometry(0.0095, 0.011, 0.012, 24), dark, [x, y, 0.006], {
      rotation: standing,
    }),
    mesh(new BoxGeometry(0.0016, 0.008, 0.001), metal, [x + 0.002, y + 0.004, 0.0125], {
      ...small,
      rotation: [0, 0, -0.5],
    }),
  ]);
  const parts = [
    mesh(
      new PlaneGeometry(0.092, 0.02),
      new MeshStandardMaterial({ map: badge(), roughness: 0.4, metalness: 0.2 }),
      [-0.142, y, 0.0012],
      small,
    ),
    ...knobs,
    mesh(new RoundedBoxGeometry(0.03, 0.017, 0.012, 3, 0.002), dark, [0.176, y, 0.005]),
    led,
  ];
  return { parts, led };
}

/** The middle of the glass is the origin of the group. */
function createMonitor(materials: Materials) {
  const { shell, hole } = materials;
  const group = new Group();
  group.position.set(0, DESK_TOP + 0.35, FRONT);
  group.rotation.x = -TILT;

  const frame = createFrame();
  const screen = new Screen();
  screen.mesh.position.z = -0.001;
  const controls = createControls(materials);
  const coolingSlots = Array.from({ length: 9 }, (_, i) =>
    mesh(new BoxGeometry(0.16, 0.003, 0.005), hole, [0, 0.1595 - i * 0.0035, -0.132 - i * 0.0113], {
      cast: false,
      rotation: [0.32, 0, 0],
    }),
  );
  group.add(createHousing(shell), frame, screen.mesh, ...coolingSlots, ...controls.parts);
  return { group, screen, frame, led: controls.led };
}

function layOutKeys() {
  return ROWS.flatMap((row, r) => {
    const total = row.reduce((sum, w) => sum + w, 0);
    let x = (-total * KEY) / 2;
    return row.map((w, i) => {
      const middle = x + (w * KEY) / 2;
      x += w * KEY;
      const first = r === 0 && i === 0;
      const kind = first ? 'accent' : w === 1 || w === 7 ? 'light' : 'dark';
      return { x: middle, z: (r - 2) * KEY, w, kind };
    });
  });
}

function createCap() {
  const cap = new RoundedBoxGeometry(CAP, 0.013, CAP, 2, 0.003);
  const position = cap.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) <= 0) continue;
    position.setX(i, position.getX(i) * 0.8);
    position.setZ(i, position.getZ(i) * 0.8);
  }
  cap.computeVertexNormals();
  return cap;
}

function createKeyboard({ shell, keys: colors }: Materials) {
  const group = new Group();
  const body = mesh(
    loft([
      point(0),
      { w: 0.455, h: 0.17, r: 0.012, z: 0, sharp: true },
      { w: 0.455, h: 0.17, r: 0.012, z: 0.02 },
      { w: 0.445, h: 0.16, r: 0.012, z: 0.026, sharp: true },
      point(0.026),
    ]),
    shell,
  );
  body.rotation.x = -Math.PI / 2;
  group.add(body);

  const keys = layOutKeys();
  const cap = createCap();
  const helper = new Object3D();
  for (const [kind, material] of Object.entries(colors)) {
    const chosen = keys.filter((key) => key.kind === kind);
    const caps = new InstancedMesh(cap, material, chosen.length);
    chosen.forEach(({ x, z, w }, i) => {
      helper.position.set(x, 0.031 - z * 0.05, z);
      helper.scale.set((w * KEY - 0.004) / CAP, 1, 1);
      helper.updateMatrix();
      caps.setMatrixAt(i, helper.matrix);
    });
    caps.castShadow = caps.receiveShadow = true;
    group.add(caps);
  }
  group.position.set(0.012, DESK_TOP + 0.006, FRONT + 0.17);
  group.rotation.set(0.075, 0.045, 0, 'YXZ');
  return group;
}

function createCord(rubber: Material) {
  const coil = Array.from({ length: 121 }, (_, i): Vec3 => {
    const t = i / 120;
    const turn = t * Math.PI * 2 * 15;
    return [
      -0.225 - 0.05 * Math.sin(t * Math.PI) + Math.cos(turn) * 0.006,
      DESK_TOP + 0.012 + Math.sin(turn) * 0.006,
      FRONT + 0.1 - t * 0.12,
    ];
  });
  const start: Vec3 = [-0.2, DESK_TOP + 0.022, FRONT + 0.1];
  const end: Vec3 = [-0.2, DESK_TOP + 0.03, FRONT - 0.03];
  return cable([start, ...coil, end], 0.0022, rubber, 420);
}

interface Now extends ScreenState {
  text: [lines: string[], options: DrawOptions];
}

export default function createComputer() {
  const materials = createMaterials();
  const box = createCase(materials);
  const monitor = createMonitor(materials);
  const group = new Group();
  group.add(
    box.group,
    monitor.group,
    mesh(new CylinderGeometry(0.085, 0.11, 0.03, 40), materials.shell, [
      0,
      DESK_TOP + 0.12,
      FRONT - 0.17,
    ]),
    createKeyboard(materials),
    createCord(materials.rubber),
  );

  return {
    group,
    monitor: monitor.group,
    rubber: materials.rubber,
    update(tube: Tube, { text, ...state }: Now) {
      monitor.screen.update(tube, state);
      monitor.screen.draw(...text);
      monitor.frame.material.emissive.copy(tube.color).multiplyScalar(0.22 * tube.level);
      const breath = tube.on ? 1 : 0.55 + 0.45 * Math.sin(state.time * 2.4);
      monitor.led.material.color
        .set(tube.on ? '#5dff9b' : '#ff7a1c')
        .multiplyScalar(breath * 2.2 * tube.power);
    },
    driveLight(on: boolean) {
      box.led.material.color.set('#ffb03a').multiplyScalar(on ? 3 : 0);
    },
  };
}
