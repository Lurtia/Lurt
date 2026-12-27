'use client';

import { useEffect, useRef, useState } from 'react';

/** Counts towards `target`, so a figure runs along with the arc around it. */
export function useTweenedNumber(target: number, duration = 240) {
  const [value, setValue] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let start: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const t = still ? 1 : Math.min((now - start) / duration, 1);
      current.current = t === 1 ? target : from + (target - from) * (1 - (1 - t) ** 3);
      setValue(current.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}
