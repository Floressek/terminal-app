import type { Game } from '../../games/snake';
import { context2d } from '../../utils/canvas';

const CELL = 22;

/** Makes the canvas as large as whole cells allow and returns how many there are. */
export function fit(canvas: HTMLCanvasElement) {
  const { clientWidth, clientHeight } = canvas.parentElement ?? canvas;
  const columns = Math.max(10, Math.floor(clientWidth / CELL));
  const rows = Math.max(8, Math.floor(clientHeight / CELL));
  const [width, height] = [columns * CELL, rows * CELL];
  const scale = window.devicePixelRatio || 1;
  Object.assign(canvas, { width: width * scale, height: height * scale });
  Object.assign(canvas.style, { width: `${width}px`, height: `${height}px` });
  context2d(canvas).setTransform(scale, 0, 0, scale, 0, 0);
  return { columns, rows };
}

export default function draw(canvas: HTMLCanvasElement, { columns, rows, body, token }: Game) {
  const g = context2d(canvas);
  const { color } = getComputedStyle(canvas);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = g.strokeStyle = color;
  body.forEach(([x, y], i) => {
    g.globalAlpha = i ? 0.85 - 0.45 * (i / body.length) : 1;
    g.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
  });
  if (token) {
    const [x, y] = token.at;
    g.globalAlpha = 1;
    g.font = `${CELL * 1.25}px 'VT323', monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(token.glyph, (x + 0.5) * CELL, (y + 0.56) * CELL);
  }
  g.globalAlpha = 0.4;
  g.strokeRect(0.5, 0.5, columns * CELL - 1, rows * CELL - 1);
  g.globalAlpha = 1;
}
