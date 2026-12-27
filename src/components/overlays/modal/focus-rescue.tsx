'use client';

import { useLayoutEffect, type RefObject } from 'react';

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
 * Base UI returns focus to the button that opened the dialog. When that button
 * is gone by then (the dialog deleted its row), focus would be left on <body>:
 * this moves it to the closest thing still there.
 */
export function FocusRescue({ opener }: { opener: RefObject<Element | null> }) {
  useLayoutEffect(() => {
    // Read before the dialog takes focus. Safari does not focus a clicked
    // button, so there the trigger Base UI reported stands in.
    const active = document.activeElement;
    const from = active && active !== document.body ? active : opener.current;
    // The opener and everything around it, which is gone only in part.
    const path: HTMLElement[] = [];
    for (let node = from; node && node !== document.body; node = node.parentElement) {
      path.push(node as HTMLElement);
    }

    return () => {
      if (path.length === 0) return;
      // After Base UI has tried.
      setTimeout(() => {
        if (path[0]!.isConnected || document.activeElement !== document.body) return;
        const around = path.filter((node) => node.isConnected);
        if (around.some(focusWithin)) return;
        // Nothing to Tab to nearby: the closest container stands in, this once.
        // With none left, the whole view was replaced and focus is not ours.
        const stand = around[0];
        if (!stand) return;
        stand.setAttribute('tabindex', '-1');
        stand.addEventListener('blur', () => stand.removeAttribute('tabindex'), { once: true });
        stand.focus();
      });
    };
  }, [opener]);

  return null;
}
