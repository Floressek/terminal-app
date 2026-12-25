export interface Theme {
  text: string;
  bright: string;
  dim: string;
  back: string;
  light: string;
}

/** One phosphor colour per theme. `light` is what the screen throws into the room. */
export const THEMES = {
  default: {
    text: '#64ffda',
    bright: '#e2fff8',
    dim: '#46a892',
    back: '#03100d',
    light: '#3fe0bd',
  },
  hacker: { text: '#3dff6e', bright: '#dcffe4', dim: '#2ba34a', back: '#020b04', light: '#22e34f' },
  retro: { text: '#ffd257', bright: '#fff6d8', dim: '#b9a36a', back: '#0c0f5c', light: '#5561ff' },
  synthwave: {
    text: '#ff8cf0',
    bright: '#ffe9fd',
    dim: '#b66bc0',
    back: '#16032c',
    light: '#e33bff',
  },
} satisfies Record<string, Theme>;

export type ThemeName = keyof typeof THEMES;
export const THEME_NAMES = Object.keys(THEMES) as ThemeName[];
export const DEFAULT_THEME: ThemeName = 'default';
export const isThemeName = (name: string): name is ThemeName => Object.hasOwn(THEMES, name);
