import { pick } from '../utils/formatting';

const GLYPHS = [...'QKVRAG'];

type Cell = readonly [x: number, y: number];
export type Way = 'up' | 'down' | 'left' | 'right';

interface Token {
  at: Cell;
  glyph: string;
}

export interface Game {
  columns: number;
  rows: number;
  body: readonly [head: Cell, ...tail: Cell[]];
  way: Way;
  turns: readonly Way[];
  token: Token | null;
  score: number;
  over: boolean;
}

const WAYS: Record<Way, Cell> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const same = ([ax, ay]: Cell, [bx, by]: Cell) => ax === bx && ay === by;

type Field = Pick<Game, 'columns' | 'rows' | 'body'>;

const isInside = ({ columns, rows }: Field, [x, y]: Cell) =>
  x >= 0 && y >= 0 && x < columns && y < rows;

function placeToken(game: Field, random: () => number): Token | null {
  const free: Cell[] = [];
  for (let x = 0; x < game.columns; x++) {
    for (let y = 0; y < game.rows; y++)
      if (!game.body.some((cell) => same(cell, [x, y]))) free.push([x, y]);
  }
  if (!free.length) return null;
  return { at: pick(free, random), glyph: pick(GLYPHS, random) };
}

export function createGame(columns: number, rows: number, random = Math.random): Game {
  const y = Math.floor(rows / 2);
  const body: Game['body'] = [
    [4, y],
    [3, y],
    [2, y],
  ];
  const token = placeToken({ columns, rows, body }, random);
  return { columns, rows, body, way: 'right', turns: [], token, score: 0, over: false };
}

/** Remembers up to two turns, so a quick up-then-left between two steps is not lost. */
export function turn(game: Game, way: Way): Game {
  const last = game.turns.at(-1) ?? game.way;
  const [ax, ay] = WAYS[last];
  const [bx, by] = WAYS[way];
  if (game.turns.length > 1 || way === last || (ax === -bx && ay === -by)) return game;
  return { ...game, turns: [...game.turns, way] };
}

export function step(game: Game, random = Math.random): Game {
  if (game.over) return game;
  const [way = game.way, ...turns] = game.turns;
  const [dx, dy] = WAYS[way];
  const [[x, y]] = game.body;
  const head: Cell = [x + dx, y + dy];
  const eats = game.token !== null && same(head, game.token.at);
  const tail = eats ? game.body : game.body.slice(0, -1);
  if (!isInside(game, head) || tail.some((cell) => same(cell, head)))
    return { ...game, way, turns, over: true };

  const next: Game = {
    ...game,
    way,
    turns,
    body: [head, ...tail],
    score: game.score + (eats ? 1 : 0),
  };
  if (!eats) return next;
  const token = placeToken(next, random);
  return { ...next, token, over: !token };
}
