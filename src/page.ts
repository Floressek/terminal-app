import type { RoomEvent } from './components/Room/engine';
import type { Glass } from './components/Room/seat';
import type { Stage } from './components/Room/visit';
import type { FindId } from './data/eggs';

/**
 * State of the page. The room reports events and `reducePage` applies them; `glass` is null when
 * the monitor fills the window.
 */
export interface Page {
  stage: Stage | 'loading';
  glass: Glass | null;
  hasRoom: boolean;
  moved: boolean;
  awake: boolean;
  skipping: boolean;
  hover: string | null;
  looking: boolean;
  caption: string | null;
  found: readonly FindId[];
  command: string | null;
}

export type PageEvent =
  | RoomEvent
  | { type: 'no-room' }
  | { type: 'move' }
  | { type: 'skip' }
  | { type: 'hover'; label: string | null }
  | { type: 'ran' };

export const initialPage: Page = {
  stage: 'loading',
  glass: null,
  hasRoom: true,
  moved: false,
  awake: false,
  skipping: false,
  hover: null,
  looking: false,
  caption: null,
  found: [],
  command: null,
};

export const canWalk = (stage: Page['stage']) => stage === 'walk' || stage === 'loading';

function enter(page: Page, stage: Stage, glass: Glass | null): Partial<Page> {
  const awake = page.awake || stage === 'sitting' || stage === 'terminal';
  const hover = stage === page.stage ? page.hover : null;
  return { stage, glass, awake, hover, moved: page.moved || awake };
}

function change(page: Page, event: PageEvent): Partial<Page> {
  switch (event.type) {
    case 'stage':
      return enter(page, event.stage, event.glass);
    case 'no-room':
      return { ...enter(page, 'terminal', null), hasRoom: false };
    case 'move':
      return { moved: true };
    case 'skip':
      return { moved: true, skipping: true };
    case 'hover':
      return { hover: event.label };
    case 'look':
      return { looking: event.looking };
    case 'caption':
      return { caption: event.text };
    case 'found':
      return page.found.includes(event.id) ? {} : { found: [...page.found, event.id] };
    case 'run':
      return { command: event.command };
    case 'ran':
      return { command: null };
  }
}

/** Returns the same object when nothing changed, so React can skip the render. */
export function reducePage(page: Page, event: PageEvent): Page {
  const next = { ...page, ...change(page, event) };
  const changed = (Object.keys(next) as (keyof Page)[]).some((key) => next[key] !== page[key]);
  return changed ? next : page;
}
