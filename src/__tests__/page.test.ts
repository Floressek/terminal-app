import { expect, test } from 'vitest';
import { initialPage, reducePage, type PageEvent } from '../page';

const after = (...events: PageEvent[]) => events.reduce(reducePage, initialPage);

test('sitting down wakes the machine, for good', () => {
  const seated = after(
    { type: 'stage', stage: 'walk', glass: null },
    { type: 'stage', stage: 'sitting', glass: null },
  );
  expect(seated).toMatchObject({ awake: true, moved: true });
  expect(reducePage(seated, { type: 'stage', stage: 'desk', glass: null }).awake).toBe(true);
});

test('nothing stays hovered when the visitor moves on, but a resize changes nothing', () => {
  const pointing = after(
    { type: 'stage', stage: 'desk', glass: null },
    { type: 'hover', label: 'Lamp' },
  );
  expect(reducePage(pointing, { type: 'stage', stage: 'desk', glass: null }).hover).toBe('Lamp');
  expect(reducePage(pointing, { type: 'stage', stage: 'sitting', glass: null }).hover).toBeNull();
});

test('without a room there is only the terminal', () => {
  expect(after({ type: 'skip' }, { type: 'no-room' })).toMatchObject({
    stage: 'terminal',
    glass: null,
    hasRoom: false,
    awake: true,
  });
});

test('finds count once, and events that change nothing keep the same state', () => {
  const found = after({ type: 'found', id: 'lamp' }, { type: 'found', id: 'map' });
  expect(found.found).toEqual(['lamp', 'map']);
  expect(reducePage(found, { type: 'found', id: 'lamp' })).toBe(found);
  expect(reducePage(found, { type: 'hover', label: null })).toBe(found);
});
