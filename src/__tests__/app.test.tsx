import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from '../App';
import type RoomEngine from '../components/Room/engine';
import type { RoomEvent } from '../components/Room/engine';
import Sound from '../components/Room/sound';
import type Visit from '../components/Room/visit';

interface Stub {
  visit: Visit;
  horror: boolean;
  emit: (event: RoomEvent) => void;
  sit(): void;
}

const room = vi.hoisted(() => ({ webgl: true, latest: null as Stub | null }));

vi.mock('../components/Room/engine', async () => {
  const { default: Visit } = await import('../components/Room/visit');
  const { default: Sound } = await import('../components/Room/sound');

  class RoomWithoutPicture implements Stub, Pick<RoomEngine, keyof RoomEngine> {
    sound = new Sound();
    visit = new Visit({ onStage: () => this.report(), onStep() {} });
    emit: (event: RoomEvent) => void;

    constructor(_: HTMLElement, { emit }: { emit: (event: RoomEvent) => void }) {
      if (!room.webgl) throw new Error('No WebGL');
      this.emit = emit;
      room.latest = this;
    }

    report() {
      this.emit({ type: 'stage', stage: this.visit.stage, glass: null });
    }

    start = async () => this.report();
    hold = (on: boolean) => this.visit.hold(on);
    nudge = (distance: number) => this.visit.nudge(distance);
    wander = () => this.visit.wander();
    sit = ({ skip = false } = {}) => this.visit.sit({ atOnce: skip });
    stand = () => this.visit.stand();
    cutPower = async () => {};
    labelAt = () => null;
    tap = () => false;
    look() {}
    use() {}
    stepBack() {}
    startParty() {}
    print() {}
    setTheme() {}
    horror = false;
    setHorror = (on: boolean) => {
      this.horror = on;
    };
    stir() {}
    dispose() {}
  }
  return { default: RoomWithoutPicture };
});

const button = (name: string) => screen.getByRole('button', { name });
const prompt = () => screen.getByRole('textbox', { name: 'Command' });
const wait = (seconds: number) =>
  act(async () => {
    for (let t = 0; t < seconds; t += 1 / 30) room.latest?.visit.update(1 / 30);
  });

beforeEach(() => {
  localStorage.clear();
  room.latest = null;
  room.webgl = true;
});
afterEach(() => {
  vi.restoreAllMocks();
});

test('from the door to the terminal and back, on the keyboard', async () => {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByRole('button', { name: 'Hold the mouse or W to walk' });
  await user.keyboard('{w>}');
  await wait(6);
  await user.keyboard('{/w}');
  expect(button('Turn it on')).toBeInTheDocument();
  await user.keyboard('x');
  await wait(2);
  await user.type(prompt(), 'work{Enter}');
  expect(await screen.findByText(/Lingaro/, { selector: 'a' })).toBeVisible();
  await user.click(button('exit'));
  await wait(2);
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(button('Sit back down')).toBeInTheDocument();
});

test('Skip works before there is a room to skip', async () => {
  const user = userEvent.setup();
  render(<App />);
  expect(room.latest).toBeNull();
  await user.click(button('Skip to the terminal'));
  expect(screen.queryByRole('button', { name: 'Skip to the terminal' })).toBeNull();
  await waitFor(() => expect(room.latest).not.toBeNull());
  await wait(1);
  expect(prompt()).toBeVisible();
});

test('without WebGL the page is the terminal, and there is no way out of it', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  room.webgl = false;
  const user = userEvent.setup();
  render(<App />);
  await waitFor(() => expect(prompt()).toBeVisible());
  expect(screen.queryByRole('button', { name: 'exit' })).toBeNull();
  expect(screen.queryByText(/The hands are not mine/)).toBeNull();
  await user.click(button('certs'));
  expect(await screen.findByRole('heading', { name: 'Certifications' })).toBeVisible();
  await user.type(prompt(), 'echo "<img src=x>"{Enter}');
  expect(await screen.findByText('<img src=x>')).toBeVisible();
});

test('a disk put into the drive opens the terminal with its program', async () => {
  render(<App />);
  await waitFor(() => expect(room.latest).not.toBeNull());
  await act(async () => {
    room.latest?.emit({ type: 'run', command: 'pwd' });
    room.latest?.sit();
  });
  await wait(2);
  expect(await screen.findByText('/home/szymon')).toBeVisible();
});

describe('horror and sound', () => {
  const enter = async () => {
    room.latest = null;
    render(<App />);
    await waitFor(() => expect(room.latest).not.toBeNull());
  };

  test('are on, and the terminal says how to get rid of them', async () => {
    const turned = vi.spyOn(Sound.prototype, 'turn');
    const user = userEvent.setup();
    await enter();
    expect(room.latest?.horror).toBe(true);
    expect(turned).toHaveBeenLastCalledWith(true);
    await user.click(button('Skip to the terminal'));
    await wait(1);
    expect(screen.getByRole('main')).toHaveClass('stage-haunted');
    await user.click(button('horror off'));
    expect(await screen.findByText(/It let go/)).toBeVisible();
    expect(room.latest?.horror).toBe(false);
    expect(screen.getByRole('main')).not.toHaveClass('stage-haunted');
    await user.click(button('sound off'));
    expect(await screen.findByText('Quiet.')).toBeVisible();
    expect(turned).toHaveBeenLastCalledWith(false);
  });

  test('stay the way the visitor wants them, also the next time', async () => {
    const turned = vi.spyOn(Sound.prototype, 'turn');
    const user = userEvent.setup();
    await enter();
    await user.click(button('Horror on'));
    await user.click(button('Sound on'));
    expect(button('Horror off')).toHaveAttribute('aria-pressed', 'false');
    cleanup();
    await enter();
    expect(button('Sound off')).toHaveAttribute('aria-pressed', 'false');
    expect(room.latest?.horror).toBe(false);
    expect(turned).toHaveBeenLastCalledWith(false);
    await user.click(button('Horror off'));
    expect(room.latest?.horror).toBe(true);
  });

  test('work without anywhere to remember it', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Not allowed');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Not allowed');
    });
    const user = userEvent.setup();
    await enter();
    await user.click(button('Horror on'));
    expect(room.latest?.horror).toBe(false);
  });

  test('horror waits to be asked by people who want less motion', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query.includes('reduced-motion') }) as MediaQueryList,
    );
    const user = userEvent.setup();
    await enter();
    expect(room.latest?.horror).toBe(false);
    await user.click(button('Horror off'));
    expect(room.latest?.horror).toBe(true);
  });
});
