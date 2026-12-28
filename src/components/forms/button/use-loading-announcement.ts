'use client';

import { useEffect, useRef } from 'react';

// A status region of its own: a button hides what is inside it from the
// accessibility tree, and a sibling would change the layout around the button.
// It goes in the closest dialog, because a modal hides the rest of the page. It
// goes first: after the last child, it would give that one the margin or line of
// Tailwind's space-* and divide-*, and the dialog would jump.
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
 * Announces `message` once each time loading starts, not when the button is
 * loading from the start. Put the returned ref on an element that is inside the
 * button while it loads.
 */
export function useLoadingAnnouncement(loading: boolean, message: string) {
  const ref = useRef<HTMLSpanElement>(null);
  const wasLoading = useRef(loading);

  useEffect(() => {
    const started = loading && !wasLoading.current;
    wasLoading.current = loading;
    if (started && message && ref.current) announce(message, ref.current);
  }, [loading, message]);

  return ref;
}
