import { useEffect } from 'react';

/** Keeps --visible-height at what the on-screen keyboard leaves free. */
export function useVisibleHeight() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const fit = () =>
      document.documentElement.style.setProperty('--visible-height', `${viewport.height}px`);
    viewport.addEventListener('resize', fit);
    return () => viewport.removeEventListener('resize', fit);
  }, []);
}
