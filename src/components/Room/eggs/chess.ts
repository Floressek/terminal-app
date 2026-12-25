import {
  BoxGeometry,
  Group,
  MathUtils,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { caption, ENDGAME, type Piece } from '../../../games/endgame';
import { DESK_TOP } from '../scene/layout';
import { around, lathe, mesh, standard, type Vec2 } from '../scene/shapes';
import { canvas2d, createRandom, drawGrain, toTexture } from '../scene/textures';
import type { Egg, Say, Tools } from './egg';

const { start: START, moves: MOVES, source: SOURCE } = ENDGAME;
const LETTERS = Object.keys(START) as Piece[];
const PAUSE = 1.05;
const GLIDE = 0.6;
const SIZE = 0.3;
const CELL = SIZE / 8;
const TOP = 0.0165;

const at = (square: string) =>
  new Vector3(
    (square.charCodeAt(0) - 97 - 3.5) * CELL,
    TOP,
    (4.5 - Number(square.charAt(1))) * CELL,
  );

function board() {
  const random = createRandom(2);
  const size = 512;
  const g = canvas2d(size, size);
  const cell = size / 8;
  for (let file = 0; file < 8; file++) {
    for (let rank = 0; rank < 8; rank++) {
      const light = (file + rank) % 2 === 1;
      const x = file * cell;
      const y = (7 - rank) * cell;
      g.fillStyle = light ? '#b18a5c' : '#3a2214';
      g.fillRect(x, y, cell, cell);
      drawGrain(g, random, {
        x,
        y,
        width: cell,
        height: cell,
        count: 12,
        dark: '#1a0d06',
        light: '#d9b585',
      });
    }
  }
  return g;
}

const BASE: Vec2[] = [
  [0, 0],
  [0.0135, 0],
  [0.0138, 0.003],
  [0.0125, 0.0055],
  [0.0128, 0.0075],
  [0.0085, 0.0105],
];
const PAWN: Vec2[] = [
  ...BASE,
  [0.0052, 0.019],
  [0.0046, 0.0245],
  [0.0088, 0.0265],
  [0.0052, 0.0285],
  [0.0078, 0.0325],
  [0.0086, 0.0365],
  [0.0074, 0.0405],
  [0.0042, 0.0435],
  [0, 0.0445],
];
const KING: Vec2[] = [
  ...BASE,
  [0.0068, 0.02],
  [0.0054, 0.038],
  [0.0056, 0.048],
  [0.0112, 0.0505],
  [0.0062, 0.053],
  [0.0068, 0.056],
  [0.0108, 0.0695],
  [0.0096, 0.0725],
  [0.003, 0.0755],
  [0, 0.076],
];
const QUEEN: Vec2[] = [
  ...BASE,
  [0.0066, 0.02],
  [0.0052, 0.036],
  [0.0054, 0.045],
  [0.0106, 0.0475],
  [0.006, 0.05],
  [0.0066, 0.053],
  [0.0112, 0.066],
  [0.0084, 0.0655],
  [0.003, 0.0675],
  [0, 0.068],
];

interface Man {
  object: Group;
  body: Group;
  crowned?: Group;
}

function createKing(material: Material): Man {
  const body = new Group();
  body.add(
    mesh(lathe(KING, 28), material),
    mesh(new BoxGeometry(0.0028, 0.0125, 0.0028), material, [0, 0.081, 0]),
    mesh(new BoxGeometry(0.0095, 0.0028, 0.0028), material, [0, 0.0815, 0]),
  );
  body.scale.setScalar(1.28);
  const object = new Group();
  object.add(body);
  return { object, body };
}

function createPawn(material: Material): Man {
  const body = new Group();
  body.add(mesh(lathe(PAWN, 28), material));
  body.scale.setScalar(1.2);
  const crowned = new Group();
  crowned.add(
    mesh(lathe(QUEEN, 28), material),
    mesh(new SphereGeometry(0.0034, 12, 10), material, [0, 0.0705, 0]),
  );
  crowned.scale.setScalar(1.25);
  const object = new Group();
  object.add(body, crowned);
  return { object, body, crowned };
}

function createPieces(): Record<Piece, Man> {
  const white = standard({ color: '#d9c7a0', roughness: 0.34 });
  const black = standard({ color: '#25130b', roughness: 0.3 });
  return { K: createKing(white), P: createPawn(white), k: createKing(black), p: createPawn(black) };
}

export default function createChess({ sound }: Tools): Egg {
  const object = new Group();
  object.position.set(0.56, DESK_TOP, -0.8);
  object.rotation.y = -0.16;
  object.add(
    mesh(
      new RoundedBoxGeometry(SIZE + 0.03, 0.016, SIZE + 0.03, 3, 0.004),
      standard({ color: '#2a170c', roughness: 0.4 }),
      [0, 0.008, 0],
    ),
  );
  object.add(
    mesh(
      new PlaneGeometry(SIZE, SIZE),
      standard({ map: toTexture(board()), roughness: 0.32 }),
      [0, TOP, 0],
      { cast: false, rotation: [-Math.PI / 2, 0, 0] },
    ),
  );
  const pieces = createPieces();
  const men = Object.values(pieces).map(({ object: man }) => man);
  object.add(...men);

  let clock: number | null = null;
  let told = -1;
  let speak: Say = () => {};

  const place = (time: number) => {
    for (const letter of LETTERS) {
      const { object: man, body, crowned } = pieces[letter];
      let square = START[letter];
      let promoted = false;
      man.position.copy(at(square));
      for (const [n, { piece, to }] of MOVES.entries()) {
        const t = MathUtils.clamp((time - n * PAUSE) / GLIDE, 0, 1);
        if (piece !== letter || t === 0) continue;
        man.position.lerpVectors(at(square), at(to), MathUtils.smoothstep(t, 0, 1));
        man.position.y += Math.sin(t * Math.PI) * 0.028;
        square = to;
        promoted = t === 1 && /[18]$/.test(to);
      }
      if (!crowned) continue;
      crowned.visible = promoted;
      body.visible = !promoted;
    }
  };
  place(0);

  return {
    id: 'chess',
    label: 'White to move',
    object,
    box: around([0.56, 0.8, -0.8], [0.38, 0.16, 0.38]),
    view: { from: [0.42, 1.22, -0.32], at: [0.56, 0.76, -0.81] },
    use(say) {
      speak = say;
      clock = 0;
      told = -1;
    },
    leave() {
      clock = null;
      place(0);
    },
    update(dt, { party, time }) {
      if (clock !== null) {
        clock += dt;
        place(clock);
        const move = Math.min(Math.floor(clock / PAUSE), MOVES.length);
        if (move !== told) {
          told = move;
          if (move) sound.knock();
          speak(move < MOVES.length ? caption(ENDGAME, move) : `Draw. ${SOURCE}.`);
        }
      } else if (party) {
        men.forEach((man, i) => {
          man.position.y = TOP + Math.abs(Math.sin(time * 7 + i * 0.8)) * 0.03;
        });
      } else if (pieces.K.object.position.y !== TOP) {
        place(0);
      }
    },
  };
}
