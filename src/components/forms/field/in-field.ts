'use client';

import { createContext } from 'react';

/**
 * Set around the control of a `Field`, whose frame then stands in for the
 * control's own. `labelId` is the id of the field's label.
 */
export const InField = createContext<{ labelId: string | undefined } | null>(null);
