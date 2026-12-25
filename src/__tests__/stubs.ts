import { vi } from 'vitest';
import type { PageTools } from '../shell/command';

export const createPage = (): PageTools => ({
  theme: 'default',
  setTheme: vi.fn(),
  horror: false,
  setHorror: vi.fn(),
  sound: false,
  setSound: vi.fn(),
  found: [],
  use: vi.fn(),
  cutPower: vi.fn(),
  exit: vi.fn(),
});
