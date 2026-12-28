import type { ReactNode } from 'react';

/** Whether there is anything to show. */
export const present = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== '';
