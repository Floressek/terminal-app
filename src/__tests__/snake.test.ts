import { expect, test } from 'vitest';
import { createGame, step, turn, type Game } from '../games/snake';

const zero = () => 0;
const run = (game: Game, steps: number) => {
  let now = game;
  for (let i = 0; i < steps; i++) now = step(now, zero);
  return now;
};

test('moves on and dies at the wall', () => {
  const game: Game = { ...createGame(8, 5, zero), token: null };
  expect(step(game).body[0]).toEqual([5, 2]);
  expect(run(game, 3).over).toBe(false);
  expect(run(game, 4).over).toBe(true);
});

test('grows by one and scores when it eats', () => {
  const game: Game = { ...createGame(8, 5, zero), token: { at: [5, 2], glyph: 'Q' } };
  const next = step(game, zero);
  expect(next.score).toBe(1);
  expect(next.body).toHaveLength(4);
  expect(next.body).not.toContainEqual(next.token?.at);
});

test('cannot turn back on itself, and keeps two quick turns in order', () => {
  const game: Game = { ...createGame(8, 5, zero), token: null };
  expect(turn(game, 'left')).toBe(game);
  const next = run(turn(turn(game, 'up'), 'left'), 2);
  expect(next.body[0]).toEqual([3, 1]);
  expect(next.over).toBe(false);
});
