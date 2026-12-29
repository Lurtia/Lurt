'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';

/**
 * Follows the height of its content with a transition, so a message that
 * appears, wraps or leaves does not make the page below it jump.
 */
export function AutoHeight({
  className,
  children,
}: {
  /** Of the box that eases, such as to say where the content stays while it does. */
  className?: string;
  children: ReactNode;
}) {
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();

  useLayoutEffect(() => {
    const element = content.current;
    if (!element) return;
    // offsetHeight ignores transforms, so a popup that is still scaling in measures right.
    // Without a box (a hidden tab or dialog) there is nothing to measure: 'auto',
    // or the content would slide open each time it is shown.
    const measure = () =>
      setHeight(element.getClientRects().length > 0 ? element.offsetHeight : undefined);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={cn('motion-collapse', className)}
      // The variable Collapsible.Panel would set, for motion-collapse to read.
      style={
        {
          '--collapsible-panel-height': height === undefined ? 'auto' : `${height}px`,
        } as CSSProperties
      }
    >
      <div ref={content}>{children}</div>
    </div>
  );
}
