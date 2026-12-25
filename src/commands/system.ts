import profile from '../data/profile';
import type { CommandGroup } from '../shell/command';
import { ShellError } from '../shell/errors';
import { formatDuration } from '../utils/formatting';
import { html, rows } from '../utils/markup';

const started = Date.now();
const uptime = () => formatDuration(Date.now() - started);

function browser() {
  const agent = navigator.userAgent;
  const known: [mark: string, name: string][] = [
    ['Edg/', 'Edge'],
    ['OPR/', 'Opera'],
    ['Firefox/', 'Firefox'],
    ['Chrome/', 'Chrome'],
    ['Safari/', 'Safari'],
  ];
  return known.find(([mark]) => agent.includes(mark))?.[1] ?? 'unknown';
}

const LOGO = String.raw`   .-----------.
  /  _______  /|
 |  |       | ||
 |  | >_    | ||
 |  |_______| ||
 |  o     === |/
  '-----------'
  [_][_][_][_]`;

export default {
  whoami: {
    description: 'Print the user name',
    run: () => profile.user,
  },

  hostname: { description: 'Print the host name', run: () => profile.host },

  uname: {
    description: 'Print system information',
    usage: 'uname [-a]',
    run: ({ flags }) =>
      flags.a ? `PortfolioOS ${profile.host} 2.0 phosphor x86_64` : 'PortfolioOS',
  },

  uptime: {
    description: 'How long you have been here',
    run: (_, ctx) => `up ${uptime()}, ${ctx.horror ? '2 users' : '1 user'}`,
  },

  date: {
    description: 'Print the date and time',
    run: () => new Date().toString(),
  },

  env: {
    description: 'Print environment variables',
    run: (_, ctx) =>
      Object.entries({
        USER: profile.user,
        HOME: ctx.fs.home,
        PWD: ctx.fs.cwd,
        TERM: ctx.theme,
        LANG: navigator.language,
      })
        .map((pair) => pair.join('='))
        .join('\n'),
  },

  history: {
    description: 'Commands you have typed',
    run: (_, ctx) =>
      ctx.history.map((line, i) => `${String(i + 1).padStart(4)}  ${line}`).join('\n'),
  },

  which: {
    description: 'Check if a command exists',
    usage: 'which <command>',
    run({ args: [name] }, ctx) {
      if (!name) throw new ShellError('missing command name');
      const alias = ctx.commands.aliases.get(name);
      if (alias) return `${name}: alias for ${alias.join(' ')}`;
      if (ctx.commands.get(name)) return `/bin/${name}`;
      ctx.error(`which: ${name}: not found`);
    },
  },

  alias: {
    description: 'List shortcuts',
    run: (_, ctx) =>
      [...ctx.commands.aliases].map(([name, argv]) => `${name}='${argv.join(' ')}'`).join('\n'),
  },

  man: {
    description: 'Explain a command',
    usage: 'man <command>',
    run({ args: [name] }, ctx) {
      if (!name) throw new ShellError('which manual page?');
      const command = ctx.commands.get(name);
      if (!command) throw new ShellError(`no manual entry for ${name}`);
      return html`<b>${command.name}</b>  ${command.description}\n\n  ${command.usage}${command.manual && `\n\n${command.manual.replace(/^/gm, '  ')}`}`;
    },
  },

  neofetch: {
    description: 'This machine at a glance',
    run: (_, ctx) =>
      html`<div class="fetch"><pre>${LOGO}</pre>\n${rows([
        [html`<b>User</b>`, `${profile.user}@${profile.host}`],
        [html`<b>Role</b>`, `${profile.role} at ${profile.company}`],
        [html`<b>Up</b>`, uptime()],
        [html`<b>Tube</b>`, ctx.theme],
        [html`<b>Window</b>`, `${window.innerWidth} x ${window.innerHeight}`],
        [html`<b>Browser</b>`, browser()],
      ])}</div>`,
  },
} satisfies CommandGroup;
