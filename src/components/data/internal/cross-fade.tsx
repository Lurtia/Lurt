'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** The layout size, in fractions of a pixel: a width rounded down cuts the text. */
function sizeOf(element: HTMLElement) {
  const { width, height } = getComputedStyle(element);
  return { width: parseFloat(width) || 0, height: parseFloat(height) || 0 };
}

export interface CrossFadeProps {
  /** Content with a new id replaces the old one with a cross-fade. */
  id: string;
  children: ReactNode;
  /** Sits in a line of text or in a flex row, as wide as its content. */
  inline?: boolean;
  /**
   * Clips at its own edge while it changes size. Turn it off where a parent with
   * padding clips instead, so the content runs up to the parent's edge.
   * @default true
   */
  clip?: boolean;
  className?: string;
}

/** Fades new content in over the old and eases the box from one size to the other. */
export function CrossFade({
  id,
  children,
  inline = false,
  clip = true,
  className,
}: CrossFadeProps) {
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
  const running = useRef<Animation[]>([]);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const { width, height } = size.current;
    if (measuredId.current !== id) {
      measuredId.current = id;
      if (typeof element.animate === 'function' && !prefersReducedMotion()) {
        // Measure the new size, not one still on its way from the last change.
        for (const animation of running.current) animation.cancel();
        const next = sizeOf(element);
        // Read before the box starts to move. One pixel of slack: the two widths
        // are rounded differently.
        const layer = element.lastElementChild as HTMLElement | null;
        const text = layer?.firstElementChild;
        const cut = text ? text.scrollWidth > text.clientWidth + 1 : false;
        const overflow = clip ? { overflow: 'clip' } : {};
        const timing = motionTiming(element, 'base', 'standard');
        const sizes = (end: { width: number; height: number }) => [
          { width: `${width}px`, height: `${height}px`, ...overflow },
          { width: `${end.width}px`, height: `${end.height}px`, ...overflow },
        ];
        const resize = element.animate(sizes(next), timing);
        running.current = [resize];
        // The content can change height while the box is on its way to it, as
        // rows collapse: aim where it is going now, or it snaps there at the end.
        if (!inline && layer) {
          const follow = new ResizeObserver(() => {
            const effect = resize.effect as KeyframeEffect | null;
            effect?.setKeyframes?.(sizes({ ...next, height: sizeOf(layer).height }));
          });
          follow.observe(layer);
          const stop = () => follow.disconnect();
          resize.finished?.then(stop, stop);
        }
        // New content that fits is laid out at its final width from the start,
        // so it does not truncate or move while the box is still growing to it.
        // Text that will be cut anyway follows the edge: its final width can
        // still change, for instance while a dot slides in beside it.
        if (inline && layer && !cut) {
          const final = { minWidth: `${next.width}px` };
          running.current.push(layer.animate([final, final], timing));
        }
      }
    }
    size.current = sizeOf(element);
  });

  // The content can change size without this component rendering.
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      size.current = sizeOf(element);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const Box = inline ? 'span' : 'div';
  return (
    <Box
      ref={box as React.Ref<HTMLDivElement>}
      className={cn('relative', inline && 'inline-flex min-w-0', className)}
    >
      {shown.map((layer) => (
        <Presence key={layer} present={layer === id} appear={shown.length > 1}>
          <Box
            className={cn(
              'motion-fade data-ending-style:absolute data-ending-style:top-0',
              inline ? 'inline-flex min-w-0 whitespace-nowrap' : 'data-ending-style:inset-x-0',
            )}
          >
            {children}
          </Box>
        </Presence>
      ))}
    </Box>
  );
}
