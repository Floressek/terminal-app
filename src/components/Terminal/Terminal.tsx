import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type RefObject,
} from 'react';
import type { EggId } from '../../data/eggs';
import { THEMES, type ThemeName } from '../../data/themes';
import { useShell } from '../../hooks/useShell';
import { useVisibleHeight } from '../../hooks/useVisibleHeight';
import { useWindowEvent } from '../../hooks/useWindowEvent';
import type { PageTools } from '../../shell/command';
import { hasMouse } from '../../utils/device';
import Portfolio from '../Portfolio/Portfolio';
import Snake from '../Snake/Snake';
import CommandBar from './CommandBar';
import TerminalInput from './TerminalInput';
import TerminalOutput from './TerminalOutput';
import './Terminal.css';

const OUTAGE = 1500;

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function styleOf(theme: ThemeName, glass: CSSProperties | null): CSSProperties {
  const { text, bright, dim, back } = THEMES[theme];
  const colors = { '--text': text, '--bright': bright, '--dim': dim, '--back': back };
  return { ...colors, ...glass };
}

interface Room {
  sound: { key(): void };
  use(egg: EggId): void;
  print(): void;
  cutPower(): Promise<void>;
  stand(lines: string[]): void;
}

/**
 * `room` is null when there is none to go back to, `glass` when the terminal fills the window.
 * `command` runs as soon as the terminal shows.
 */
interface Props extends Omit<PageTools, 'use' | 'cutPower' | 'exit'> {
  room: RefObject<Room | null> | null;
  visible: boolean;
  glass: CSSProperties | null;
  command: string | null;
  onCommandTaken: () => void;
}

export default function Terminal({
  room,
  visible,
  glass,
  command,
  onCommandTaken,
  ...settings
}: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [session, screen] = useShell(settings);
  const [dark, setDark] = useState(false);
  const { lines, printed, history, place, busy, view, program } = screen;
  useVisibleHeight();

  const leave = () => room?.current?.stand(session.snapshot());
  const cutPower = async () => {
    setDark(true);
    await (room?.current?.cutPower() ?? pause(OUTAGE));
    setDark(false);
  };
  const submit = (line: string, options?: { top: boolean }) => {
    const use = (egg: EggId) => room?.current?.use(egg);
    const tools = { ...settings, use, cutPower, exit: leave };
    void session.submit(line, tools, options);
  };

  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const page = box.querySelector('.page');
    const last = [...box.querySelectorAll<HTMLElement>('.line-in')].at(-1);
    if (!page || !last) {
      box.scrollTop = 0;
      return;
    }
    const end = box.scrollHeight - box.clientHeight;
    const gap = Number.parseFloat(getComputedStyle(page).paddingTop);
    box.scrollTop = Math.min(end, last.offsetTop - gap);
  }, [lines, busy, view, visible]);

  useEffect(() => {
    if (visible && !busy && view === 'shell' && hasMouse())
      input.current?.focus({ preventScroll: true });
  }, [visible, busy, view, program]);

  useEffect(() => {
    if (printed) room?.current?.print();
  }, [printed, room]);

  const runAsked = useEffectEvent((line: string) => {
    onCommandTaken();
    submit(line, { top: true });
  });
  useEffect(() => {
    if (visible && command) runAsked(command);
  }, [visible, command]);

  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      if (view !== 'shell') session.show('shell');
      else if (busy) session.interrupt();
      else if (!program) leave();
    } else if (busy && event.ctrlKey && event.key === 'c') {
      event.preventDefault();
      session.interrupt();
    }
  };
  useWindowEvent('keydown', handleKey, visible);

  const handleClick = ({ target }: MouseEvent) => {
    if (!(target instanceof Element)) return;
    const line = target.closest<HTMLElement>('[data-cmd]')?.dataset.cmd;
    if (line) submit(line, { top: true });
    else if (hasMouse() && !window.getSelection()?.toString() && !target.closest('a'))
      input.current?.focus({ preventScroll: true });
  };

  return (
    <section
      className={`crt ${glass ? 'crt-glass' : 'crt-full'}${dark ? ' crt-dark' : ''}`}
      style={styleOf(settings.theme, glass)}
      hidden={!visible}
      aria-label="Terminal"
      onClick={handleClick}
    >
      <div className="screen" ref={scroller}>
        {view === 'portfolio' && <Portfolio onBack={() => session.show('shell')} />}
        {view === 'snake' && <Snake onQuit={() => session.show('shell')} />}
        {view === 'shell' && (
          <TerminalOutput lines={lines}>
            {busy ? (
              <button type="button" className="stop" onClick={() => session.interrupt()}>
                Ctrl+C
              </button>
            ) : (
              <TerminalInput
                ref={input}
                place={place}
                program={program?.name}
                haunted={settings.horror && visible}
                history={history}
                onSubmit={submit}
                onComplete={(line) => session.complete(line)}
                onInterrupt={() => session.interrupt()}
                onClear={() => session.clear()}
                onKey={() => room?.current?.sound.key()}
              />
            )}
          </TerminalOutput>
        )}
      </div>
      <CommandBar busy={busy} program={program} onExit={room ? leave : undefined} />
    </section>
  );
}
