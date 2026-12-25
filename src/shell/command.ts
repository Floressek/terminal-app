import type { EggId, FindId } from '../data/eggs';
import type { ThemeName } from '../data/themes';
import type VirtualFS from '../filesystem/VirtualFS';
import type { Output } from '../utils/markup';
import type { Flags } from './parse';

/** `argv` is everything after the name, `args` leaves out the flags, `stdin` is from a pipe. */
export interface CommandInput {
  args: string[];
  flags: Flags;
  argv: string[];
  stdin?: string;
}

export type View = 'shell' | 'portfolio' | 'snake';

/** Answers every line instead of the shell until it lets go, like vim. `attempt` starts at 0. */
export interface Program {
  name: string;
  quit: string;
  splash: Output;
  answer(line: string, attempt: number): { say: Output; leave?: boolean };
}

export interface Switches {
  horror: boolean;
  setHorror: (on: boolean) => void;
  sound: boolean;
  setSound: (on: boolean) => void;
}

/** What the page around the terminal offers to commands. */
export interface PageTools extends Switches {
  theme: ThemeName;
  setTheme: (name: ThemeName) => void;
  found: readonly FindId[];
  use: (egg: EggId) => void;
  cutPower: () => Promise<void>;
  exit: () => void;
}

/** `print` is for output before the command returns, `signal` is aborted by Ctrl+C. */
export interface CommandContext extends PageTools {
  commands: Registry;
  fs: VirtualFS;
  history: readonly string[];
  user: string;
  signal: AbortSignal;
  print: (value: Output) => void;
  error: (value: Output) => void;
  clear: () => void;
  show: (view: View) => void;
  enter: (program: Program) => void;
}

type Answer = Output | void;

/**
 * `values` lists the one-letter flags that take a value, `page` puts a long answer at the top of
 * the screen, `hidden` leaves the command out of `help`. A generator can print over time.
 */
export interface Command {
  description: string;
  usage?: string;
  manual?: string;
  values?: string;
  page?: boolean;
  hidden?: boolean;
  run(input: CommandInput, ctx: CommandContext): Answer | Promise<Answer> | AsyncGenerator<Output>;
}

export type CommandGroup = Record<string, Command>;

export type NamedCommand = Command & { name: string; group: string; usage: string };

/** `expand` resolves aliases: ['ll', 'projects'] becomes ['ls', '-la', 'projects']. */
export interface Registry {
  all: NamedCommand[];
  names: string[];
  aliases: Map<string, string[]>;
  get(name: string): NamedCommand | undefined;
  expand(argv: string[]): string[];
}
