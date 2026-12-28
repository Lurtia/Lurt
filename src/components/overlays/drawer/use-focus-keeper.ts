'use client';

import { useCallback } from 'react';

/**
 * Keeps focus in the drawer when what had it there is removed: Firefox and
 * Safari report nothing then, and it is left on <body>. Give the returned ref to
 * a direct child of the popup.
 */
export function useFocusKeeper() {
  return useCallback((child: HTMLElement | null) => {
    const popup = child?.parentElement;
    if (!popup) return;

    let last: Element | null = null;
    const remember = (event: Event) => {
      last = event.target as Element;
    };
    popup.addEventListener('focusin', remember);
    const mutation = new MutationObserver(() => {
      if (last && !last.isConnected && popup.ownerDocument.activeElement === popup.ownerDocument.body) {
        popup.focus();
      }
    });
    mutation.observe(popup, { subtree: true, childList: true });

    return () => {
      popup.removeEventListener('focusin', remember);
      mutation.disconnect();
    };
  }, []);
}
