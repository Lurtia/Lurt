'use client';

import { useSyncExternalStore } from 'react';

import { toDay } from './dates';

const never = () => () => {};
const clock = () => toDay(new Date());
const unknown = () => null;

/**
 * Today as a day, or `today` where it is given. A server does not know the
 * reader's date, so without one it is `null` there and while hydrating.
 */
export function useToday(today: Date | undefined): number | null {
  const now = useSyncExternalStore(never, clock, unknown);
  return toDay(today) ?? now;
}
