import type VirtualFS from '../filesystem/VirtualFS';
import { toText, type Output } from '../utils/markup';
import type { PageTools, Program, Registry, View } from './command';
import complete from './complete';
import { execute } from './run';

const LONGEST = 400;
const SNAPSHOT = 15;

interface Typed {
  kind: 'in';
  value: string;
  place?: string;
  program?: string;
  top?: boolean;
}

interface Printed {
  kind: 'out' | 'error';
  value: Output;
}

export type ScreenLine = (Typed | Printed) & { id: number };

export interface Screen {
  lines: readonly ScreenLine[];
  printed: number;
  history: readonly string[];
  place: string;
  busy: boolean;
  view: View;
  program: Program | null;
}

interface Setup {
  commands: Registry;
  fs: VirtualFS;
  user: string;
  welcome?: Output[];
}

/**
 * One session of the shell: files, history, screen and the running command. No React in here,
 * `read` and `subscribe` are made for useSyncExternalStore.
 */
export default class Session {
  readonly commands: Registry;
  readonly fs: VirtualFS;
  readonly user: string;
  #screen: Screen;
  #listeners = new Set<() => void>();
  #running: AbortController | null = null;
  #attempts = 0;
  #lastId = 0;

  constructor({ commands, fs, user, welcome = [] }: Setup) {
    this.commands = commands;
    this.fs = fs;
    this.user = user;
    this.#screen = {
      lines: welcome.map((value) => ({ id: ++this.#lastId, kind: 'out', value })),
      printed: 0,
      history: [],
      place: fs.place,
      busy: false,
      view: 'shell',
      program: null,
    };
  }

  read = () => this.#screen;

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  async submit(input: string, page: PageTools, { top = this.#isPage(input) } = {}) {
    if (this.#running) return;
    const line = input.trim();
    const { program, place } = this.#screen;
    this.show('shell');
    if (program) {
      this.#add({ kind: 'in', value: input, program: program.name });
      this.#answer(program, line);
      return;
    }
    this.#add({ kind: 'in', value: input, place, top });
    if (line) await this.#run(line, page);
  }

  interrupt() {
    this.#running?.abort();
    this.#print('^C');
  }

  /** Returns the completed line and prints the options when there are several. */
  complete(input: string) {
    const { input: next, options } = complete(input, this);
    if (next === input && options.length > 1) this.#print(options.join('  '));
    return next;
  }

  clear() {
    this.#change({ lines: [] });
  }

  show(view: View) {
    this.#change({ view });
  }

  enter(program: Program) {
    this.#attempts = 0;
    this.#change({ program });
    this.#print(program.splash);
  }

  /** Plain text of the last lines, for the glass in the room. */
  snapshot() {
    return this.#screen.lines
      .slice(-SNAPSHOT)
      .flatMap((line) => {
        if (line.kind !== 'in') return toText(line.value).split('\n');
        return `${line.program ?? `${line.place}$`} ${line.value}`;
      })
      .map((text) => text.trimEnd())
      .filter(Boolean)
      .slice(-SNAPSHOT);
  }

  #isPage(input: string) {
    const [name = ''] = input.trim().split(/\s+/);
    return Boolean(this.commands.get(name)?.page);
  }

  async #run(line: string, page: PageTools) {
    const running = new AbortController();
    this.#running = running;
    this.#change({ busy: true, history: [...this.#screen.history, line] });
    try {
      await execute(line, {
        ...page,
        commands: this.commands,
        fs: this.fs,
        history: this.#screen.history,
        user: this.user,
        signal: running.signal,
        print: (value) => this.#print(value),
        error: (value) => this.#add({ kind: 'error', value }),
        clear: () => this.clear(),
        show: (view) => this.show(view),
        enter: (program) => this.enter(program),
      });
    } finally {
      this.#running = null;
      this.#change({ busy: false, place: this.fs.place });
    }
  }

  #answer(program: Program, line: string) {
    const { say, leave } = program.answer(line, this.#attempts++);
    this.#print(say);
    if (leave) this.#change({ program: null });
  }

  #print(value: Output) {
    this.#add({ kind: 'out', value });
  }

  #add(line: Typed | Printed) {
    const { lines, printed } = this.#screen;
    this.#change({
      lines: [...lines, { ...line, id: ++this.#lastId }].slice(-LONGEST),
      printed: printed + 1,
    });
  }

  #change(patch: Partial<Screen>) {
    this.#screen = { ...this.#screen, ...patch };
    for (const listener of this.#listeners) listener();
  }
}
