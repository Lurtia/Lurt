'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, type Ref } from 'react';

/**
 * Calls `reset` when the form of the hidden input is reset, which Base UI does
 * not do. Returns the ref for that input, which also feeds `forwarded`.
 */
export function useFormReset(
  forwarded: Ref<HTMLInputElement> | undefined,
  reset: () => void,
): (input: HTMLInputElement | null) => void {
  const input = useRef<HTMLInputElement | null>(null);
  const latest = useRef(reset);

  // Before anything else: a form action of React resets the form as it commits,
  // and the timer below must not find what was there before.
  useLayoutEffect(() => {
    latest.current = reset;
  });

  useEffect(() => {
    // The document, or the shadow root: a reset does not leave one.
    const root = input.current?.getRootNode();
    if (!root) return;
    let timer: ReturnType<typeof setTimeout>;
    const handle = (event: Event) => {
      // `form` covers both an ancestor and the `form` attribute.
      if (event.target !== input.current?.form) return;
      // After every listener has had its chance to cancel the reset.
      timer = setTimeout(() => {
        if (!event.defaultPrevented) latest.current();
      });
    };
    // Capturing: a listener on the form may stop the event.
    root.addEventListener('reset', handle, true);
    return () => {
      root.removeEventListener('reset', handle, true);
      clearTimeout(timer);
    };
  }, []);

  return useCallback(
    (element: HTMLInputElement | null) => {
      input.current = element;
      if (typeof forwarded === 'function') forwarded(element);
      else if (forwarded) forwarded.current = element;
    },
    [forwarded],
  );
}
