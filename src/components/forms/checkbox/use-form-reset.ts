'use client';

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type Ref,
  type RefObject,
} from 'react';

/**
 * What the box of this input shows by now: a controlled value may have been
 * changed by the form's `onReset`. `mixed` says nothing about the input, which
 * then holds `otherwise`. Base UI renders the box before its input.
 */
function shownBy(input: HTMLInputElement, otherwise: boolean): boolean {
  let box = input.previousElementSibling;
  while (box && box.getAttribute('role') !== 'checkbox') box = box.previousElementSibling;
  const shown = box?.getAttribute('aria-checked');
  return shown === 'true' || shown === 'false' ? shown === 'true' : otherwise;
}

/**
 * A form reset puts the hidden input back to its first value without telling
 * React, so the box and what the form would send part ways. This keeps the input
 * on what the box shows and then calls `reset`, which moves them both. `reset`
 * returns the value the caller holds, if any: a mixed box does not show it.
 *
 * Returns the ref for the input; `forwarded` gets the same element.
 */
export function useFormReset(
  forwarded: Ref<HTMLInputElement> | undefined,
  reset: () => boolean | undefined,
): RefObject<HTMLInputElement | null> {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(forwarded, () => input.current!, []);

  const latest = useRef(reset);
  // Before anything else: a form action of React resets the form as it commits,
  // and the timer below must not find what was there before.
  useLayoutEffect(() => {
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
        element.checked = shownBy(element, latest.current() ?? before);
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
