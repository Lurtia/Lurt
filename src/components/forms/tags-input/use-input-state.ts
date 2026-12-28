'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * What was done to the input from around it, which the tags must do too: a
 * `Field` or a `<fieldset>` turns it off, and a `Field` with a `name` gives it
 * that name, which `nameless` puts in `data-name`. An input with a `name` would
 * submit the text being typed under it, among the tags, so one given by a
 * `render` of your own is taken off.
 */
export function useInputState(ref: RefObject<HTMLInputElement | null>, remounts: boolean) {
  const [disabled, setDisabled] = useState(false);
  const [name, setName] = useState<string>();

  useLayoutEffect(() => {
    const input = ref.current;
    if (!input) return;

    const read = () => {
      setDisabled(input.matches(':disabled'));
      const attribute = input.getAttribute('name');
      if (attribute !== null) input.removeAttribute('name');
      const given = attribute ?? input.getAttribute('data-name');
      if (given !== null) setName(given);
    };
    read();

    // Runs before the next paint.
    const observer = new MutationObserver(read);
    observer.observe(input, { attributeFilter: ['disabled', 'name', 'data-name'] });
    let fieldset = input.closest('fieldset');
    while (fieldset) {
      observer.observe(fieldset, { attributeFilter: ['disabled'] });
      fieldset = fieldset.parentElement?.closest('fieldset') ?? null;
    }
    return () => observer.disconnect();
  }, [ref, remounts]);

  return { disabled, name };
}
