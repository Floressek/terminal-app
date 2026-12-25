import { ROOM_EGGS, type FindId } from '../data/eggs';
import horror from '../data/horror';
import quotes from '../data/quotes';
import type { ThemeName } from '../data/themes';
import { diagram, ENDGAME, solution } from '../games/endgame';
import type { Command, CommandContext, CommandGroup, CommandInput } from '../shell/command';
import { ShellError } from '../shell/errors';
import { sleep } from '../shell/run';
import { pick } from '../utils/formatting';
import { cmd, html, rows } from '../utils/markup';
import vim from './vim';

const ip = () => Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 253)).join('.');

const COW = String.raw`        \   ^__^
         \  (oo)\_______
            (__)\       )\/\
                ||----w |
                ||     ||`;

const CUP = String.raw`      ( (
       ) )
    .______.
    |      |]
    \      /
     '----'`;

const TRAIN = String.raw`      ====        ________
  _D _|  |_______/        \__I_I__
   |(_)---  |   H\________/ |   |
   /     |  |   H  |  |     |   |
  |      |  |   H  |__--------------
  |/ |   |-----------I_____I [][] []
 =| o |=-~~\  /~~\  /~~\  /~~\ ____Y
  \_/      \O=====O=====O=====O_/`;

const FORTUNES = [
  'Your next commit will break nothing. Just kidding.',
  'You will rename a variable today and regret it tomorrow.',
  'Today is a good day to refactor. Tomorrow will be too late.',
  'The stack overflow you seek is within yourself.',
  'You will find a semicolon in an unexpected place.',
];

const pill = (color: string, theme: ThemeName, text: string): Command => ({
  hidden: true,
  description: `Take the ${color} pill`,
  usage: `${color} pill`,
  run({ args }, ctx) {
    if (args[0] !== 'pill') throw new ShellError(`${color} what?`);
    ctx.setTheme(theme);
    return text;
  },
});

const snake = (_: CommandInput, ctx: CommandContext) => ctx.show('snake');

export default {
  vim: { description: 'Open vim. Getting out is on you', run: (_, ctx) => ctx.enter(vim) },

  matrix: {
    description: 'Wake up',
    async *run(_, ctx) {
      ctx.setTheme('hacker');
      for (const [ms, line] of [
        [500, 'Wake up, Neo...'],
        [1400, 'The Matrix has you.'],
        [1400, 'Follow the white rabbit.'],
        [1200, 'Knock, knock.'],
      ] as const) {
        await sleep(ms, ctx.signal);
        yield line;
      }
      await sleep(500, ctx.signal);
      yield html`${cmd('red pill')}  ${cmd('blue pill')}`;
    },
  },

  red: pill('red', 'hacker', 'You stay in Wonderland. The room is green now, look up.'),

  blue: pill(
    'blue',
    'default',
    'The story ends. You wake up and believe whatever you want to believe.',
  ),

  chess: {
    description: 'The position on the board next to you',
    usage: 'chess [--solution]',
    run: ({ flags }) =>
      flags.solution
        ? solution(ENDGAME)
        : html`<pre>${diagram(ENDGAME)}</pre>\nWhite to move and draw. ${ENDGAME.source}.\nThe king looks two squares too slow for both jobs. ${cmd('chess --solution', 'solution')}`,
  },

  quote: {
    description: 'Something a programmer once said',
    run() {
      const { text, author } = pick(quotes);
      return html`${text}\n<i>${author}</i>`;
    },
  },

  hack: {
    description: 'Hack the planet',
    async *run(_, ctx) {
      const target = pick([
        'the Gibson',
        'a toaster',
        'the coffee machine',
        'localhost',
        'your fridge',
      ]);
      for (const line of [
        `Target: ${target} (${ip()})`,
        'Scanning ports: 22, 80, 443, 8080',
        'Bypassing the firewall by asking politely',
        '[########............] 40%  cracking RSA-4096',
        '[################....] 80%  still cracking RSA-4096',
        '[####################] 100% password was "password"',
        `${target} noticed. Connection closed.`,
      ]) {
        yield line;
        await sleep(750, ctx.signal);
      }
    },
  },

  ping: {
    description: 'Ping a host, or pretend to',
    usage: 'ping [host]',
    async *run({ args: [host = 'floresek.com'] }, ctx) {
      yield `PING ${host} (${ip()})`;
      const times: number[] = [];
      for (let i = 1; i <= 4; i++) {
        await sleep(700, ctx.signal);
        const time = 10 + Math.random() * 40;
        times.push(time);
        yield `64 bytes from ${host}: seq=${i} time=${time.toFixed(1)} ms`;
      }
      yield `4 sent, 4 received, fastest ${Math.min(...times).toFixed(1)} ms`;
    },
  },

  coffee: {
    description: 'Take a break',
    run(_, ctx) {
      ctx.use('coffee');
      return html`<pre>${CUP}</pre>`;
    },
  },

  lamp: {
    description: 'Switch the desk lamp on or off',
    run(_, ctx) {
      ctx.use('lamp');
      return 'Click.';
    },
  },

  snake: { description: 'A python that eats tokens', run: snake },

  python: { hidden: true, description: 'The other python', run: snake },

  cowsay: {
    description: 'A cow says it for you',
    usage: 'cowsay [text]',
    run({ argv, stdin }) {
      const lines = (argv.join(' ') || stdin || 'Moo.').split('\n');
      const width = Math.max(...lines.map((line) => line.length));
      const edge = '-'.repeat(width + 2);
      return html`<pre>${[` ${edge}`, ...lines.map((line) => `| ${line.padEnd(width)} |`), ` ${edge}`, COW].join('\n')}</pre>`;
    },
  },

  sl: {
    hidden: true,
    description: 'You meant ls',
    run: () => html`<pre>${TRAIN}</pre>\nYou meant ${cmd('ls')}, didn't you?`,
  },

  fortune: {
    description: 'What the day will bring',
    run: (_, ctx) => pick(ctx.horror ? horror.fortunes : FORTUNES),
  },

  konami: {
    hidden: true,
    description: '+30 lives',
    run: () => '+30 lives. You know your classics.',
  },

  sudo: {
    hidden: true,
    description: 'Run as root',
    usage: 'sudo <command>',
    async *run({ argv }, ctx) {
      const line = argv.join(' ');
      if (line === 'make me a sandwich') {
        yield 'Okay.';
        return;
      }
      if (!/^rm -(rf|fr) \/\*?$/.test(line))
        throw new ShellError(
          `${ctx.user} is not in the sudoers file. This incident will be reported.`,
        );
      for (const path of [
        '/etc/passwd',
        '/var/log/syslog',
        `${ctx.fs.home}/thesis.md`,
        `${ctx.fs.home}/projects`,
        '/bin',
        '/lib',
        '/power',
      ]) {
        yield `removed ${path}`;
        await sleep(260, ctx.signal);
      }
      await ctx.cutPower();
      yield 'Just kidding. Everything is still here, only the bulb is a bit older.';
    },
  },

  'easter-eggs': {
    page: true,
    description: 'What is hidden in here, and how much of it you have found',
    run(_, ctx) {
      const isFound = ({ id }: { id: FindId }) => ctx.found.includes(id);
      const count = ROOM_EGGS.filter(isFound).length;
      return html`<h3>In the room, ${count} of ${ROOM_EGGS.length} found</h3>
${rows(ROOM_EGGS.map((egg) => (isFound(egg) ? [html`<b>${egg.name}</b>`, 'found'] : [html`<i>?</i>`, html`<i>${egg.hint}</i>`])))}
<h3>In here</h3>
<p>${['snake', 'matrix', 'chess', 'vim', 'sudo rm -rf /', 'sudo make me a sandwich', 'cat', 'cowsay hi', 'sl', 'konami', 'horror'].map((line) => html`${cmd(line)}  `)}</p>`;
    },
  },
} satisfies CommandGroup;
