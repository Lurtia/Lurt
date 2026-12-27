'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/**
 * Follows the height of its content with a transition, so a message that
 * appears, wraps or leaves does not make the page below it jump.
 */
export function AutoHeight({ children }: { children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useLayoutEffect(() => {
    const element = content.current;
    if (!element) return;
    // offsetHeight ignores transforms, so a popup that is still scaling in measures right.
    const measure = () => setHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="motion-collapse"
      // motion-collapse reads the accordion variable first. Setting it here also
      // stops an accordion around the field from handing down its own height.
      style={
        {
          '--accordion-panel-height': height === undefined ? 'auto' : `${height}px`,
        } as CSSProperties
      }
    >
      <div ref={content}>{children}</div>
    </div>
  );
}
