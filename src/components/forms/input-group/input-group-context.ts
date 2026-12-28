'use client';

import { createContext } from 'react';

import type { FieldSize } from '../field/field-styles';

/** What an `InputGroup` tells its addons. */
export const InputGroupContext = createContext<{
  size: FieldSize;
  disabled: boolean;
  /** There is a field around the addon, for its text to describe. */
  inField: boolean;
}>({ size: 'sm', disabled: false, inField: false });

/** 24, 32 or 40px: an addon leaves 4px of the field around it. */
export const addonHeights: Record<FieldSize, string> = { sm: 'h-6', md: 'h-8', lg: 'h-10' };

/** As wide as high at least, so that one character makes a circle. */
export const addonWidths: Record<FieldSize, string> = {
  sm: 'min-w-6',
  md: 'min-w-8',
  lg: 'min-w-10',
};

export const addonText: Record<FieldSize, string> = {
  sm: 'text-body-sm',
  md: 'text-body-md',
  lg: 'text-body-lg',
};

// Under reduced motion a width changes at once, so what is still fading out
// would spread over the value: cut it off while it is there.
export const addonCrossFade = 'motion-reduce:has-[>[inert]]:overflow-clip';

// The input of the group looks disabled, by its own prop or by a <fieldset>.
export const groupDisabledText = [
  'group-has-[[data-input-group-input]:disabled]/field:text-disabled-text',
  'forced-colors:group-has-[[data-input-group-input]:disabled]/field:text-[GrayText]',
];
