'use client';

import { useCallback, useLayoutEffect, type RefObject } from 'react';

const focusable = 'a[href], button, input, select, textarea, [tabindex]';

/** What marks an element, or what is around it, as on its way out. */
const leaving = ['inert', 'data-ending-style', 'data-exiting', 'data-leaving'];

/** Removed already, or about to be. */
const goes = (element: Element) =>
  !element.isConnected || element.closest(leaving.map((name) => `[${name}]`).join()) !== null;

/** Focuses the first Tab stop inside `scope`; false if there is none. */
function focusWithin(scope: HTMLElement) {
  for (const element of scope.querySelectorAll<HTMLElement>(focusable)) {
    if (element.tabIndex < 0 || element.matches(':disabled') || goes(element)) continue;
    element.focus();
    if (element.ownerDocument.activeElement === element) return true;
  }
  return false;
}

/**
 * Keeps focus in the dialog when what had it there is removed, such as a "Back"
 * button on the first step: Firefox and Safari report nothing then, and it is
 * left on <body>. Give the returned ref to a direct child of the popup.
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
      const { activeElement, body } = popup.ownerDocument;
      // Without the option, a dialog taller than the screen would scroll.
      if (last && !last.isConnected && activeElement === body) popup.focus({ preventScroll: true });
    });
    mutation.observe(popup, { subtree: true, childList: true });

    return () => {
      popup.removeEventListener('focusin', remember);
      mutation.disconnect();
    };
  }, []);
}

/**
 * Moves focus on once `held`, which has it or has just lost it, is gone or on
 * its way out, however long that takes. Stops when focus goes elsewhere.
 */
function whenGone(held: HTMLElement, rescue: () => void) {
  const page = held.ownerDocument;
  const look = () => {
    const active = page.activeElement;
    const dropped = !active || active === page.body;
    if (!goes(held)) {
      if (active !== held) stop();
      return;
    }
    stop();
    if (dropped || active === held) rescue();
  };
  // After the browser has moved focus on.
  const later = () => setTimeout(look);
  const changes = new MutationObserver(look);
  const stop = () => {
    changes.disconnect();
    held.removeEventListener('focusout', later);
  };
  changes.observe(page.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: leaving,
  });
  held.addEventListener('focusout', later);
  look();
}

/**
 * Base UI returns focus to the button that opened the dialog. When that button
 * is gone by then (the dialog deleted its row), or goes later, focus would be
 * left on <body>: this moves it to the closest thing still there.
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
      const held = path[0];
      if (!held) return;
      const rescue = () => {
        const around = path.filter((node) => !goes(node));
        if (around.some(focusWithin)) return;
        // Nothing to Tab to nearby: the closest container stands in, this once.
        // With none left, the whole view was replaced and focus is not ours.
        const stand = around[0];
        if (!stand) return;
        if (!stand.hasAttribute('tabindex')) {
          stand.setAttribute('tabindex', '-1');
          stand.addEventListener('blur', () => stand.removeAttribute('tabindex'), { once: true });
        }
        stand.focus();
      };
      // After Base UI has tried, and after a component around the button that
      // knows a better place, such as a table, has had its frame.
      requestAnimationFrame(() =>
        setTimeout(() => {
          // Not once the page itself is gone, as jsdom is after a test.
          if (typeof MutationObserver !== 'undefined') whenGone(held, rescue);
        }),
      );
    };
  }, [opener]);

  return null;
}
