'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * Whether a disabled `<fieldset>` is around `row`. The browser disables the
 * native input in it, but not the control drawn in the input's place, which would
 * go on looking enabled, taking focus and changing.
 */
export function useFieldsetDisabled(row: RefObject<Element | null>): boolean {
  const [disabled, setDisabled] = useState(false);

  useLayoutEffect(() => {
    const element = row.current;
    const fieldsets: HTMLFieldSetElement[] = [];
    let fieldset = element?.closest('fieldset');
    while (fieldset) {
      fieldsets.push(fieldset);
      fieldset = fieldset.parentElement?.closest('fieldset');
    }
    if (!element || fieldsets.length === 0) return;

    const read = () =>
      setDisabled(
        fieldsets.some(
          // What is in a fieldset's legend stays usable.
          (around) => around.disabled && !around.querySelector(':scope > legend')?.contains(element),
        ),
      );
    read();
    // Runs before the next paint.
    const observer = new MutationObserver(read);
    for (const around of fieldsets) observer.observe(around, { attributeFilter: ['disabled'] });
    return () => observer.disconnect();
  }, [row]);

  return disabled;
}
