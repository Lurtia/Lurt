'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

export interface CrossFadeProps {
  /** Content with a new id replaces the old one with a cross-fade. */
  id: string;
  children: ReactNode;
  /** Sits in a line of text or in a flex row, as wide as its content. */
  inline?: boolean;
  className?: string;
}

/** Fades new content in over the old and eases the box from one size to the other. */
export function CrossFade({ id, children, inline = false, className }: CrossFadeProps) {
  const [ids, setIds] = useState([id]);
  let shown = ids;
  const current = ids[ids.length - 1] as string;
  if (current !== id) {
    shown = [current, id];
    setIds(shown);
  }

  const box = useRef<HTMLElement>(null);
  const size = useRef({ width: 0, height: 0 });
  const measuredId = useRef(id);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const { width, height } = size.current;
    if (measuredId.current !== id) {
      measuredId.current = id;
      if (typeof element.animate === 'function' && !prefersReducedMotion()) {
        element.animate(
          [
            { width: `${width}px`, height: `${height}px`, overflow: 'clip' },
            {
              width: `${element.offsetWidth}px`,
              height: `${element.offsetHeight}px`,
              overflow: 'clip',
            },
          ],
          motionTiming(element, 'base', 'standard'),
        );
      }
    }
    size.current = { width: element.offsetWidth, height: element.offsetHeight };
  });

  // The content can change size without this component rendering.
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      size.current = { width: element.offsetWidth, height: element.offsetHeight };
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const Box = inline ? 'span' : 'div';
  return (
    <Box
      ref={box as React.Ref<HTMLDivElement>}
      className={cn('relative', inline && 'inline-flex justify-center', className)}
    >
      {shown.map((layer) => (
        <Presence key={layer} present={layer === id} appear={shown.length > 1}>
          <Box
            className={cn(
              'motion-fade data-ending-style:absolute data-ending-style:top-0',
              inline ? 'inline-flex whitespace-nowrap' : 'data-ending-style:inset-x-0',
            )}
          >
            {children}
          </Box>
        </Presence>
      ))}
    </Box>
  );
}
