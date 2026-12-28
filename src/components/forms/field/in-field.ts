'use client';

import { createContext } from 'react';

/**
 * Set around the control of a `Field`, whose frame then stands in for the
 * control's own. `labelId` is the id of the field's label. `disabled` is for the
 * parts Base UI does not tell, such as the addons of an input group. `loading`
 * is the field's `validating` state, and `said` that its message has a screen
 * reader hear of it.
 */
export const InField = createContext<{
  labelId: string | undefined;
  disabled: boolean;
  loading: boolean;
  said: boolean;
} | null>(null);
