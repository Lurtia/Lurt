'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

const same = (a: readonly File[], b: readonly File[]) =>
  a.length === b.length && a.every((file, index) => file === b[index]);

/** Puts `files` in the input, so that a form submits them. */
function put(input: HTMLInputElement, files: readonly File[]) {
  if (same(Array.from(input.files ?? []), files)) return;
  if (!files.length) {
    input.value = '';
    return;
  }
  // A FileList cannot be made any other way. A browser without it submits what
  // was picked in its own dialog.
  if (typeof DataTransfer !== 'function') return;
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);
  input.files = data.files;
}

/**
 * Keeps a file input holding `files`, whatever was last picked in its dialog,
 * and tells the form and the `Field` around it when they change. `isOwn` is true
 * during the `change` event sent for that, which picked nothing.
 */
export function useFileInput(ref: RefObject<HTMLInputElement | null>, files: readonly File[]) {
  const own = useRef(false);
  const told = useRef(files);

  useLayoutEffect(() => {
    if (ref.current) put(ref.current, files);
  });

  useEffect(() => {
    const input = ref.current;
    if (!input || same(told.current, files)) return;
    told.current = files;
    own.current = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    own.current = false;
  }, [ref, files]);

  return {
    isOwn: useCallback(() => own.current, []),
    /** Puts these back now, after a dialog or a form reset changed the input. */
    restore: useCallback(
      (held: readonly File[]) => {
        if (ref.current) put(ref.current, held);
      },
      [ref],
    ),
  };
}

interface InputState {
  disabled: boolean;
  invalid: boolean;
  describedBy: string | undefined;
}

/**
 * What a `Field`, a `Form` or a `<fieldset>` around the input did to it, for the
 * parts that are on screen.
 */
export function useInputAttributes(ref: RefObject<HTMLInputElement | null>) {
  const [state, setState] = useState<InputState>({
    disabled: false,
    invalid: false,
    describedBy: undefined,
  });

  useLayoutEffect(() => {
    const input = ref.current;
    if (!input) return;
    const read = () => {
      const next = {
        disabled: input.matches(':disabled'),
        invalid: input.getAttribute('aria-invalid') === 'true',
        describedBy: input.getAttribute('aria-describedby') ?? undefined,
      };
      setState((current) =>
        current.disabled === next.disabled &&
        current.invalid === next.invalid &&
        current.describedBy === next.describedBy
          ? current
          : next,
      );
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(input, {
      attributeFilter: ['disabled', 'aria-invalid', 'aria-describedby'],
    });
    let fieldset = input.closest('fieldset');
    while (fieldset) {
      observer.observe(fieldset, { attributeFilter: ['disabled'] });
      fieldset = fieldset.parentElement?.closest('fieldset') ?? null;
    }
    return () => observer.disconnect();
  }, [ref]);

  return state;
}
