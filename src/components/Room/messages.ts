import horror from '../../data/horror';
import profile from '../../data/profile';
import type { Report } from './eggs/egg';
import type { DrawOptions } from './scene/screen';
import type Visit from './visit';

const SELF_TEST: [at: number, name: string, state: string][] = [
  [0.8, 'memory', '96 GB'],
  [1.0, 'retriever', 'ok'],
  [1.15, 'reranker', 'ok'],
];
const REPORTS_FROM = 1.35;
const REPORT_EVERY = 0.2;

const SCREEN: typeof horror.screen = {
  far: 'hello?',
  near: 'come closer',
  key: 'press any key',
  tap: 'tap to wake me',
  nudges: ['still there?', 'i can wait', 'go on, look around', 'it is warm in here'],
};
const NUDGE_EVERY = 14;
const NUDGE_FOR = 4;

const dotted = (name: string, state: string) => `${`${name} `.padEnd(14, '.')} ${state}`;

export function bootLines(clock: number, reports: readonly Report[]) {
  const end = REPORTS_FROM + reports.length * REPORT_EVERY + 0.1;
  const lines: [at: number, line: string][] = [
    [0.5, 'RAGx model 1'],
    ...SELF_TEST.map(([at, name, state]): [number, string] => [at, dotted(name, state)]),
    ...reports.map((report, i): [number, string] => [
      REPORTS_FROM + i * REPORT_EVERY,
      dotted(...report),
    ]),
    [end, `mounting /home/${profile.user}`],
  ];
  return lines.filter(([at]) => clock > at).map(([, line]) => line);
}

type Position = Pick<Visit, 'stage' | 'walked' | 'clock' | 'booting'>;

function idleLine({ stage, walked, clock }: Position, touch: boolean, haunted: boolean) {
  const { far, near, key, tap, nudges } = haunted ? horror.screen : SCREEN;
  if (stage !== 'desk') {
    if (walked > 0.62) return near;
    return walked > 0.3 ? far : '';
  }
  const turn = Math.floor(clock / NUDGE_EVERY);
  if (turn > 0 && clock % NUDGE_EVERY < NUDGE_FOR) return nudges[(turn - 1) % nudges.length] ?? '';
  return touch ? tap : key;
}

interface Now {
  visit: Position;
  snapshot: readonly string[] | null;
  reports: readonly Report[];
  status: string | null;
  touch: boolean;
  haunted: boolean;
  blink: boolean;
}

/** What the glass shows right now, as arguments for `Screen.draw`. */
export function screenText({
  visit,
  snapshot,
  reports,
  status,
  touch,
  haunted,
  blink,
}: Now): [lines: string[], options: DrawOptions] {
  if (visit.booting) return [bootLines(visit.clock, reports), { size: 62 }];
  if (visit.stage === 'sitting' || visit.stage === 'terminal') return [[], { cursor: false }];
  if (snapshot) return [[...snapshot, ''], { size: 40, cursor: blink }];
  return [[status ?? idleLine(visit, touch, haunted)], { size: 118, cursor: blink, center: true }];
}
