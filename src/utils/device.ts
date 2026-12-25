const matches = (query: string) => window.matchMedia(query).matches;

export const isTouch = () => matches('(pointer: coarse)');
export const hasMouse = () => matches('(hover: hover) and (pointer: fine)');
export const prefersCalm = () => matches('(prefers-reduced-motion: reduce)');
