import {
  Color,
  DoubleSide,
  MeshStandardMaterial,
  Vector2,
  type Material,
  type Matrix4,
} from 'three';
import { SCREEN } from '../scene/layout';
import { canvas2d, createRandom, toTexture, type Random } from '../scene/textures';

const WIDTH = 256;
const HEIGHT = 1024;
const JOINTS = [0.25, 0.5, 0.75];

type Canvas = CanvasRenderingContext2D;

function drawBlotches(g: Canvas, random: Random) {
  for (let i = 0; i < 260; i++) {
    const [x, y, r] = [random() * WIDTH, random() * HEIGHT, 6 + random() * 34];
    const blotch = g.createRadialGradient(x, y, 0, x, y, r);
    blotch.addColorStop(0, random() < 0.62 ? 'rgb(52 38 40 / .16)' : 'rgb(196 188 166 / .1)');
    blotch.addColorStop(1, 'rgb(0 0 0 / 0)');
    g.fillStyle = blotch;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function drawCreases(g: Canvas, bump: Canvas, random: Random) {
  const crease = (y: number, half: number, sag: number, strong: number) => {
    const middle = WIDTH * (0.5 + (random() - 0.5) * 0.12);
    for (const { target, alpha } of [
      { target: g, alpha: 0.3 * strong },
      { target: bump, alpha: 0.8 * strong },
    ]) {
      target.strokeStyle = `rgb(24 15 14 / ${alpha})`;
      target.lineWidth = 0.8 + random() * 1.6;
      target.beginPath();
      target.moveTo(middle - half, y + sag);
      target.quadraticCurveTo(middle, y - sag, middle + half, y + sag * (0.5 + random()));
      target.stroke();
    }
  };
  for (const joint of JOINTS)
    for (let i = 0; i < 15; i++) {
      const off = (random() - 0.5) * 2;
      const half = WIDTH * (0.2 - 0.11 * Math.abs(off)) * (0.7 + random() * 0.6);
      crease(joint * HEIGHT + off * 34, half, -off * 11, 1 - 0.5 * Math.abs(off));
    }
  for (let i = 0; i < 80; i++)
    crease(random() * HEIGHT, WIDTH * (0.1 + random() * 0.3), (random() - 0.5) * 8, 0.24);
}

function drawTendons(bump: Canvas, random: Random) {
  bump.strokeStyle = 'rgb(255 255 255 / .16)';
  for (let i = 0; i < 26; i++) {
    const x = WIDTH * (0.3 + random() * 0.4);
    const y = random() * HEIGHT * 0.7;
    const sway = () => x + 24 * (random() - 0.5);
    bump.lineWidth = 3 + random() * 5;
    bump.beginPath();
    bump.moveTo(x, y);
    bump.bezierCurveTo(sway(), y + 60, sway(), y + 120, x, y + 190);
    bump.stroke();
  }
}

function drawSkin() {
  const random = createRandom(66);
  const g = canvas2d(WIDTH, HEIGHT);
  const bump = canvas2d(WIDTH, HEIGHT);
  const tone = g.createLinearGradient(0, 0, 0, HEIGHT);
  tone.addColorStop(0, '#a39c8f');
  tone.addColorStop(0.5, '#9c9386');
  tone.addColorStop(0.76, '#7d7067');
  tone.addColorStop(0.92, '#4a3b33');
  tone.addColorStop(1, '#2a1f1b');
  g.fillStyle = tone;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, WIDTH, HEIGHT);
  drawBlotches(g, random);
  drawCreases(g, bump, random);
  drawTendons(bump, random);
  return { color: g, bump };
}

/** Light of the screen on the skin: the glass is too large and close for a lamp of the scene. */
const GLASS_LIGHT = /* glsl */ `
  vec3 nearest = vec3(clamp(vOnGlass.xy, -uGlassSize, uGlassSize), 0.0);
  vec3 toGlass = nearest * 0.86 - vOnGlass;
  float away = length(toGlass);
  vec3 way = normalize((viewMatrix * uGlass * vec4(toGlass, 0.0)).xyz);
  float wrap = max(0.0, (dot(normal, way) + 0.42) / 1.42);
  totalEmissiveRadiance += diffuseColor.rgb * uGlassLight * wrap * wrap / (1.0 + away * away * 600.0);
`;
/** Keeps the lamp of the tube, which hangs between the hands, from burning them out. */
const SHOULDER = /* glsl */ `
  reflectedLight.directDiffuse /= 1.0 + 3.0 * reflectedLight.directDiffuse;
  reflectedLight.directSpecular /= 1.0 + 3.0 * reflectedLight.directSpecular;
`;

function lightByGlass(material: MeshStandardMaterial, glass: Matrix4, light: Color) {
  const uniforms = {
    uGlass: { value: glass },
    uGlassSize: { value: new Vector2(SCREEN.width / 2, SCREEN.height / 2) },
    uGlassLight: { value: light },
    uToGlass: { value: glass.clone().invert() },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform mat4 uToGlass;\nvarying vec3 vOnGlass;',
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvOnGlass = (uToGlass * modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform mat4 uGlass;\nuniform vec2 uGlassSize;\nuniform vec3 uGlassLight;\nvarying vec3 vOnGlass;',
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${GLASS_LIGHT}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${SHOULDER}`);
  };
  return material;
}

/** Materials for skin and nails. `glass` is the world matrix of the monitor. */
export default function createFlesh(glass: Matrix4) {
  const { color, bump } = drawSkin();
  const light = new Color();
  const skin = new MeshStandardMaterial({
    map: toTexture(color),
    bumpMap: toTexture(bump, { color: false }),
    bumpScale: 1.1,
    roughness: 0.6,
  });
  const nail = new MeshStandardMaterial({ color: '#1d1512', roughness: 0.28, side: DoubleSide });
  return {
    skin: lightByGlass(skin, glass, light),
    nail: lightByGlass(nail, glass, light),
    light,
  };
}

export interface Flesh {
  skin: Material;
  nail: Material;
}
