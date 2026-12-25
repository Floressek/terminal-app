import { useState, type Dispatch, type MouseEvent, type RefObject } from 'react';
import profile from '../../data/profile';
import { canWalk, type Page, type PageEvent } from '../../page';
import { isTouch } from '../../utils/device';
import type RoomEngine from '../Room/engine';
import './Hud.css';

interface Props {
  page: Page;
  room: RefObject<RoomEngine | null>;
  tell: Dispatch<PageEvent>;
}

interface HudProps extends Props {
  horror: boolean;
  setHorror: (on: boolean) => void;
  sound: boolean;
  setSound: (on: boolean) => void;
}

function hintFor({ stage, looking, hover, awake }: Page, touch: boolean) {
  if (looking) return 'Step back';
  if (hover) return hover;
  if (stage === 'loading') return 'Opening the door';
  if (stage === 'walk') return touch ? 'Hold to walk' : 'Hold the mouse or W to walk';
  if (stage === 'desk') return awake ? 'Sit back down' : 'Turn it on';
  return null;
}

function Hint({ page, room, tell }: Props) {
  const { stage, looking, hover, moved } = page;
  const [touch] = useState(isTouch);
  const text = hintFor(page, touch);
  if (!text) return null;

  const handleClick = (event: MouseEvent) => {
    const byKeyboard = event.detail === 0;
    if (looking) room.current?.stepBack();
    else if (stage === 'desk') room.current?.sit();
    else if (byKeyboard) {
      tell({ type: 'move' });
      room.current?.nudge(1);
    }
  };
  const quiet = moved && canWalk(stage) && !looking && !hover;
  return (
    <button type="button" className={`hint${quiet ? ' hint-quiet' : ''}`} onClick={handleClick}>
      {text}
    </button>
  );
}

export default function Hud({ page, room, tell, horror, setHorror, sound, setSound }: HudProps) {
  const { stage, hasRoom, moved, awake, skipping, looking, caption } = page;

  return (
    <>
      <header className={`credits${moved ? ' credits-gone' : ''}`}>
        <h1>{profile.name}</h1>
        <p>
          {profile.role} at {profile.company}
        </p>
      </header>

      {stage !== 'terminal' && (
        <div className="foot">
          <p className="caption" role="status">
            {caption}
          </p>
          <Hint page={page} room={room} tell={tell} />
          {stage === 'desk' && !looking && (
            <button
              type="button"
              className="hint hint-second"
              onClick={() => room.current?.wander()}
            >
              Look around
            </button>
          )}
        </div>
      )}

      {hasRoom && stage !== 'terminal' && (
        <div className="corner" data-hud>
          <button type="button" aria-pressed={sound} onClick={() => setSound(!sound)}>
            {sound ? 'Sound on' : 'Sound off'}
          </button>
          <button type="button" aria-pressed={horror} onClick={() => setHorror(!horror)}>
            {horror ? 'Horror on' : 'Horror off'}
          </button>
          {!awake && !skipping && (
            <button type="button" onClick={() => tell({ type: 'skip' })}>
              Skip <span>to the terminal</span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
