'use client';

import { useCallback, type RefObject } from 'react';

const focusable = 'a[href], button, input, select, textarea, [tabindex]';

/** Focuses the first Tab stop inside `scope`; false if there is none. */
function focusWithin(scope: HTMLElement) {
  for (const element of scope.querySelectorAll<HTMLElement>(focusable)) {
    if (element.tabIndex < 0 || element.matches(':disabled') || element.closest('[inert]')) continue;
    element.focus();
    if (element.ownerDocument.activeElement === element) return true;
  }
  return false;
}

/**
 * Keeps focus off <body> when what had it is removed: something in the drawer
 * (Firefox and Safari report nothing then), or the button that opened it.
 * Give the returned ref to a direct child of the popup.
 */
export function useFocusRescue(opener: RefObject<Element | null>) {
  return useCallback(
    (child: HTMLElement | null) => {
      const popup = child?.parentElement;
      if (!popup) return;
      const document = popup.ownerDocument;

      // The opener and everything around it, which may later be gone in part.
      // Read before the drawer takes focus; Safari does not focus a clicked
      // button, so there the trigger stands in.
      const active = document.activeElement;
      const from = opener.current ?? (active !== document.body ? active : null);
      const path: HTMLElement[] = [];
      for (let node = from; node && node !== document.body; node = node.parentElement) {
        path.push(node as HTMLElement);
      }

      let last: Element | null = null;
      const remember = (event: Event) => {
        last = event.target as Element;
      };
      popup.addEventListener('focusin', remember);
      const mutation = new MutationObserver(() => {
        if (last && !last.isConnected && document.activeElement === document.body) popup.focus();
      });
      mutation.observe(popup, { subtree: true, childList: true });

      return () => {
        popup.removeEventListener('focusin', remember);
        mutation.disconnect();
        if (path.length === 0) return;
        // After Base UI has tried.
        setTimeout(() => {
          if (path[0]!.isConnected || document.activeElement !== document.body) return;
          const around = path.filter((node) => node.isConnected);
          if (around.some(focusWithin)) return;
          // Nothing to Tab to nearby: the closest container stands in, this once.
          const stand = around[0] ?? document.body;
          stand.setAttribute('tabindex', '-1');
          stand.addEventListener('blur', () => stand.removeAttribute('tabindex'), { once: true });
          stand.focus();
        });
      };
    },
    [opener],
  );
}
