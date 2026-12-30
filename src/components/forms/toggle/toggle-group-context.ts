'use client';

import { createContext } from 'react';

import type { ToggleSize, ToggleVariant } from './toggle-variants';

/** What a group decides for its toggles, over their own props: it is one shape. */
export const ToggleGroupContext = createContext<
  { variant: ToggleVariant; size: ToggleSize; joined: boolean } | undefined
>(undefined);
