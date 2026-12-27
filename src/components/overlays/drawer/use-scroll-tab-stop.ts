'use client';

import { useCallback } from 'react';

/**
 * Makes a box a Tab stop while it scrolls, so the keyboard can reach what does
 * not fit. Safari does not do this by itself.
 */
export function useScrollTabStop() {
  return useCallback((box: HTMLElement | null) => {
    if (!box || typeof ResizeObserver !== 'function') return;

    const update = () => {
      if (box.scrollHeight > box.clientHeight) box.setAttribute('tabindex', '0');
      else box.removeAttribute('tabindex');
    };
    const resize = new ResizeObserver(update);
    resize.observe(box);
    const mutation = new MutationObserver(update);
    mutation.observe(box, { subtree: true, childList: true, characterData: true });

    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, []);
}
