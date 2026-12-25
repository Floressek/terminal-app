import type { CommandContext } from './command';

/** Completes a command name first, paths after that. `options` are all the ways to go on. */
export default function complete(
  input: string,
  { commands, fs }: Pick<CommandContext, 'commands' | 'fs'>,
) {
  const before = input.split(' ');
  const partial = before.pop() ?? '';
  const options = before.length
    ? fs.complete(partial)
    : commands.names.filter((name) => name.startsWith(partial)).sort();
  let [common] = options;
  if (common === undefined) return { input, options };

  for (const option of options) while (!option.startsWith(common)) common = common.slice(0, -1);
  const done = options.length === 1 && !common.endsWith('/') ? ' ' : '';
  return { input: [...before, common + done].join(' '), options };
}
