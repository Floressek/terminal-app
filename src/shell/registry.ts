import type { CommandGroup, NamedCommand, Registry } from './command';

export default function createRegistry(
  groups: Record<string, CommandGroup>,
  aliases: Record<string, string[]> = {},
): Registry {
  const commands = new Map(
    Object.entries(groups).flatMap(([group, members]) =>
      Object.entries(members).map(([name, command]): [string, NamedCommand] => [
        name,
        { name, group, usage: name, ...command },
      ]),
    ),
  );
  const shortcuts = new Map(Object.entries(aliases));

  return {
    all: [...commands.values()],
    names: [...commands.keys(), ...shortcuts.keys()],
    aliases: shortcuts,
    get: (name) => commands.get(name),
    expand: ([name = '', ...rest]) => [...(shortcuts.get(name) ?? [name]), ...rest],
  };
}
