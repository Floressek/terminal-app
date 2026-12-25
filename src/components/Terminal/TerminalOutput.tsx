import { memo, type ReactNode } from 'react';
import type { ScreenLine } from '../../shell/session';
import { Markup } from '../../utils/markup';
import Prompt from './Prompt';

/** Only `Markup` is rendered as HTML, and it escapes every value put into it. */
const Line = memo(function Line({ line }: { line: ScreenLine }) {
  if (line.kind === 'in') {
    return (
      <div className="line line-in">
        <Prompt place={line.place} program={line.program} /> {line.value}
      </div>
    );
  }
  const { kind, value } = line;
  const className = `line line-${kind}`;
  if (value instanceof Markup)
    return <div className={className} dangerouslySetInnerHTML={{ __html: value.html }} />;
  return <div className={className}>{value}</div>;
});

interface Props {
  lines: readonly ScreenLine[];
  children: ReactNode;
}

/**
 * Output since the last command marked `top` is on a page at least one screen tall, so it starts at
 * the top edge while older output waits above.
 */
export default function TerminalOutput({ lines, children }: Props) {
  const start = Math.max(
    lines.findLastIndex((line) => line.kind === 'in' && line.top),
    0,
  );
  const draw = (line: ScreenLine) => <Line key={line.id} line={line} />;
  return (
    <>
      <div className="past">{lines.slice(0, start).map(draw)}</div>
      <div className="page">
        <div role="log" aria-label="Output">
          {lines.slice(start).map(draw)}
        </div>
        {children}
      </div>
    </>
  );
}
