import { useRef, useState, type Dispatch, type PointerEvent, type RefObject } from 'react';
import type RoomEngine from '../components/Room/engine';
import { canWalk, type Page, type PageEvent } from '../page';
import createKonami from '../utils/konami';
import { useWindowEvent } from './useWindowEvent';

const TAP = { time: 260, distance: 12 };
const GO = new Set(['w', 'W', 'ArrowUp', ' ', 'Enter']);
const BACK = new Set(['s', 'S', 'ArrowDown']);

const spot = ({ clientX, clientY }: PointerEvent): [x: number, y: number] => [
  (clientX / window.innerWidth) * 2 - 1,
  (clientY / window.innerHeight) * 2 - 1,
];

const isIn = ({ target }: { target: EventTarget | null }, selector: string) =>
  target instanceof Element && target.closest(selector) !== null;

/** What a key does at this point of the visit, as the name of an action. */
export function meaningOf(
  { key, repeat }: Pick<KeyboardEvent, 'key' | 'repeat'>,
  { stage, looking }: Pick<Page, 'stage' | 'looking'>,
) {
  if (looking) return key === 'Escape' || GO.has(key) ? 'stepBack' : null;
  if (canWalk(stage)) return GO.has(key) ? 'hold' : null;
  if (stage !== 'desk') return null;
  if (BACK.has(key)) return 'wander';
  return !repeat && (key.length === 1 || key === 'Enter') ? 'sit' : null;
}

interface Options {
  room: RefObject<RoomEngine | null>;
  page: Page;
  tell: Dispatch<PageEvent>;
}

/** Mouse, touch and keyboard in the room. Returns the pointer handlers for the whole page. */
export function useVisitor({ room, page, tell }: Options) {
  const { stage, looking } = page;
  const [konami] = useState(createKonami);
  const press = useRef<{ x: number; y: number; time: number } | null>(null);
  const walking = canWalk(stage);
  const inRoom = walking || stage === 'desk';

  const setOff = () => {
    tell({ type: 'move' });
    room.current?.hold(true);
  };

  const onPointerDown = (event: PointerEvent) => {
    room.current?.stir({ loud: true });
    if (event.button !== 0 || !inRoom || isIn(event, '[data-hud]')) return;
    press.current = { x: event.clientX, y: event.clientY, time: performance.now() };
    if (walking && !looking) setOff();
  };

  const onPointerMove = (event: PointerEvent) => {
    room.current?.stir();
    if (!inRoom) return;
    if (event.pointerType === 'mouse') {
      const [x, y] = spot(event);
      room.current?.look(x, y);
      const label = isIn(event, '[data-hud]') ? null : (room.current?.labelAt(x, y) ?? null);
      tell({ type: 'hover', label });
    } else if (press.current) {
      const { x, y } = press.current;
      room.current?.look(
        ((x - event.clientX) / window.innerWidth) * 2.4,
        ((y - event.clientY) / window.innerHeight) * 2.4,
      );
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    const start = press.current;
    press.current = null;
    room.current?.hold(false);
    if (event.pointerType !== 'mouse') room.current?.look(0, 0);
    if (!start || event.type === 'pointercancel' || isIn(event, 'button')) return;
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    if (performance.now() - start.time >= TAP.time || moved >= TAP.distance) return;
    if (room.current?.tap(...spot(event))) return;
    if (stage === 'desk') room.current?.sit();
    else room.current?.nudge(0.3);
  };

  useWindowEvent('keydown', (event) => {
    room.current?.stir({ loud: true });
    if (!inRoom || event.ctrlKey || event.metaKey || event.altKey) return;
    const { complete, closing } = konami(event.key);
    if (complete) room.current?.startParty();
    if (closing || isIn(event, 'button, a, input')) return;
    const action = meaningOf(event, page);
    if (!action) return;
    event.preventDefault();
    if (action === 'hold') setOff();
    else room.current?.[action]();
  });

  useWindowEvent('keyup', ({ key }) => {
    if (GO.has(key)) room.current?.hold(false);
  });

  useWindowEvent('wheel', ({ deltaY }) => {
    room.current?.stir();
    if (!walking || looking) return;
    tell({ type: 'move' });
    room.current?.nudge(deltaY * 0.0006);
  });

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}
