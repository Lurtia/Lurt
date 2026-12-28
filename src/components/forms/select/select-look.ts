'use client';

import { createContext, type ReactNode } from 'react';

/**
 * How a select looks inside something else, such as the addon of an input group:
 * the same select and menu, with no field around it and a trigger of its own.
 */
export interface SelectLook {
  trigger: string;
  icon: string;
  /** The text in the trigger, which is as wide as this. */
  value: (text: string) => ReactNode;
}

export const SelectLookContext = createContext<SelectLook | null>(null);
