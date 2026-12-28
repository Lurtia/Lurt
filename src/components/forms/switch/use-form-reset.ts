'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, type Ref } from 'react';

/**
 * Keeps a switch in step with its form. Base UI holds the state in React, so a
 * native reset reverts only the hidden input, and the switch goes on showing
 * what it no longer submits. `restore` puts the state back and returns what the
 * input should say. Give the returned ref to the input.
 */
export function useFormReset(
  forwardedRef: Ref<HTMLInputElement> | undefined,
  restore: () => boolean,
) {
  const input = useRef<HTMLInputElement | null>(null);
  const latest = useRef(restore);
  useLayoutEffect(() => {
    latest.current = restore;
  });

  useEffect(() => {
    if (!input.current) return;
    // The document, or the shadow root: a reset does not leave one.
    const root = input.current.getRootNode();
    const onReset = (event: Event) => {
      // Read now: the input is a new one if its row was remounted.
      const element = input.current;
      if (!element || event.target !== element.form) return;
      // The browser resets the inputs after the event, unless it is cancelled.
      setTimeout(() => {
        if (!event.defaultPrevented) element.checked = latest.current();
      });
    };
    root.addEventListener('reset', onReset, true);
    return () => root.removeEventListener('reset', onReset, true);
  }, []);

  return useCallback(
    (node: HTMLInputElement | null) => {
      input.current = node;
      if (typeof forwardedRef === 'function') return forwardedRef(node);
      if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
}
