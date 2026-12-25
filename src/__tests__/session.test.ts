import { beforeEach, expect, test, vi } from 'vitest';
import commands from '../commands';
import createHome from '../filesystem/home';
import Session from '../shell/session';
import { toText } from '../utils/markup';
import { createPage } from './stubs';

const page = createPage();
let session: Session;
const shown = () => session.read().lines.map(({ value }) => toText(value));

beforeEach(() => {
  session = new Session({ commands, fs: createHome(), user: 'szymon' });
});

test('keeps what was typed next to what came out, and remembers it', async () => {
  await session.submit('cd projects', page);
  await session.submit('pwd', page);
  expect(shown()).toEqual(['cd projects', 'pwd', '/home/szymon/projects']);
  expect(session.read()).toMatchObject({
    history: ['cd projects', 'pwd'],
    place: '~/projects',
    busy: false,
  });
});

test('long answers start a page of their own, short ones do not', async () => {
  await session.submit('about', page);
  await session.submit('pwd', page);
  const { lines } = session.read();
  expect(lines.flatMap((line) => (line.kind === 'in' ? [line.top] : []))).toEqual([true, false]);
});

test('tells its listeners, with a new screen every time', () => {
  const before = session.read();
  const listener = vi.fn();
  const stop = session.subscribe(listener);
  session.clear();
  expect(listener).toHaveBeenCalledOnce();
  expect(session.read()).not.toBe(before);
  stop();
  session.clear();
  expect(listener).toHaveBeenCalledOnce();
});

test('runs one command at a time, and Ctrl+C ends it', async () => {
  const running = session.submit('ping', page);
  await vi.waitFor(() => expect(shown()).toHaveLength(2));
  await session.submit('pwd', page);
  expect(session.read().busy).toBe(true);
  session.interrupt();
  await running;
  expect(session.read().busy).toBe(false);
  expect(shown()).toEqual(['ping', expect.stringMatching(/^PING/), '^C']);
});

test('vim answers everything until the visitor finds the way out', async () => {
  await session.submit('vim', page);
  expect(session.read().program?.name).toBe('vim');
  await session.submit('ls', page);
  expect(shown().at(-1)).toBe('-- INSERT -- ls');
  await session.submit(':q', page);
  expect(session.read().program).not.toBeNull();
  await session.submit(':q!', page);
  expect(session.read().program).toBeNull();
  await session.submit('pwd', page);
  expect(shown().at(-1)).toBe('/home/szymon');
  expect(session.read().history).toEqual(['vim', 'pwd']);
});

test('what the page offers reaches the commands', async () => {
  const setTheme = vi.fn();
  const use = vi.fn();
  await session.submit('theme retro && lamp', { ...page, setTheme, use });
  expect(setTheme).toHaveBeenCalledWith('retro');
  expect(use).toHaveBeenCalledWith('lamp');
});

test('the snapshot for the glass is plain text', async () => {
  await session.submit('certs', page);
  const lines = session.snapshot();
  expect(lines).toContain('~$ certs');
  expect(lines.join()).not.toMatch(/[<>]/);
});
