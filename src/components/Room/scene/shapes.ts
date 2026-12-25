import {
  Box3,
  BufferGeometry,
  CatmullRomCurve3,
  CustomBlending,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  OneFactor,
  Shape,
  SrcAlphaFactor,
  TubeGeometry,
  Vector2,
  Vector3,
  ZeroFactor,
  type Material,
  type MeshStandardMaterialParameters,
  type SpotLight,
} from 'three';

export type Vec2 = [x: number, y: number];
export type Vec3 = [x: number, y: number, z: number];

/** A rounded rectangle around the z axis. `sharp` ones get a crisp edge, the others are smooth. */
interface Ring {
  w: number;
  h: number;
  r: number;
  x?: number;
  y?: number;
  z: number;
  sharp?: boolean;
}

const CORNER = 6;
const QUARTERS: Vec2[] = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
];

export function loft(rings: Ring[]) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const count = (CORNER + 1) * 4;
  const addRing = ({ w, h, r, x = 0, y = 0, z }: Ring, along: number) => {
    const start = positions.length / 3;
    QUARTERS.forEach(([sx, sy], quarter) => {
      for (let i = 0; i <= CORNER; i++) {
        const angle = ((quarter + i / CORNER) * Math.PI) / 2;
        positions.push(
          x + sx * (w / 2 - r) + Math.cos(angle) * r,
          y + sy * (h / 2 - r) + Math.sin(angle) * r,
          z,
        );
        uvs.push((quarter + i / CORNER) / 4, along);
      }
    });
    return start;
  };

  let previous: number | null = null;
  for (const [n, ring] of rings.entries()) {
    const along = n / (rings.length - 1);
    const current = addRing(ring, along);
    if (previous !== null) {
      for (let i = 0; i < count; i++) {
        const next = (i + 1) % count;
        index.push(
          previous + i,
          previous + next,
          current + i,
          previous + next,
          current + next,
          current + i,
        );
      }
    }
    previous = ring.sharp ? addRing(ring, along) : current;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export const point = (z: number, y = 0): Ring => ({ w: 0.002, h: 0.002, r: 0.001, y, z });

interface MeshOptions {
  cast?: boolean;
  receive?: boolean;
  rotation?: Vec3;
}

export function mesh<Kind extends Material>(
  geometry: BufferGeometry,
  material: Kind,
  position: Vec3 = [0, 0, 0],
  { cast = true, receive = true, rotation }: MeshOptions = {},
) {
  const object = new Mesh(geometry, material);
  object.position.set(...position);
  if (rotation) object.rotation.set(...rotation);
  object.castShadow = cast;
  object.receiveShadow = receive;
  return object;
}

export function cable(points: Vec3[], radius: number, material: Material, segments = 60) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  return mesh(new TubeGeometry(curve, segments, radius, 7), material);
}

const flat = (points: Vec2[]) => points.map(([x, y]) => new Vector2(x, y));
export const outline = (points: Vec2[]) => new Shape(flat(points));
export const lathe = (points: Vec2[], segments: number) =>
  new LatheGeometry(flat(points), segments);

export const standard = (options: MeshStandardMaterialParameters) =>
  new MeshStandardMaterial({ roughness: 0.8, ...options });

export const black = standard({ color: '#000' });

/** A figure of which only the shadow is seen. `half` is its right side, from top to bottom. */
export function silhouette(half: Vec2[]) {
  const left = half
    .slice(1)
    .reverse()
    .map(([x, y]): Vec2 => [-x, y]);
  const shape = outline([...half, ...left]);
  return mesh(new ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false }), black, undefined, {
    receive: false,
  });
}

export const around = (center: Vec3, size: Vec3) =>
  new Box3().setFromCenterAndSize(new Vector3(...center), new Vector3(...size));

/** For haze, dust, steam and chalk: adds light and leaves the alpha of the picture alone. */
export const additive = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: SrcAlphaFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
};

interface ShadowOptions {
  size: number;
  near: number;
  far: number;
  bias: number;
  normalBias: number;
  radius: number;
}

/** Soft shadows, drawn once and then only when `light.shadow.needsUpdate` says so. */
export function castShadow(
  light: SpotLight,
  { size, near, far, bias, normalBias, radius }: ShadowOptions,
) {
  const { shadow } = light;
  light.castShadow = true;
  shadow.mapSize.setScalar(size);
  Object.assign(shadow, { bias, normalBias, radius, autoUpdate: false, needsUpdate: true });
  Object.assign(shadow.camera, { near, far });
}
