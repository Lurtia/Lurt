'use client';

import { useRef, type MouseEvent } from 'react';

import { activeElementOf, hasFocus } from '../../../lib/has-focus';

/** A press on the padding, an icon or a text belongs to the input. */
function focusInput(event: MouseEvent<HTMLElement>, input: string) {
  const control = event.currentTarget;
  const target = event.target as Element;
  // React also sends what is pressed in a popover of a button in the field this way.
  if (!control.contains(target)) return;
  const own = target.closest('input, textarea, button, a, [tabindex]');
  // Only inside the field: a dialog around it has a tabindex too.
  if (own && control.contains(own)) return;
  event.preventDefault();
  control.querySelector<HTMLElement>(input)?.focus();
}

/**
 * The handlers of the box around a text input, such as the pill of a text field.
 * `input` selects the input the box belongs to.
 */
export function useControlPress(input = 'input') {
  // Whether the input had focus when the pointer went down.
  const typing = useRef(false);

  return {
    onMouseDown(event: MouseEvent<HTMLElement>) {
      const own = event.currentTarget.querySelector(input);
      typing.current = own !== null && hasFocus(own);
      focusInput(event, input);
    },
    // Safari gives a clicked button no focus and only takes the input's away: a
    // button that then leaves, such as "clear", leaves it nowhere.
    onClick(event: MouseEvent<HTMLElement>) {
      const control = event.currentTarget;
      const focused = activeElementOf(control);
      // What opens a menu keeps the focus it moves there.
      const opens = (event.target as Element).closest('[aria-haspopup]');
      if (typing.current && !opens && (!focused || focused.contains(control))) {
        control.querySelector<HTMLElement>(input)?.focus();
      }
      typing.current = false;
    },
  };
}
