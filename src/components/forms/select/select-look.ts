'use client';

import { createContext, type ReactNode } from 'react';

/**
 * How a select looks inside something else, such as the addon of an input group:
 * the same select and menu, with no field around it and a trigger of its own.
 */
export interface SelectLook {
  trigger: string;
  icon: string;
  /** The value in the trigger: its text, and the same with what leads each option. */
  value: (text: string, content: ReactNode) => ReactNode;
}

export const SelectLookContext = createContext<SelectLook | null>(null);
