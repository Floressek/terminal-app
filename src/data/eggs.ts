/** What can be found in the room. `easter-eggs` shows the hints of the ones still missing. */
export const ROOM_EGGS = [
  { id: 'chess', name: 'The endgame', hint: 'Someone left a position on the board.' },
  { id: 'coffee', name: 'The mug', hint: 'The machine complains that something is missing.' },
  { id: 'hangboard', name: 'Repeaters', hint: 'Seven seconds on, three off.' },
  { id: 'map', name: 'The way up', hint: 'The mountain on the wall has no route yet.' },
  { id: 'lamp', name: 'The stars', hint: 'Some things only glow after the light goes out.' },
  { id: 'box', name: "Schrödinger's cat", hint: 'It is in the box, and it is not.' },
  { id: 'disk', name: 'SNAKE.EXE', hint: 'Software used to come on these.' },
  { id: 'konami', name: 'Thirty lives', hint: 'Up, up, down, down. You know the rest.' },
] as const satisfies readonly { id: string; name: string; hint: string }[];

export type FindId = (typeof ROOM_EGGS)[number]['id'];
export type EggId = Exclude<FindId, 'konami'>;
