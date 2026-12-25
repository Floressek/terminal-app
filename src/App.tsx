import { lazy, Suspense, useEffect, useReducer, useRef, useState, type ComponentType } from 'react';
import Hud from './components/Hud/Hud';
import type RoomEngine from './components/Room/engine';
import type { RoomProps } from './components/Room/Room';
import Terminal from './components/Terminal/Terminal';
import { DEFAULT_THEME } from './data/themes';
import { useSwitch } from './hooks/useSwitch';
import { useVisitor } from './hooks/useVisitor';
import { initialPage, reducePage } from './page';
import { prefersCalm } from './utils/device';
import './App.css';

/** A separate download. If it fails, the page is just the terminal. */
const Room = lazy<ComponentType<RoomProps>>(() =>
  import('./components/Room/Room').catch(() => ({ default: NoRoom })),
);

function NoRoom({ onEvent }: RoomProps) {
  useEffect(() => onEvent({ type: 'no-room' }), [onEvent]);
  return null;
}

export default function App() {
  const [page, tell] = useReducer(reducePage, initialPage);
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [calm] = useState(prefersCalm);
  const room = useRef<RoomEngine>(null);
  const gestures = useVisitor({ room, page, tell });
  const { stage, hasRoom } = page;
  const [horror, setHorror] = useSwitch('horror', hasRoom && !calm);
  const [sound, setSound] = useSwitch('sound', hasRoom);
  const switches = { horror, setHorror, sound, setSound };
  const mood = `${page.hover ? ' stage-hover' : ''}${horror && hasRoom ? ' stage-haunted' : ''}`;

  return (
    <main
      className={`stage stage-${stage}${mood}`}
      {...gestures}
      onContextMenu={(event) => stage !== 'terminal' && event.preventDefault()}
    >
      {hasRoom && (
        <Suspense fallback={null}>
          <Room
            ref={room}
            theme={theme}
            horror={horror}
            sound={sound}
            skip={page.skipping}
            onEvent={tell}
          />
        </Suspense>
      )}
      <Hud page={page} room={room} tell={tell} {...switches} />
      {page.awake && (
        <Terminal
          room={hasRoom ? room : null}
          visible={stage === 'terminal'}
          glass={page.glass}
          theme={theme}
          setTheme={setTheme}
          {...switches}
          found={page.found}
          command={page.command}
          onCommandTaken={() => tell({ type: 'ran' })}
        />
      )}
    </main>
  );
}
