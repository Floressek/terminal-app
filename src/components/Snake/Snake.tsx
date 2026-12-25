import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createGame, step, turn, type Game, type Way } from '../../games/snake';
import { useWindowEvent } from '../../hooks/useWindowEvent';
import draw, { fit } from './draw';
import './Snake.css';

const KEYS: Partial<Record<string, Way>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
};
const SWIPE = 22;
const pace = (score: number) => Math.max(70, 150 - score * 4);

export default function Snake({ onQuit }: { onQuit: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [over, setOver] = useState(false);

  useEffect(() => {
    const field = canvas.current;
    if (!field) return undefined;
    const { columns, rows } = fit(field);
    const show = (next: Game) => {
      game.current = next;
      draw(field, next);
      return next;
    };
    let playing = show(createGame(columns, rows));

    let timer: number;
    const tick = () => {
      playing = show(step(game.current ?? playing));
      const { score: now, over: crashed } = playing;
      setScore(now);
      if (crashed) {
        setBest((before) => Math.max(before, now));
        setOver(true);
      } else {
        timer = window.setTimeout(tick, pace(now));
      }
    };
    timer = window.setTimeout(tick, 500);
    return () => clearTimeout(timer);
  }, [round]);

  const again = () => {
    setScore(0);
    setOver(false);
    setRound(round + 1);
  };

  const steer = (way: Way) => {
    if (game.current) game.current = turn(game.current, way);
  };

  useWindowEvent('keydown', (event) => {
    const way = KEYS[event.key];
    if (way) steer(way);
    else if (over && event.key === 'Enter') again();
    else if (event.key === 'q') onQuit();
    else return;
    event.preventDefault();
  });

  const handleMove = ({ clientX: x, clientY: y }: PointerEvent) => {
    if (!swipe.current) return;
    const dx = x - swipe.current.x;
    const dy = y - swipe.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
    if (Math.abs(dx) > Math.abs(dy)) steer(dx > 0 ? 'right' : 'left');
    else steer(dy > 0 ? 'down' : 'up');
    swipe.current = { x, y };
  };

  return (
    <div className="snake">
      <p className="snake-bar">
        <span>
          <b>{score}</b> tokens{best > 0 && `, best ${best}`}
        </span>
        <button type="button" className="stop" onClick={onQuit}>
          quit
        </button>
      </p>
      <div
        className="snake-field"
        onPointerDown={({ clientX: x, clientY: y }) => {
          swipe.current = { x, y };
        }}
        onPointerMove={handleMove}
        onPointerUp={() => {
          swipe.current = null;
        }}
      >
        <canvas ref={canvas} aria-label="Snake" />
        {over && (
          <div className="snake-over">
            <p>
              <b>Context window exceeded.</b>
            </p>
            <button type="button" className="stop" onClick={again}>
              Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
