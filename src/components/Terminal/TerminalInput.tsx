import { useState, type KeyboardEvent, type Ref } from 'react';
import { useGhost } from '../../hooks/useGhost';
import Prompt from './Prompt';

type InputKey = KeyboardEvent<HTMLInputElement>;

const nothingSelected = ({ currentTarget: { selectionStart, selectionEnd } }: InputKey) =>
  selectionStart === selectionEnd && !window.getSelection()?.toString();

interface Props {
  ref: Ref<HTMLInputElement>;
  place: string;
  program?: string;
  haunted: boolean;
  history: readonly string[];
  onSubmit: (line: string) => void;
  onComplete: (line: string) => string;
  onInterrupt: () => void;
  onClear: () => void;
  onKey: () => void;
}

/** The line being typed: arrows for history, Tab to complete, or to move on when it is empty. */
export default function TerminalInput({
  ref,
  place,
  program,
  haunted,
  history,
  onSubmit,
  onComplete,
  onInterrupt,
  onClear,
  onKey,
}: Props) {
  const [value, setValue] = useState('');
  const typed = useGhost(haunted);
  const [draft, setDraft] = useState('');
  const [back, setBack] = useState(0);

  const recall = (step: number) => {
    const next = Math.min(Math.max(back + step, 0), history.length);
    if (next === back) return;
    if (back === 0) setDraft(value);
    setBack(next);
    setValue(next === 0 ? draft : (history.at(-next) ?? ''));
  };

  const handle = (event: InputKey) => {
    const { key, ctrlKey, shiftKey } = event;
    if (key === 'Enter') {
      onSubmit(value);
      setValue('');
      setBack(0);
    } else if (key === 'ArrowUp') recall(1);
    else if (key === 'ArrowDown') recall(-1);
    else if (key === 'Tab' && value && !shiftKey) setValue(onComplete(value));
    else if (ctrlKey && key === 'l') onClear();
    else if (ctrlKey && key === 'c' && nothingSelected(event)) {
      setValue('');
      onInterrupt();
    } else return false;
    return true;
  };

  return (
    <label className="line input" htmlFor="command">
      <Prompt place={place} program={program} />
      <input
        ref={ref}
        id="command"
        type="text"
        aria-label="Command"
        value={value}
        placeholder={typed}
        onChange={(event) => {
          setValue(event.target.value);
          setBack(0);
        }}
        onKeyDown={(event) => {
          onKey();
          if (handle(event)) event.preventDefault();
        }}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        enterKeyHint="go"
        spellCheck={false}
      />
    </label>
  );
}
