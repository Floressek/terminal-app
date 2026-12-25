import type { Program } from '../../shell/command';

const COMMANDS = ['about', 'work', 'projects', 'certs', 'papers', 'contact', 'portfolio', 'help'];

interface Props {
  busy: boolean;
  program: Program | null;
  onExit?: () => void;
}

/** Quick commands. The terminal handles `data-cmd` buttons, here and in the output. */
export default function CommandBar({ busy, program, onExit }: Props) {
  return (
    <nav className="keys" aria-label="Commands">
      <div className="keys-row">
        {COMMANDS.map((name) => (
          <button key={name} type="button" data-cmd={name} disabled={busy || Boolean(program)}>
            {name}
          </button>
        ))}
      </div>
      {program && (
        <button type="button" data-cmd={program.quit}>
          {program.quit}
        </button>
      )}
      {onExit && !program && (
        <button type="button" onClick={onExit}>
          exit
        </button>
      )}
    </nav>
  );
}
