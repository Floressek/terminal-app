import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type Ref,
} from 'react';
import type { ThemeName } from '../../data/themes';
import type { PageEvent } from '../../page';
import { isTouch, prefersCalm } from '../../utils/device';
import RoomEngine from './engine';
import Sound from './sound';

export interface RoomProps {
  ref?: Ref<RoomEngine>;
  theme: ThemeName;
  horror: boolean;
  sound: boolean;
  skip: boolean;
  onEvent: Dispatch<PageEvent>;
}

/** React wrapper around `RoomEngine`: `ref` gives the engine, `onEvent` what happens in there. */
export default function Room({ ref, theme, horror, sound, skip, onEvent }: RoomProps) {
  const host = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<RoomEngine | null>(null);

  const build = useEffectEvent(
    (element: HTMLElement) =>
      new RoomEngine(element, {
        theme,
        horror,
        touch: isTouch(),
        calm: prefersCalm(),
        sound: new Sound(),
        emit: onEvent,
      }),
  );

  useEffect(() => {
    let room: RoomEngine | null = null;
    let left = false;
    const open = async () => {
      await document.fonts?.load("40px 'VT323'");
      if (left || !host.current) return;
      room = build(host.current);
      setEngine(room);
      await room.start();
    };
    open().catch((error: unknown) => {
      console.error(error);
      if (!left) onEvent({ type: 'no-room' });
    });
    return () => {
      left = true;
      room?.dispose();
    };
  }, [onEvent]);

  useEffect(() => {
    engine?.setTheme(theme);
  }, [engine, theme]);

  useLayoutEffect(() => {
    engine?.setHorror(horror);
  }, [engine, horror]);

  useEffect(() => {
    engine?.sound.turn(sound);
  }, [engine, sound]);

  useEffect(() => {
    if (skip) engine?.sit({ skip: true });
  }, [engine, skip]);

  useImperativeHandle<RoomEngine | null, RoomEngine | null>(ref, () => engine, [engine]);

  return <div ref={host} className="room" aria-hidden="true" />;
}
