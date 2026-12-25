import { CanvasTexture, MirroredRepeatWrapping, RepeatWrapping, SRGBColorSpace } from 'three';
import { context2d } from '../../../utils/canvas';
import type { Vec2 } from './shapes';

export type Random = () => number;
type Canvas = CanvasRenderingContext2D;

/** The same numbers for the same seed, so the room looks the same on every visit. */
export function createRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas2d(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return context2d(canvas);
}

interface TextureOptions {
  color?: boolean;
  repeat?: Vec2;
  mirror?: boolean;
}

export function toTexture(
  g: Canvas,
  { color = true, repeat, mirror = false }: TextureOptions = {},
) {
  const texture = new CanvasTexture(g.canvas);
  if (color) texture.colorSpace = SRGBColorSpace;
  if (repeat) {
    texture.wrapS = texture.wrapT = mirror ? MirroredRepeatWrapping : RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  texture.anisotropy = 8;
  return texture;
}

interface NoiseOptions {
  columns: number;
  rows: number;
  octaves: number;
  strength: number;
}

function drawNoise(g: Canvas, random: Random, { columns, rows, octaves, strength }: NoiseOptions) {
  const { width, height } = g.canvas;
  for (let octave = 0; octave < octaves; octave++) {
    const w = Math.max(2, Math.round(columns * 2 ** octave));
    const h = Math.max(2, Math.round(rows * 2 ** octave));
    const small = canvas2d(w, h);
    const image = small.createImageData(w, h);
    for (let i = 0; i < image.data.length; i += 4) {
      image.data[i] = image.data[i + 1] = image.data[i + 2] = random() < 0.5 ? 0 : 255;
      image.data[i + 3] = random() * strength * 0.72 ** octave * 255;
    }
    small.putImageData(image, 0, 0);
    g.drawImage(small.canvas, 0, 0, width, height);
  }
}

interface GrainOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  count: number;
  dark: string;
  light: string;
  vertical?: boolean;
}

export function drawGrain(
  g: Canvas,
  random: Random,
  { x, y, width, height, count, dark, light, vertical }: GrainOptions,
) {
  g.save();
  g.beginPath();
  g.rect(x, y, width, height);
  g.clip();
  g.translate(x, y);
  if (vertical) g.transform(0, 1, 1, 0, 0, 0);
  const length = vertical ? height : width;
  const across = vertical ? width : height;
  for (let i = 0; i < count; i++) {
    const at = random() * across;
    const sway = across * 0.05 * random();
    const phase = random() * 6.28;
    g.beginPath();
    for (let s = 0; s <= 12; s++) {
      const d = (s / 12) * length;
      g.lineTo(
        d,
        at + Math.sin(phase + s * 0.55) * sway + Math.sin(phase * 3 + s * 1.7) * sway * 0.3,
      );
    }
    g.strokeStyle = random() < 0.68 ? dark : light;
    g.globalAlpha = 0.05 + random() * 0.2;
    g.lineWidth = 0.6 + random() * random() * 4;
    g.stroke();
  }
  g.restore();
}

export function wood(
  seed: number,
  {
    width = 1024,
    height = 512,
    base = '#5b3d26',
    dark = '#1e1008',
    light = '#a9774a',
    count = 260,
  } = {},
) {
  const random = createRandom(seed);
  const g = canvas2d(width, height);
  g.fillStyle = base;
  g.fillRect(0, 0, width, height);
  drawNoise(g, random, { columns: 3, rows: 10, octaves: 3, strength: 0.16 });
  drawGrain(g, random, { x: 0, y: 0, width, height, count, dark, light });
  return g;
}

export function planks(seed: number) {
  const random = createRandom(seed);
  const size = 1024;
  const g = canvas2d(size, size);
  const bump = canvas2d(size, size);
  bump.fillStyle = '#b0b0b0';
  bump.fillRect(0, 0, size, size);
  const count = 9;
  const plank = size / count;
  for (let i = 0; i < count; i++) {
    const x = i * plank;
    const joint = random() * size;
    [joint - size, joint].forEach((y) => {
      const tone = 34 + random() * 22;
      g.fillStyle = `rgb(${tone * 1.32} ${tone} ${tone * 0.76})`;
      g.fillRect(x, y, plank, size);
      drawGrain(g, random, {
        x,
        y,
        width: plank,
        height: size,
        count: 46,
        dark: '#0b0704',
        light: '#87664a',
        vertical: true,
      });
    });
    for (const { target, fill } of [
      { target: g, fill: 'rgb(4 3 2)' },
      { target: bump, fill: '#000' },
    ]) {
      target.fillStyle = fill;
      target.fillRect(x - 1.5, 0, 3, size);
      target.fillRect(x, joint - 1.5, plank, 3);
    }
  }
  drawNoise(bump, random, { columns: 24, rows: 8, octaves: 4, strength: 0.3 });
  return { color: g, bump };
}

export function plaster(seed: number) {
  const random = createRandom(seed);
  const g = canvas2d(512, 512);
  g.fillStyle = '#8f8d88';
  g.fillRect(0, 0, 512, 512);
  drawNoise(g, random, { columns: 3, rows: 3, octaves: 7, strength: 0.17 });
  return g;
}

export function speckle(seed: number, size = 256) {
  const random = createRandom(seed);
  const g = canvas2d(size, size);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, size, size);
  drawNoise(g, random, { columns: 40, rows: 40, octaves: 3, strength: 0.5 });
  return g;
}
