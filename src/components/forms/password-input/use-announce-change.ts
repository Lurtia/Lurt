'use client';

import { useEffect, useRef, type RefObject } from 'react';

/** A pause in the typing: what changes before it is over is not announced. */
const pause = 1000;

// A region of its own, outside the component: it goes in the closest dialog,
// because a modal hides the rest of the page, and first, or Tailwind's space-*
// would give the last child a margin.
function announce(message: string, from: Element) {
  const region = from.ownerDocument.createElement('div');
  region.setAttribute('role', 'status');
  region.className = 'sr-only';
  const dialog = from.closest('dialog, [role="dialog"], [role="alertdialog"]');
  (dialog ?? from.ownerDocument.body).prepend(region);
  // A region that arrives with its text already in it is not announced.
  setTimeout(() => (region.textContent = message), 100);
  setTimeout(() => region.remove(), 5000);
}

/**
 * Announces the text of what `ref` is on once `key` has changed and stayed that
 * way for a pause, but not what is there from the start, nor a change that is
 * taken back in time.
 */
export function useAnnounceChange(key: string, ref: RefObject<Element | null>) {
  const announced = useRef(key);

  useEffect(() => {
    if (key === announced.current) return;
    const timer = setTimeout(() => {
      announced.current = key;
      const element = ref.current;
      if (!element || element.closest('[data-ending-style]')) return;
      // Without the inert text still fading behind what replaced it.
      const copy = element.cloneNode(true) as Element;
      copy.querySelectorAll('[inert]').forEach((old) => old.remove());
      const message = copy.textContent?.trim();
      if (message) announce(message, element);
    }, pause);
    return () => clearTimeout(timer);
  }, [key, ref]);
}
