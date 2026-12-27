'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';

/**
 * The share of the ring the arc shows right now, so the figure in it counts with
 * the arc: same duration and easing, through any interruption, and at once when
 * the arc does not move (reduced motion, or nothing to animate).
 */
export function useArcShare(arc: RefObject<SVGCircleElement | null>, share: number, length: number) {
  const [shown, setShown] = useState(share);

  useLayoutEffect(() => {
    let frame = 0;
    const read = () => {
      const element = arc.current;
      const moving = element
        ?.getAnimations?.()
        .some((a) => (a as CSSTransition).transitionProperty === 'stroke-dashoffset');
      if (!element || !moving) return share;
      const drawn = 1 - parseFloat(getComputedStyle(element).strokeDashoffset) / length;
      // Engines round: a hair past empty would be written "-0%".
      return Math.min(Math.max(drawn, 0), 1);
    };
    const follow = () => {
      const now = read();
      setShown(now);
      // Committed in the same frame the arc is painted in.
      if (now !== share) frame = requestAnimationFrame(() => flushSync(follow));
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [arc, share, length]);

  return shown;
}
