'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * What was done to the input from around it, which the tags must do too: a
 * `Field` or a `<fieldset>` turns it off, and a `Field` with a `name` gives it
 * that name. The name is taken off again, or the text being typed would be
 * submitted under it, among the tags.
 */
export function useInputState(ref: RefObject<HTMLInputElement | null>, remounts: boolean) {
  const [disabled, setDisabled] = useState(false);
  const [name, setName] = useState<string>();

  useLayoutEffect(() => {
    const input = ref.current;
    if (!input) return;

    const read = () => {
      setDisabled(input.matches(':disabled'));
      const given = input.getAttribute('name');
      if (given === null) return;
      input.removeAttribute('name');
      setName(given);
    };
    read();

    // Runs before the next paint.
    const observer = new MutationObserver(read);
    observer.observe(input, { attributeFilter: ['disabled', 'name'] });
    let fieldset = input.closest('fieldset');
    while (fieldset) {
      observer.observe(fieldset, { attributeFilter: ['disabled'] });
      fieldset = fieldset.parentElement?.closest('fieldset') ?? null;
    }
    return () => observer.disconnect();
  }, [ref, remounts]);

  return { disabled, name };
}
