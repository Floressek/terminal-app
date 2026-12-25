import { beforeEach, describe, expect, test, vi } from 'vitest';
import commands from '../commands';
import createHome from '../filesystem/home';
import type VirtualFS from '../filesystem/VirtualFS';
import type { CommandContext } from '../shell/command';
import complete from '../shell/complete';
import { parse } from '../shell/parse';
import { execute } from '../shell/run';
import { html, toText } from '../utils/markup';
import { createPage } from './stubs';

let fs: VirtualFS;
let out: string[];
let errors: string[];

async function run(line: string, extra: Partial<CommandContext> = {}) {
  out = [];
  errors = [];
  await execute(line, {
    commands,
    fs,
    history: [],
    user: 'szymon',
    signal: new AbortController().signal,
    print: (value) => out.push(toText(value)),
    error: (value) => errors.push(toText(value)),
    clear: vi.fn(),
    show: vi.fn(),
    enter: vi.fn(),
    ...createPage(),
    ...extra,
  });
  return out.join('\n');
}

beforeEach(() => {
  fs = createHome();
});

describe('parser', () => {
  test('keeps operators inside quotes as text', () => {
    expect(parse('echo "a | b" \'c > d\'')[0]?.stages).toEqual([['echo', 'a | b', 'c > d']]);
  });

  test('treats a lone apostrophe as an apostrophe', () => {
    expect(parse("cowsay it's late")[0]?.stages).toEqual([['cowsay', "it's", 'late']]);
  });

  test('rejects half a pipe', async () => {
    await run('ls |');
    expect(errors[0]).toMatch(/syntax error/);
  });
});

describe('flags that take a value', () => {
  test.each([
    'head -n 2 README.md',
    'head -n2 README.md',
    'head -2 README.md',
    'cat README.md | head -n 2',
  ])('%s', async (line) => {
    expect((await run(line)).split('\n')).toHaveLength(2);
  });
});

describe('files', () => {
  test('find filters by name and type', async () => {
    expect(await run('find . -name *.md -type f')).toContain('./projects/ragx/README.md');
    expect((await run('find projects -type d')).split('\n')).toContain(
      'projects/hangboard-trainer',
    );
  });

  test('moving a file onto itself keeps it', async () => {
    await run('mv README.md .');
    expect(errors[0]).toMatch(/same file/);
    expect(await run('ls')).toContain('README.md');
  });

  test('moves folders and refuses to move one into itself', async () => {
    await run('mv projects work && ls work');
    expect(out.join()).toContain('ragx');
    await run('mv work work/inside');
    expect(errors).toHaveLength(1);
    expect(await run('ls')).toContain('work');
  });

  test('names from Object.prototype are just names', async () => {
    await run('ls constructor');
    expect(errors[0]).toMatch(/No such file/);
    await run('mkdir constructor && ls');
    expect(out.join()).toContain('constructor');
  });

  test('a file is not a folder', async () => {
    await run('cp about.md contact.txt/x');
    expect(errors[0]).toMatch(/Not a directory/);
  });

  test('redirects and appends', async () => {
    await run('echo one > n.txt; echo two >> n.txt');
    expect(await run('cat n.txt | wc -l')).toBe('2');
  });
});

describe('output', () => {
  test('text a visitor types is never HTML', () => {
    expect(html`<b>${'<img src=x onerror=alert(1)>'}</b>`.html).toBe(
      '<b>&lt;img src=x onerror=alert(1)&gt;</b>',
    );
  });

  test('grep highlights without losing or inventing characters', async () => {
    await run('echo "a <b> a" > t; grep a t');
    expect(out.at(-1)).toBe('a <b> a');
  });

  test('&& stops after a failure', async () => {
    expect(await run('cat nope && echo reached')).toBe('');
  });

  test('every listed command has a manual page and is found by which', async () => {
    for (const { name } of commands.all) {
      expect(await run(`man ${name}`)).toContain(name);
      expect(await run(`which ${name}`)).toBe(`/bin/${name}`);
    }
  });

  test('aliases work', async () => {
    expect(await run('ll')).toContain('drwxr-xr-x');
    await run('cd projects && ..');
    expect(fs.cwd).toBe(fs.home);
  });
});

test('horror comes in the dark, and leaves without a fuss', async () => {
  const [setHorror, cutPower] = [vi.fn(), vi.fn()];
  await run('horror', { setHorror, cutPower });
  expect(setHorror).toHaveBeenCalledWith(true);
  expect(cutPower).toHaveBeenCalledOnce();
  expect(await run('horror', { horror: true, setHorror, cutPower })).toMatch(/let go/);
  expect(setHorror).toHaveBeenLastCalledWith(false);
  expect(await run('horror on', { horror: true, setHorror })).toMatch(/already/);
  await run('horror maybe');
  expect(errors[0]).toMatch(/on or off/);
});

test('Tab completes commands and paths', () => {
  const shell = { commands, fs };
  expect(complete('neof', shell).input).toBe('neofetch ');
  expect(complete('cat proj', shell).input).toBe('cat projects/');
  expect(complete('cat projects/ra', shell).input).toBe('cat projects/ragx/');
  expect(complete('c', shell).options).toContain('certs');
});

test('Ctrl+C interrupts a running command', async () => {
  const controller = new AbortController();
  const running = run('ping', { signal: controller.signal });
  controller.abort();
  await running;
  expect(out).toHaveLength(1);
});
