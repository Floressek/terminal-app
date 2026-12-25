import horror from '../data/horror';
import { isThemeName, THEME_NAMES } from '../data/themes';
import type { CommandGroup } from '../shell/command';
import { ShellError } from '../shell/errors';
import { cmd, html, join, rows, title } from '../utils/markup';

function wanted([wish]: string[], now: boolean) {
  if (!wish) return !now;
  if (wish !== 'on' && wish !== 'off') throw new ShellError(`on or off, not ${wish}`);
  return wish === 'on';
}

export default {
  help: {
    page: true,
    description: 'Show this list',
    usage: 'help [--all]',
    run({ flags }, ctx) {
      const visible = ctx.commands.all.filter(({ hidden }) => !hidden);
      const groups = [...new Set(visible.map(({ group }) => group))];
      const sections = groups.map((group, i) => {
        const members = visible.filter((command) => command.group === group);
        const list =
          flags.all || i === 0
            ? rows(members.map(({ name, description }) => [cmd(name), description]))
            : html`<p>${members.map(({ name }) => html`${cmd(name)}  `)}</p>\n`;
        return html`${title(group)}${list}`;
      });
      const more = html`<p>${cmd('help --all', 'explain them all')}. Pipes, quotes, > and Tab work.</p>`;
      return html`${sections}${!flags.all && more}`;
    },
  },

  clear: { description: 'Clear the screen', run: (_, ctx) => ctx.clear() },

  theme: {
    description: 'Change the phosphor, and the light in the room',
    usage: 'theme [name]',
    run({ args: [name] }, ctx) {
      if (!name)
        return join(
          THEME_NAMES.map((id) => cmd(`theme ${id}`, id === ctx.theme ? `[${id}]` : id)),
          '  ',
        );
      if (!isThemeName(name))
        throw new ShellError(`no such theme: ${name}. Try ${THEME_NAMES.join(', ')}`);
      ctx.setTheme(name);
    },
  },

  horror: {
    description: 'Let something into the room, or make it leave',
    usage: 'horror [on|off]',
    async run({ args }, ctx) {
      const on = wanted(args, ctx.horror);
      if (on === ctx.horror) return on ? 'It is already here.' : 'There is nobody here.';
      if (!on) {
        ctx.setHorror(false);
        return horror.leaves;
      }
      const back = ctx.cutPower();
      ctx.setHorror(true);
      await back;
      return html`Do not count the fingers.\n<i>${cmd('horror off', 'horror off')} makes it leave.</i>`;
    },
  },

  sound: {
    description: 'Hear the room, or have it quiet',
    usage: 'sound [on|off]',
    run({ args }, ctx) {
      const on = wanted(args, ctx.sound);
      ctx.setSound(on);
      return on ? 'Listen.' : 'Quiet.';
    },
  },

  exit: { description: 'Get up from the desk', run: (_, ctx) => ctx.exit() },

  'please-let-me-out': {
    hidden: true,
    description: 'You found it',
    run: () => 'You are already out.',
  },
} satisfies CommandGroup;
