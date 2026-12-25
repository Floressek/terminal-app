import { useEffect, useState } from 'react';
import horror from '../data/horror';
import { pick } from '../utils/formatting';

const PATIENCE = 14000;
const PAUSE = 5200;
const pace = () => 90 + Math.random() * 190;

/** What someone else types into the prompt in horror mode while the visitor does nothing. */
export function useGhost(haunted: boolean) {
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (!haunted) return undefined;
    let timer: number;
    const type = (line: string, length = 1) => {
      setTyped(line.slice(0, length));
      if (length < line.length) timer = window.setTimeout(type, pace(), line, length + 1);
      else timer = window.setTimeout(type, PAUSE, pick(horror.typed));
    };
    const leave = () => {
      clearTimeout(timer);
      setTyped('');
      timer = window.setTimeout(type, PATIENCE, pick(horror.typed));
    };
    const signs = ['keydown', 'pointerdown', 'wheel'] as const;
    leave();
    for (const sign of signs) window.addEventListener(sign, leave);
    return () => {
      clearTimeout(timer);
      for (const sign of signs) window.removeEventListener(sign, leave);
    };
  }, [haunted]);

  return haunted ? typed : '';
}
