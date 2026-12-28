'use client';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';

/** What the ring shows: how much of it is filled, and the value that stands for. */
export interface Shown {
  share: number;
  value: number;
}

/**
 * What the arc shows right now, so the figure in the ring counts with it: same
 * duration and easing, through any interruption, and at once when the arc does
 * not move (reduced motion, or nothing to animate). The value goes from the one
 * on show to `value` as the arc goes to `share`, so a change of range never
 * counts through values that nobody had.
 */
export function useArcShare(
  arc: RefObject<SVGCircleElement | null>,
  share: number,
  value: number,
  length: number,
): Shown {
  const [shown, setShown] = useState<Shown>({ share, value });
  const latest = useRef(shown);

  useLayoutEffect(() => {
    let frame = 0;
    const from = latest.current;
    const read = (): Shown => {
      const element = arc.current;
      const moving = element
        ?.getAnimations?.()
        .some((a) => (a as CSSTransition).transitionProperty === 'stroke-dashoffset');
      if (!element || !moving) return { share, value };
      // Engines round: a hair past empty would be written "-0%".
      const drawn = clamp(1 - parseFloat(getComputedStyle(element).strokeDashoffset) / length);
      const done = share === from.share ? 1 : clamp((drawn - from.share) / (share - from.share));
      return { share: drawn, value: from.value + done * (value - from.value) };
    };
    const follow = () => {
      const now = read();
      latest.current = now;
      setShown((before) =>
        before.share === now.share && before.value === now.value ? before : now,
      );
      // Committed in the same frame the arc is painted in.
      if (now.share !== share) frame = requestAnimationFrame(() => flushSync(follow));
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [arc, share, value, length]);

  return shown;
}

function clamp(part: number) {
  return Math.min(Math.max(part, 0), 1);
}
