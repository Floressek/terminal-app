import { expect, test } from 'vitest';
import { caption, diagram, ENDGAME, solution } from '../games/endgame';

test('one line of moves gives the captions, the solution and the diagram', () => {
  expect(caption(ENDGAME, 4)).toBe('3. Ke5, chasing both pawns at once');
  expect(caption(ENDGAME, 9)).toBe('5. c7 h1=Q');
  expect(solution(ENDGAME)).toBe(
    '1. Kg7 h4  2. Kf6 Kb6  3. Ke5 h3  4. Kd6 h2  5. c7 h1=Q  6. c8=Q, draw.',
  );
  const [eighth, , sixth] = diagram(ENDGAME).split('\n');
  expect(eighth).toBe('  8  .  .  .  .  .  .  .  K');
  expect(sixth).toBe('  6  k  .  P  .  .  .  .  .');
});
