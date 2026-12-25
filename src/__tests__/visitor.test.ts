import { expect, test } from 'vitest';
import { meaningOf } from '../hooks/useVisitor';
import type { Page } from '../page';
import createKonami from '../utils/konami';

const press = (key: string, stage: Page['stage'], { looking = false, repeat = false } = {}) =>
  meaningOf({ key, repeat }, { stage, looking });

test('the same key means different things along the way', () => {
  expect(press('Enter', 'walk')).toBe('hold');
  expect(press('Enter', 'desk')).toBe('sit');
  expect(press('Enter', 'desk', { looking: true })).toBe('stepBack');
  expect(press('Enter', 'sitting')).toBeNull();
});

test('any key wakes the machine, but not one that is being held or only modifies', () => {
  expect(press('x', 'desk')).toBe('sit');
  expect(press('x', 'desk', { repeat: true })).toBeNull();
  expect(press('Shift', 'desk')).toBeNull();
  expect(press('s', 'desk')).toBe('wander');
});

test('the code completes once, and its letters are not "any key"', () => {
  const konami = createKonami();
  const arrows = ['Up', 'Up', 'Down', 'Down', 'Left', 'Right', 'Left', 'Right'];
  arrows.forEach((way) => expect(konami(`Arrow${way}`).closing).toBe(false));
  expect(konami('b')).toEqual({ complete: false, closing: true });
  expect(konami('a')).toEqual({ complete: true, closing: true });
  expect(konami('a')).toEqual({ complete: false, closing: false });
});
