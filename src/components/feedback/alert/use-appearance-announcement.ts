'use client';

import { useEffect, useRef, type RefObject } from 'react';

// A status that arrives with its text already in it is not announced, so it is
// said again from an empty region outside the alert, which gets the text a
// moment later. It goes in the closest dialog, because a modal hides the rest of
// the page. Not a `role="status"`: the alert itself is the status.
function announce(parts: Element[], from: HTMLElement) {
  // A status that is hidden says nothing, so nor does its stand-in: an alert in
  // a closed panel, a copy that the layout does not show, or behind a modal.
  if (from.closest('[inert], [aria-hidden="true"]')) return;
  if (from.checkVisibility?.({ visibilityProperty: true }) === false) return;
  const text = parts
    .map((part) => {
      const copy = part.cloneNode(true) as Element;
      copy.querySelectorAll('[inert], [aria-hidden="true"]').forEach((hidden) => hidden.remove());
      return copy.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    })
    .filter(Boolean)
    .join(' ');
  if (!text) return;

  const region = from.ownerDocument.createElement('div');
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-atomic', 'true');
  region.setAttribute('data-alert-announcement', '');
  region.className = 'sr-only';
  const dialog = from.parentElement?.closest('dialog, [role="dialog"], [role="alertdialog"]');
  // First, so that a last child of the dialog stays the last.
  (dialog ?? from.ownerDocument.body).prepend(region);
  setTimeout(() => (region.textContent = text), 100);
  setTimeout(() => region.remove(), 5000);
}

/**
 * Announces a polite alert when it appears: when it opens, or is mounted in the
 * browser with its entrance. Not one that is part of the page from the start,
 * which is one from the server or with `appear={false}`.
 */
export function useAppearanceAnnouncement(
  root: RefObject<HTMLElement | null>,
  { shown, polite, still }: { shown: boolean; polite: boolean; still: boolean },
) {
  const closed = useRef(false);

  useEffect(() => {
    if (!shown) {
      closed.current = true;
      return;
    }
    if (!polite || (still && !closed.current)) return;
    const timer = setTimeout(() => {
      const card = root.current;
      if (card) announce([...card.querySelectorAll('[data-alert-text]')], card);
    });
    return () => clearTimeout(timer);
    // Only an appearance: what changes afterwards is the alert's own to say.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);
}
