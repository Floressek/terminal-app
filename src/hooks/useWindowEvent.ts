import { useEffect, useEffectEvent } from 'react';

/** A window listener that is added once and always calls the latest handler. */
export function useWindowEvent<Type extends keyof WindowEventMap>(
  type: Type,
  handler: (event: WindowEventMap[Type]) => void,
  active = true,
) {
  const handle = useEffectEvent(handler);
  useEffect(() => {
    if (!active) return undefined;
    const listener = (event: WindowEventMap[Type]) => handle(event);
    window.addEventListener(type, listener);
    return () => window.removeEventListener(type, listener);
  }, [type, active]);
}
