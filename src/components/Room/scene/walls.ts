import {
  BoxGeometry,
  ExtrudeGeometry,
  Group,
  MathUtils,
  MeshBasicMaterial,
  PlaneGeometry,
  type Material,
} from 'three';
import { ROOM, WINDOW } from './layout';
import { mesh, outline, standard, type Vec2 } from './shapes';
import { planks, plaster, toTexture } from './textures';

const { lerp } = MathUtils;
const { left, right, back, front, height } = ROOM;
const DEPTH = front - back;
const WIDTH = right - left;
const MIDDLE = (front + back) / 2;
const flat = { cast: false };

function createFloor() {
  const { color, bump } = planks(11);
  const repeat: Vec2 = [WIDTH / 1.9, DEPTH / 1.9];
  const boards = standard({
    map: toTexture(color, { repeat }),
    bumpMap: toTexture(bump, { color: false, repeat }),
    roughnessMap: toTexture(bump, { color: false, repeat }),
    bumpScale: 0.8,
    roughness: 0.62,
  });
  return mesh(new PlaneGeometry(WIDTH, DEPTH), boards, [0, 0, MIDDLE], {
    ...flat,
    rotation: [-Math.PI / 2, 0, 0],
  });
}

function createPlaster() {
  const rough = plaster(7);
  const tiles = { repeat: [2, 1] satisfies Vec2, mirror: true };
  return standard({
    color: '#6f7276',
    map: toTexture(rough, tiles),
    bumpMap: toTexture(rough, { ...tiles, color: false }),
    bumpScale: 1.6,
    roughness: 0.94,
  });
}

function createWindow(material: Material) {
  const { z, y, width, height: tall } = WINDOW;
  const near = -z - width / 2;
  const far = -z + width / 2;
  const low = y - tall / 2;
  const high = y + tall / 2;
  const face = outline([
    [-front, 0],
    [-back, 0],
    [-back, height],
    [-front, height],
  ]);
  face.holes.push(
    outline([
      [near, low],
      [near, high],
      [far, high],
      [far, low],
    ]),
  );
  const thick = new ExtrudeGeometry(face, { depth: 0.12, bevelEnabled: false });
  const uv = thick.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / DEPTH, uv.getY(i) / height);

  const slat = standard({ color: '#23262a', roughness: 0.6 });
  const slats = Array.from({ length: 17 }, (_, i) =>
    mesh(new BoxGeometry(0.003, 0.044, width - 0.02), slat, [
      left - 0.02,
      low + 0.04 + i * 0.061,
      z,
    ]),
  );
  const frame = [-1, 1].flatMap((side) => [
    mesh(new BoxGeometry(0.02, tall, 0.05), slat, [left + 0.005, y, z + (side * width) / 2]),
    mesh(new BoxGeometry(0.02, 0.05, width + 0.05), slat, [left + 0.005, y + (side * tall) / 2, z]),
  ]);
  const night = mesh(
    new PlaneGeometry(width + 0.3, tall + 0.3),
    new MeshBasicMaterial({ color: '#13263d' }),
    [left - 0.16, y, z],
    { ...flat, receive: false, rotation: [0, Math.PI / 2, 0] },
  );
  const wall = mesh(thick, material, [left - 0.12, 0, 0], { rotation: [0, Math.PI / 2, 0] });
  return { parts: [wall, ...slats, ...frame, night], slats };
}

function createSkirting() {
  const paint = standard({ color: '#2d2723', roughness: 0.55 });
  return [
    mesh(new BoxGeometry(WIDTH, 0.09, 0.016), paint, [0, 0.045, back + 0.008], flat),
    ...[left + 0.008, right - 0.008].map((x) =>
      mesh(new BoxGeometry(0.016, 0.09, DEPTH), paint, [x, 0.045, MIDDLE], flat),
    ),
  ];
}

/** Floor, ceiling and three walls. `openBlinds` takes 0 (nearly closed) to 1 (open). */
export default function createWalls() {
  const material = createPlaster();
  const { parts, slats } = createWindow(material);
  const group = new Group();
  group.add(
    createFloor(),
    mesh(new PlaneGeometry(WIDTH, height), material, [0, height / 2, back], flat),
    mesh(new PlaneGeometry(DEPTH, height), material, [right, height / 2, MIDDLE], {
      ...flat,
      rotation: [0, -Math.PI / 2, 0],
    }),
    mesh(new PlaneGeometry(WIDTH, DEPTH), standard({ color: '#3b3d40' }), [0, height, MIDDLE], {
      ...flat,
      rotation: [Math.PI / 2, 0, 0],
    }),
    ...parts,
    ...createSkirting(),
  );
  const openBlinds = (open: number) => {
    for (const { rotation } of slats) rotation.z = lerp(0.62, 0.98, open);
  };
  openBlinds(0);
  return { group, openBlinds };
}
