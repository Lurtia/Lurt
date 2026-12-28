'use client';

import { useCallback } from 'react';

/**
 * Makes a box a Tab stop while it scrolls, so the keyboard can reach what does
 * not fit. Safari does not do this by itself. With `sideways` it counts what
 * does not fit across, too.
 */
export function useScrollTabStop({ sideways = false }: { sideways?: boolean } = {}) {
  return useCallback(
    (box: HTMLElement | null) => {
      if (!box || typeof ResizeObserver !== 'function') return;

      const update = () => {
        // Growing to fit what is in it: it does not scroll, it only is not there yet.
        if (box.hasAttribute('data-resizing')) return;
        const over = sideways && box.scrollWidth > box.clientWidth;
        if (over || box.scrollHeight > box.clientHeight) box.setAttribute('tabindex', '0');
        // Taking it from a box that has focus would drop the focus on <body>.
        else if (box !== box.ownerDocument.activeElement) box.removeAttribute('tabindex');
      };
      const resize = new ResizeObserver(update);
      resize.observe(box);
      const mutation = new MutationObserver(update);
      mutation.observe(box, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'hidden', 'open', 'data-resizing'],
      });
      // What grows inside without changing a node: a panel opening, an image.
      box.addEventListener('transitionend', update);
      box.addEventListener('load', update, true);
      box.addEventListener('blur', update);

      return () => {
        resize.disconnect();
        mutation.disconnect();
        box.removeEventListener('transitionend', update);
        box.removeEventListener('load', update, true);
        box.removeEventListener('blur', update);
      };
    },
    [sideways],
  );
}
