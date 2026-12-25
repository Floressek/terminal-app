import type { FsNode } from '../filesystem/VirtualFS';
import type { Command, CommandContext, CommandGroup, CommandInput } from '../shell/command';
import { ShellError } from '../shell/errors';
import { formatDate } from '../utils/formatting';
import { html, join, type Output } from '../utils/markup';

const CAT = String.raw` /\_/\
( o.o )
 > ^ <`;

interface Entry {
  name: string;
  node: FsNode;
}

const nameOf = ({ name, node }: Entry) => (node.type === 'dir' ? html`<b>${name}/</b>` : name);
const sizeOf = (node: FsNode) => (node.type === 'dir' ? 4096 : node.content.length);

function read({ args, stdin }: Pick<CommandInput, 'args' | 'stdin'>, ctx: CommandContext) {
  if (args.length) return args.map((path) => ctx.fs.read(path)).join('\n');
  if (stdin === undefined) throw new ShellError('missing file');
  return stdin;
}

const slice = (
  name: string,
  description: string,
  pick: (lines: string[], count: number) => string[],
): Command => ({
  description,
  usage: `${name} [-n lines] [file]`,
  values: 'n',
  run(input, ctx) {
    const { n = '10' } = input.flags;
    const count = Number.parseInt(String(n), 10);
    if (!(count > 0)) throw new ShellError(`not a number of lines: ${n}`);
    return pick(read(input, ctx).split('\n'), count).join('\n');
  },
});

const TYPES: Partial<Record<string, FsNode['type']>> = { f: 'file', d: 'dir' };

function need(arg: string | undefined, what: string) {
  if (arg === undefined) throw new ShellError(`missing ${what}`);
  return arg;
}

export default {
  ls: {
    description: 'List a folder',
    usage: 'ls [-la] [path]',
    manual: '-l  one entry per line, with size\n-a  show hidden files',
    run({ args, flags }, ctx) {
      const entries = ctx.fs.list(args[0], { all: Boolean(flags.a) });
      if (!flags.l) return join(entries.map(nameOf), '  ');
      const date = formatDate(new Date());
      return join(
        entries.map(({ name, node }) => {
          const mode = node.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--';
          return html`<i>${mode} ${String(sizeOf(node)).padStart(5)} ${date}</i> ${nameOf({ name, node })}`;
        }),
      );
    },
  },

  cd: {
    description: 'Change folder',
    usage: 'cd [path]',
    manual: '~   home\n..  one level up\n-   back to where you were',
    run: ({ argv }, ctx) => ctx.fs.cd(argv[0]),
  },

  pwd: { description: 'Print the current folder', run: (_, ctx) => ctx.fs.cwd },

  cat: {
    description: 'Show a file',
    usage: 'cat [-n] <file...>',
    manual: '-n  number the lines',
    run(input, ctx) {
      if (!input.args.length && input.stdin === undefined)
        return html`<pre>${CAT}</pre>\nThat kind of cat. For files: cat README.md`;
      const text = read(input, ctx);
      if (!input.flags.n) return text;
      return text
        .split('\n')
        .map((line, i) => `${String(i + 1).padStart(4)}  ${line}`)
        .join('\n');
    },
  },

  tree: {
    description: 'Show folders as a tree',
    usage: 'tree [path]',
    run({ args }, ctx) {
      const [root = '.'] = args;
      const lines: Output[] = [html`<b>${root}</b>`];
      const count = { dir: 0, file: 0 };
      const draw = (path: string, indent: string) => {
        const entries = ctx.fs.list(path);
        entries.forEach(({ name, node }, i) => {
          const last = i === entries.length - 1;
          count[node.type]++;
          lines.push(html`<i>${indent}${last ? '└─ ' : '├─ '}</i>${nameOf({ name, node })}`);
          if (node.type === 'dir') draw(`${path}/${name}`, indent + (last ? '   ' : '│  '));
        });
      };
      if (ctx.fs.node(root).type === 'dir') draw(root, '');
      return join([...lines, '', `${count.dir} folders, ${count.file} files`]);
    },
  },

  find: {
    description: 'Find files by name or type',
    usage: 'find [path] [-name pattern] [-type f|d]',
    manual: 'find . -name *.md\nfind projects -type d',
    run({ argv }, ctx) {
      const option = (flag: string) =>
        argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined;
      const start = argv[0] && !argv[0].startsWith('-') ? argv[0] : '.';
      const pattern = option('-name');
      const type = TYPES[option('-type') ?? ''];
      const glob =
        pattern &&
        new RegExp(
          `^${pattern
            .replace(/[.+^${}()|[\]\\]/g, '\\$&')
            .replace(/\*/g, '.*')
            .replace(/\?/g, '.')}$`,
        );
      const found: string[] = [];
      ctx.fs.walk(start, (path, node) => {
        if (type && node.type !== type) return;
        if (glob && !glob.test(path.split('/').at(-1) ?? '')) return;
        found.push(path);
      });
      return found.join('\n');
    },
  },

  grep: {
    description: 'Search in files or in piped text',
    usage: 'grep [-inc] <pattern> [file...]',
    manual: '-i  ignore case\n-n  show line numbers\n-c  only count the matches',
    run({ args: [pattern, ...paths], flags, stdin }, ctx) {
      if (!pattern) throw new ShellError('missing pattern');
      let match: RegExp;
      try {
        match = new RegExp(pattern, flags.i ? 'gi' : 'g');
      } catch {
        throw new ShellError(`not a valid pattern: ${pattern}`);
      }
      const hits: Output[] = [];
      read({ args: paths, stdin }, ctx)
        .split('\n')
        .forEach((line, i) => {
          const found = [...line.matchAll(match)].filter(([text]) => text);
          if (!found.length) return;
          let from = 0;
          const parts = found.flatMap(({ 0: text, index }) => {
            const before = line.slice(from, index);
            from = index + text.length;
            return [before, html`<mark>${text}</mark>`];
          });
          hits.push(html`${flags.n && html`<i>${i + 1}:</i>`}${parts}${line.slice(from)}`);
        });
      if (flags.c) return String(hits.length);
      return hits.length ? join(hits) : undefined;
    },
  },

  head: slice('head', 'First lines of a file', (lines, count) => lines.slice(0, count)),

  tail: slice('tail', 'Last lines of a file', (lines, count) => lines.slice(-count)),

  wc: {
    description: 'Count lines, words and characters',
    usage: 'wc [-lwc] [file]',
    run(input, ctx) {
      const text = read(input, ctx);
      const counts = {
        l: text ? text.split('\n').length : 0,
        w: text.split(/\s+/).filter(Boolean).length,
        c: text.length,
      };
      const all = Object.keys(counts) as (keyof typeof counts)[];
      const wanted = all.filter((key) => input.flags[key]);
      return (wanted.length ? wanted : all).map((key) => counts[key]).join('  ');
    },
  },

  sort: {
    description: 'Sort lines',
    usage: 'sort [-r] [file]',
    run(input, ctx) {
      const lines = read(input, ctx)
        .split('\n')
        .sort((a, b) => a.localeCompare(b));
      return (input.flags.r ? lines.reverse() : lines).join('\n');
    },
  },

  echo: {
    description: 'Print text, or write it to a file with >',
    usage: 'echo <text> [> file]',
    run: ({ argv }) => argv.join(' '),
  },

  mkdir: {
    description: 'Make a folder',
    usage: 'mkdir [-p] <folder...>',
    run({ args, flags }, ctx) {
      need(args[0], 'folder name');
      args.forEach((path) => ctx.fs.mkdir(path, { parents: Boolean(flags.p) }));
    },
  },

  touch: {
    description: 'Make an empty file',
    usage: 'touch <file...>',
    run({ args }, ctx) {
      need(args[0], 'file name');
      args.forEach((path) => ctx.fs.touch(path));
    },
  },

  rm: {
    description: 'Remove files or folders',
    usage: 'rm [-r] <path...>',
    manual: 'Nothing here is permanent: reload the page and it is all back.',
    run({ args, flags }, ctx) {
      need(args[0], 'path');
      args.forEach((path) => ctx.fs.remove(path, { recursive: Boolean(flags.r || flags.R) }));
    },
  },

  cp: {
    description: 'Copy a file or folder',
    usage: 'cp [-r] <from> <to>',
    run({ args, flags }, ctx) {
      const [from, to] = [need(args[0], 'source'), need(args[1], 'destination')];
      ctx.fs.copy(from, to, { recursive: Boolean(flags.r || flags.R) });
    },
  },

  mv: {
    description: 'Move or rename',
    usage: 'mv <from> <to>',
    run({ args }, ctx) {
      ctx.fs.move(need(args[0], 'source'), need(args[1], 'destination'));
    },
  },
} satisfies CommandGroup;
