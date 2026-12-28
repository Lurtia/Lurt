'use client';

// Keeps the marks of a chart that have been removed until they have animated
// out, and lets those that join later animate in.

import { cloneElement, useEffect, useState, type ReactElement, type ReactNode } from 'react';

import { Presence } from '../../../lib/presence';
import { useListEntries } from '../internal/list-motion';

function Leaving({ element, onGone, ...props }: { element: ReactElement; onGone: () => void }) {
  useEffect(() => onGone, []);
  return cloneElement(element, props);
}

/** False in the first render, on the server and while hydrating. */
export function useHasMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

/**
 * Give each child a `key` and a `chart-*` utility. A child that is new gets
 * `data-starting-style`, one that was removed gets `data-ending-style`.
 */
export function Marks({ children }: { children: ReactNode }) {
  const { entries, remove } = useListEntries(children);
  const appear = useHasMounted();
  return entries.map(({ key, element, exiting }) => (
    <Presence key={key} present={!exiting} appear={appear}>
      <Leaving element={element} onGone={() => remove(key)} />
    </Presence>
  ));
}
