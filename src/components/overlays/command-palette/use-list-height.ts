'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** The height the rows that stay come to, once none of them is folding. */
function heightOfRows(box: HTMLElement) {
  let height = parseFloat(getComputedStyle(box).paddingBottom) || 0;
  for (const row of box.querySelectorAll<HTMLElement>('[data-row]:not([data-ending-style])')) {
    // What is in the row keeps its height while the row around it folds.
    height += (row.firstElementChild?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
  }
  return height;
}

/**
 * Eases the scrolling box of the results to the height its rows are going to
 * have, when `signature` changes. The rows fold by themselves, but a long list
 * is taller than the box allows: left to them, the box would stay at its limit
 * until the last moment, or reach it in the first.
 */
export function useListHeight(box: RefObject<HTMLElement | null>, signature: string) {
  const height = useRef(0);
  const animation = useRef<Animation>(undefined);
  const running = () => animation.current?.playState === 'running';

  useLayoutEffect(() => {
    const element = box.current;
    if (!element || typeof ResizeObserver !== 'function') return;
    // Follows what needs no easing: the window, a label that wraps anew.
    const observer = new ResizeObserver(() => {
      if (!running()) height.current = element.offsetHeight;
    });
    observer.observe(element, { box: 'border-box' });
    return () => observer.disconnect();
  }, [box]);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    // Mid-way through the last change, carry on from what is on screen.
    const from = running() ? element.offsetHeight : height.current;
    animation.current?.cancel();
    const natural = heightOfRows(element);
    // Asked for all of it, the layout says how much of it there is room for.
    element.style.height = `${natural}px`;
    const to = element.offsetHeight;
    element.style.height = '';
    height.current = to;
    // Nothing to ease from as it opens.
    if (!from || Math.abs(to - from) <= 0.5) return;
    if (typeof element.animate !== 'function' || prefersReducedMotion()) return;
    // No scrollbar for a list that will fit, only because it does not yet.
    const overflow = to + 0.5 < natural ? {} : { overflowY: 'hidden' };
    animation.current = element.animate(
      [
        { height: `${from}px`, ...overflow },
        { height: `${to}px`, ...overflow },
      ],
      motionTiming(element, 'base', 'standard'),
    );
  }, [box, signature]);
}
