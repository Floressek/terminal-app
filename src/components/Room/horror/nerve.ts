import { MathUtils } from 'three';
import type { Vec2 } from '../scene/shapes';
import type { Stage } from '../visit';
import { AWAY, COVERING, HOLDING, PEEKING } from './grip';

const { smoothstep } = MathUtils;

/** What the hands react to. `walked` is 0 at the door and 1 at the desk, `still` is in seconds. */
export interface Moment {
  stage: Stage;
  walked: number;
  still: number;
  dark: boolean;
  onPhone: boolean;
  calm: boolean;
}

/** `patience` is how many seconds of stillness it takes to come closer, and to be there. */
export interface Habit {
  patience: Vec2;
  late?: boolean;
}

const READING = 2.6;

export const isSeated = (stage: Stage) => stage === 'sitting' || stage === 'terminal';

/** How far a hand dares to reach, as a stance from grip.ts. */
export function nerve(moment: Moment, { patience, late }: Habit) {
  const { stage, walked, still, dark, onPhone, calm } = moment;
  if (onPhone && stage === 'sitting') return AWAY;
  if (calm) return late ? AWAY : HOLDING;
  if (dark && isSeated(stage)) return COVERING;
  const closer = smoothstep(stage === 'terminal' ? still / READING : still, ...patience);
  if (late) return COVERING * closer;
  if (stage === 'leaving' || (stage === 'walk' && walked < 0.5)) return COVERING;
  if (onPhone) return PEEKING + smoothstep(still, 1.5, 6) + closer;
  return HOLDING + closer;
}
