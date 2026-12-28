'use client';

import { useLayoutEffect, useState } from 'react';

/**
 * The layout size of an element, `0` by `0` until it is measured, and the
 * element once it has one: before that nothing can be placed in it.
 */
export function useSize<T extends HTMLElement>() {
  const [element, setElement] = useState<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      setSize((was) => (was.width === width && was.height === height ? was : { width, height }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, size, size.width > 0 ? element : null] as const;
}
