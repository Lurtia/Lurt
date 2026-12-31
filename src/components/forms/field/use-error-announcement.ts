'use client';

import { useEffect, useRef } from 'react';

import { activeElementOf } from '../../../lib/has-focus';
import { withoutCounts } from './without-counts';

// A region of its own, outside the field: one that arrives with the message
// would not be read, and it goes in the closest dialog, because a modal hides
// the rest of the page.
function announce(message: string, from: Element) {
  const region = from.ownerDocument.createElement('div');
  region.setAttribute('role', 'status');
  region.className = 'sr-only';
  const dialog = from.closest('dialog, [role="dialog"], [role="alertdialog"]');
  (dialog ?? from.ownerDocument.body).append(region);
  // A region that arrives with its text already in it is not announced.
  setTimeout(() => (region.textContent = message), 100);
  setTimeout(() => region.remove(), 5000);
}

/**
 * Announces an error message once when it appears or changes, after the label of
 * its field, but not one that is there from the start. Attach the returned ref
 * to what holds the messages, and `data-field-error` to each error message, or
 * `data-field-status` to another message that is worth hearing.
 */
export function useErrorAnnouncement() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const messages = ref.current;
    const field = messages?.closest('[data-field]');
    if (!messages || !field) return;

    // What is read: not the inert text still fading behind a changed one, nor
    // what is only for the eye, such as a required field's asterisk.
    const textOf = (element: Element | null) => {
      const copy = element?.cloneNode(true) as Element | undefined;
      copy?.querySelectorAll('[inert], [aria-hidden="true"]').forEach((hidden) => hidden.remove());
      return copy?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    };
    // A message on its way out has been replaced or taken back.
    const read = () =>
      textOf(
        messages.querySelector(
          ':is([data-field-error], [data-field-status]):not([data-ending-style], [data-leaving])',
        ),
      );
    let shown = read();

    let focused = 0;
    const onFocus = () => (focused = Date.now());
    field.addEventListener('focusin', onFocus);

    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new MutationObserver(() => {
      const next = read();
      // Only a count changed: it is the same message.
      if (withoutCounts(next) === withoutCounts(shown)) return;
      shown = next;
      clearTimeout(timer);
      if (!next) return;
      timer = setTimeout(() => {
        // Focus that has just arrived, as on a failed submit, reads the message
        // with the field. Not on a control that says it is described only after
        // it has the focus, which would leave the message unheard.
        const active = activeElementOf(field);
        const arrived = field.contains(active) && Date.now() - focused < 500;
        if (arrived && !active?.closest('[data-described-late]')) return;
        // A select's label is not a <label>.
        const name = textOf(field.querySelector('label, [data-field-label]'));
        announce(name ? `${name}: ${next}` : next, field);
      }, 100);
    });
    observer.observe(messages, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ['data-ending-style', 'data-leaving'],
    });

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      field.removeEventListener('focusin', onFocus);
    };
  }, []);

  return ref;
}
