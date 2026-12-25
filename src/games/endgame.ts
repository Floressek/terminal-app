/** Capitals are white. */
export type Piece = 'K' | 'P' | 'k' | 'p';

interface Move {
  piece: Piece;
  to: string;
  text: string;
  remark?: string;
}

export interface Endgame {
  source: string;
  start: Record<Piece, string>;
  moves: Move[];
}

/** The position on the board in the room and behind `chess`: White to move and draw. */
export const ENDGAME: Endgame = {
  source: 'Richard Réti, 1921',
  start: { K: 'h8', P: 'c6', k: 'a6', p: 'h5' },
  moves: [
    { piece: 'K', to: 'g7', text: 'Kg7' },
    { piece: 'p', to: 'h4', text: 'h4' },
    { piece: 'K', to: 'f6', text: 'Kf6' },
    { piece: 'k', to: 'b6', text: 'Kb6' },
    { piece: 'K', to: 'e5', text: 'Ke5', remark: 'chasing both pawns at once' },
    { piece: 'p', to: 'h3', text: 'h3' },
    { piece: 'K', to: 'd6', text: 'Kd6' },
    { piece: 'p', to: 'h2', text: 'h2' },
    { piece: 'P', to: 'c7', text: 'c7' },
    { piece: 'p', to: 'h1', text: 'h1=Q' },
    { piece: 'P', to: 'c8', text: 'c8=Q' },
  ],
};

/** "3. Ke5, chasing both pawns at once" or, with the answer of Black, "3. Ke5 h3". */
export function caption({ moves }: Endgame, n: number) {
  const move = moves[n];
  if (!move) throw new RangeError(`There is no move ${n}`);
  const turn = `${Math.floor(n / 2) + 1}.`;
  if (n % 2) return `${turn} ${moves[n - 1]?.text} ${move.text}`;
  return move.remark ? `${turn} ${move.text}, ${move.remark}` : `${turn} ${move.text}`;
}

export function solution(endgame: Endgame) {
  const last = endgame.moves.length - 1;
  const turns = endgame.moves.flatMap((_, n) => (n % 2 || n === last ? [caption(endgame, n)] : []));
  return `${turns.join('  ')}, draw.`;
}

export function diagram({ start }: Endgame) {
  const files = [...'abcdefgh'];
  const pieces = new Map(Object.entries(start).map(([piece, at]) => [at, piece]));
  const ranks = [8, 7, 6, 5, 4, 3, 2, 1].map((rank) =>
    [`  ${rank}`, ...files.map((file) => pieces.get(`${file}${rank}`) ?? '.')].join('  '),
  );
  return [...ranks, `     ${files.join('  ')}`].join('\n');
}
