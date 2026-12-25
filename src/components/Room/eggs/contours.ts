import type { Vec2 } from '../scene/shapes';
import { canvas2d, createRandom, type Random } from '../scene/textures';

const WIDTH = 420;
const HEIGHT = 560;
const CELL = 5;
const COLUMNS = WIDTH / CELL;
const ROWS = HEIGHT / CELL;
const CORNERS: Vec2[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

interface Peak {
  x: number;
  y: number;
  h: number;
  r: number;
}

interface Wave {
  a: number;
  b: number;
  phase: number;
  h: number;
}

type Grid = number[][];

function createMountain(random: Random) {
  const peaks = [
    { x: 0.56, y: 0.36, h: 1, r: 0.23 },
    { x: 0.3, y: 0.6, h: 0.66, r: 0.19 },
    { x: 0.78, y: 0.74, h: 0.5, r: 0.17 },
  ];
  const waves = Array.from({ length: 6 }, () => ({
    a: random() * 9 + 3,
    b: random() * 9 + 3,
    phase: random() * 6.28,
    h: 0.018 + random() * 0.02,
  }));
  const peak = (u: number, v: number, { x, y, h, r }: Peak) =>
    h * Math.exp(-((u - x) ** 2 + ((v - y) * 1.15) ** 2) / (2 * r * r));
  const wave = (u: number, v: number, { a, b, phase, h }: Wave) =>
    h * Math.sin(u * a * 2 + v * b * 2 + phase);
  return (u: number, v: number) =>
    peaks.reduce((sum, one) => sum + peak(u, v, one), 0) +
    waves.reduce((sum, one) => sum + wave(u, v, one), 0);
}

function crossings(ground: Grid, column: number, row: number, height: number): Vec2[] {
  const corners = CORNERS.map(([x, y]) => ({
    x: (column + x) * CELL,
    y: (row + y) * CELL,
    above: (ground[column + x]?.[row + y] ?? 0) - height,
  }));
  return corners.flatMap((a, n): Vec2[] => {
    const b = corners[(n + 1) % corners.length] ?? a;
    if (a.above > 0 === b.above > 0) return [];
    const t = a.above / (a.above - b.above);
    return [[a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]];
  });
}

function drawLine(g: CanvasRenderingContext2D, ground: Grid, height: number) {
  g.beginPath();
  for (let column = 0; column < COLUMNS; column++) {
    for (let row = 0; row < ROWS; row++) {
      const points = crossings(ground, column, row, height);
      points.forEach((point, n) => (n % 2 ? g.lineTo(...point) : g.moveTo(...point)));
    }
  }
  g.stroke();
}

function findSummit(ground: Grid) {
  let summit: Vec2 = [0, 0];
  let highest = -Infinity;
  ground.forEach((column, i) =>
    column.forEach((height, j) => {
      if (height <= highest) return;
      highest = height;
      summit = [i / COLUMNS, j / ROWS];
    }),
  );
  return summit;
}

function markSummit(g: CanvasRenderingContext2D, [u, v]: Vec2) {
  const [x, y] = [u * WIDTH, v * HEIGHT];
  g.fillStyle = '#a5321f';
  g.beginPath();
  g.moveTo(x, y - 9);
  g.lineTo(x + 8, y + 6);
  g.lineTo(x - 8, y + 6);
  g.fill();
}

/** Draws a contour map and returns its highest point, in fractions of the sheet. */
export default function drawContours(seed: number) {
  const heightAt = createMountain(createRandom(seed));
  const ground = Array.from({ length: COLUMNS + 1 }, (_, i) =>
    Array.from({ length: ROWS + 1 }, (__, j) => heightAt(i / COLUMNS, j / ROWS)),
  );
  const g = canvas2d(WIDTH, HEIGHT);
  g.fillStyle = '#cfc6b0';
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.lineCap = 'round';
  for (let level = 1; level < 22; level++) {
    const main = level % 5 === 0;
    g.strokeStyle = main ? '#5a3b22' : 'rgb(110 80 52 / .62)';
    g.lineWidth = main ? 2 : 1;
    drawLine(g, ground, level * 0.055);
  }
  const summit = findSummit(ground);
  markSummit(g, summit);
  return { g, summit };
}
