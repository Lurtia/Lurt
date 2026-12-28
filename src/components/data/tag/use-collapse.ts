'use client';

// A tag on its own folds shut sideways as it closes, and folds open again.
// In a TagGroup, the group animates it instead.

import { useLayoutEffect, useRef, useState } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { focusElsewhere } from '../../feedback/alert/focus-elsewhere';

function drawn(element: HTMLElement): Keyframe {
  const style = getComputedStyle(element);
  return {
    width: style.width,
    paddingLeft: style.paddingLeft,
    paddingRight: style.paddingRight,
    marginInlineEnd: style.marginInlineEnd,
    opacity: style.opacity || '1',
    minWidth: '0px',
  };
}

function closed(element: HTMLElement, natural: Keyframe): Keyframe {
  if (prefersReducedMotion()) return { ...natural, opacity: 0 };
  const parent = element.parentElement;
  const gap = parent ? parseFloat(getComputedStyle(parent).columnGap) || 0 : 0;
  return {
    width: '0px',
    paddingLeft: '0px',
    paddingRight: '0px',
    marginInlineEnd: `${-gap}px`,
    opacity: 0,
    minWidth: '0px',
  };
}

export function useCollapse(open: boolean, enabled: boolean) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  const ref = useRef<HTMLSpanElement>(null);
  const was = useRef(open);
  const running = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (was.current === open || !element) return;
    was.current = open;
    if (!enabled) return;

    if (!open) focusElsewhere(element);
    element.inert = !open;
    element.toggleAttribute('data-collapsing', !open);
    if (typeof element.animate !== 'function') {
      if (!open) setMounted(false);
      return;
    }
    // Where it is now, which is halfway if it was still on its way.
    const interrupted = running.current;
    const now = drawn(element);
    interrupted?.cancel();
    const natural = drawn(element);
    const end = closed(element, natural);
    const animation = element.animate(open ? [interrupted ? now : end, natural] : [now, end], {
      ...motionTiming(element, 'base', 'standard'),
      fill: open ? 'none' : 'forwards',
    });
    running.current = animation;
    animation.finished.then(
      () => {
        running.current = null;
        if (!open) setMounted(false);
      },
      () => {},
    );
  }, [open, mounted]);

  return { mounted: enabled ? mounted : true, ref };
}
