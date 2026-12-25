import { useState } from 'react';

/** Browsers can block storage, and then even asking for it throws. */
function withStorage<T>(action: (storage: Storage) => T) {
  try {
    return action(localStorage);
  } catch {
    return null;
  }
}

/** An on/off setting, remembered between visits. `otherwise` counts until the visitor chooses. */
export function useSwitch(name: string, otherwise: boolean) {
  const key = `terminal-app:${name}`;
  const [choice, setChoice] = useState(() => withStorage((storage) => storage.getItem(key)));
  const turn = (on: boolean) => {
    const next = on ? 'on' : 'off';
    setChoice(next);
    withStorage((storage) => storage.setItem(key, next));
  };
  return [choice ? choice === 'on' : otherwise, turn] as const;
}
