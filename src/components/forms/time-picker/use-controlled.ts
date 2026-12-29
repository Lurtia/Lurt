'use client';

import { useRef, useLayoutEffect, useState } from 'react';

/** A value held here unless the caller holds it. Tells of changes only. */
export function useControlled<Value>(
  controlled: Value | undefined,
  initial: Value,
  onChange: ((value: Value) => void) | undefined,
) {
  const [own, setOwn] = useState(initial);
  const value = controlled !== undefined ? controlled : own;
  // Ahead of the render, for a second change within one event.
  const latest = useRef(value);
  useLayoutEffect(() => {
    latest.current = value;
  });
  const set = (next: Value) => {
    if (Object.is(next, latest.current)) return;
    latest.current = next;
    setOwn(() => next);
    onChange?.(next);
  };
  return [value, set, setOwn] as const;
}
