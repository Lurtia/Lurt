'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * Whether a disabled `<fieldset>` is around `input`. The browser disables the
 * native input for it, but not the control drawn in its place, which would go on
 * looking enabled and toggling.
 */
export function useFieldsetDisabled(input: RefObject<HTMLInputElement | null>): boolean {
  const [disabled, setDisabled] = useState(false);

  useLayoutEffect(() => {
    const element = input.current;
    const fieldsets: HTMLFieldSetElement[] = [];
    for (let node = element?.closest('fieldset'); node; node = node.parentElement?.closest('fieldset')) {
      fieldsets.push(node);
    }
    if (!element || fieldsets.length === 0) return;

    const read = () =>
      setDisabled(
        fieldsets.some(
          // What is in a fieldset's legend stays usable.
          (fieldset) =>
            fieldset.disabled && !fieldset.querySelector(':scope > legend')?.contains(element),
        ),
      );
    read();
    // Runs before the next paint.
    const observer = new MutationObserver(read);
    for (const fieldset of fieldsets) observer.observe(fieldset, { attributeFilter: ['disabled'] });
    return () => observer.disconnect();
  }, [input]);

  return disabled;
}
