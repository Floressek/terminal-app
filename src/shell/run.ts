import { cmd, html, toText, type Output } from '../utils/markup';
import type { CommandContext } from './command';
import { ShellError } from './errors';
import { parse, parseFlags, type Step } from './parse';

const isStream = (value: unknown): value is AsyncIterable<Output> =>
  typeof value === 'object' && value !== null && Symbol.asyncIterator in value;

/** Hands the output to `emit` and returns whether the command succeeded. */
async function runCommand(
  argv: string[],
  stdin: string | undefined,
  ctx: CommandContext,
  emit: (chunk: Output) => void,
) {
  const [name = '', ...rest] = ctx.commands.expand(argv);
  const command = ctx.commands.get(name);
  if (!command) {
    ctx.error(html`${name}: command not found. Try ${cmd('help')}`);
    return false;
  }
  let ok = true;
  const error = (message: Output) => {
    ok = false;
    ctx.error(message);
  };
  try {
    const input = { argv: rest, stdin, ...parseFlags(rest, command.values) };
    const answer = await command.run(input, { ...ctx, error });
    if (isStream(answer)) {
      for await (const chunk of answer) emit(chunk);
    } else if (answer !== undefined) {
      emit(answer);
    }
  } catch (problem) {
    if (!(problem instanceof ShellError)) throw problem;
    error(`${name}: ${problem.message}`);
  }
  return ok;
}

async function runStep({ stages, redirect }: Step, ctx: CommandContext) {
  let piped: string | undefined;
  let ok = true;
  for (const [i, argv] of stages.entries()) {
    const toScreen = i === stages.length - 1 && !redirect;
    const captured: string[] = [];
    const capture = (chunk: Output) => captured.push(toText(chunk));
    ok = await runCommand(argv, piped, ctx, toScreen ? ctx.print : capture);
    piped = captured.join('\n').replace(/\n$/, '');
  }
  if (redirect) ctx.fs.write(redirect.path, piped ?? '', redirect);
  return ok;
}

export async function execute(line: string, ctx: CommandContext) {
  try {
    let ok = true;
    for (const step of parse(line)) {
      if (ctx.signal.aborted) return;
      if (step.needsSuccess && !ok) continue;
      ok = await runStep(step, ctx);
    }
  } catch (problem) {
    if (problem instanceof DOMException && problem.name === 'AbortError') return;
    if (!(problem instanceof ShellError)) throw problem;
    ctx.error(problem.message);
  }
}

export const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(new DOMException('Interrupted', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    if (signal.aborted) stop();
    else signal.addEventListener('abort', stop, { once: true });
  });
