'use client';

import { useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from 'react';

/**
 * What the box of this input shows by now: a controlled value may have been
 * changed by the form's `onReset`. `mixed` says nothing about the input, so it
 * keeps what it had. Base UI renders the box before its input.
 */
function shownBy(input: HTMLInputElement, before: boolean): boolean {
  let box = input.previousElementSibling;
  while (box && box.getAttribute('role') !== 'checkbox') box = box.previousElementSibling;
  const shown = box?.getAttribute('aria-checked');
  return shown === 'true' || shown === 'false' ? shown === 'true' : before;
}

/**
 * A form reset puts the hidden input back to its first value without telling
 * React, so the box and what the form would send part ways. This keeps the input
 * on what the box shows and then calls `reset`, which moves them both.
 *
 * Returns the ref for the input; `forwarded` gets the same element.
 */
export function useFormReset(
  forwarded: Ref<HTMLInputElement> | undefined,
  reset: () => void,
): RefObject<HTMLInputElement | null> {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(forwarded, () => input.current!, []);

  const latest = useRef(reset);
  useEffect(() => {
    latest.current = reset;
  });

  useEffect(() => {
    const root = input.current?.getRootNode();
    if (!root) return;
    let pending: ReturnType<typeof setTimeout>;
    const onReset = (event: Event) => {
      const element = input.current;
      if (!element || element.form !== event.target) return;
      // The event comes before the values change, and a later listener may
      // still cancel it.
      const before = element.checked;
      pending = setTimeout(() => {
        if (event.defaultPrevented) return;
        element.checked = shownBy(element, before);
        latest.current();
      });
    };
    // Capture: a `form` attribute can point at a form anywhere in the document.
    root.addEventListener('reset', onReset, true);
    return () => {
      root.removeEventListener('reset', onReset, true);
      clearTimeout(pending);
    };
  }, []);

  return input;
}
