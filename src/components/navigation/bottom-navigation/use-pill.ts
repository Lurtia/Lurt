'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { prefersReducedMotion } from '../../../lib/motion-timing';

interface Placed {
  pill: HTMLElement;
  target: HTMLElement;
  glide?: Animation;
}

/**
 * Keeps the pill on the element that `selector` finds in the bar.
 *
 * Unlike `useIndicator` it does not leave the position to a CSS transition: the
 * bar changes width while the action joins or leaves, and a transition that
 * restarts on every frame of that barely moves. So the position is written at
 * once, in the frame the layout changes, and a change of destination glides as
 * an offset on top of it, with the duration and easing of the pill's own class.
 *
 * `shown` is undefined until there has been a target, then whether there is one.
 */
export function usePill<T extends HTMLElement>(selector: string) {
  const barRef = useRef<T>(null);
  const pill = useRef<HTMLElement | null>(null);
  const placed = useRef<Placed | null>(null);
  const [shown, setShown] = useState<boolean>();

  const place = useCallback(() => {
    const bar = barRef.current;
    if (!bar) return;
    const target = bar.querySelector<HTMLElement>(selector);
    setShown((before) => (target ? true : before === undefined ? undefined : false));
    const element = pill.current;
    // Without a target the pill stays where it was while it fades.
    if (!element || !target) return;

    // offset* ignore transforms, so a popup that is still scaling in measures right.
    let left = 0;
    let top = 0;
    for (let node: HTMLElement | null = target; node && node !== bar;) {
      left += node.offsetLeft;
      top += node.offsetTop;
      node = node.offsetParent as HTMLElement | null;
    }
    const write = () => {
      element.style.setProperty('--indicator-left', `${left}px`);
      element.style.setProperty('--indicator-top', `${top}px`);
      element.style.setProperty('--indicator-width', `${target.offsetWidth}px`);
      element.style.setProperty('--indicator-height', `${target.offsetHeight}px`);
    };

    const last = placed.current?.pill === element ? placed.current : null;
    if (!last || last.target === target || !element.animate || prefersReducedMotion()) {
      write();
      placed.current = { pill: element, target, glide: last?.glide };
      return;
    }

    // From where it is seen now, part of the way through a glide or not.
    const from = element.getBoundingClientRect();
    last.glide?.cancel();
    write();
    const to = element.getBoundingClientRect();
    const { transitionDuration, transitionTimingFunction } = getComputedStyle(element);
    const glide = element.animate(
      [
        { transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` },
        { transform: 'translate(0px, 0px)' },
      ],
      {
        duration: parseFloat(transitionDuration) * 1000 || 0,
        // The first of a list; the commas inside cubic-bezier() are not one.
        easing: transitionTimingFunction.match(/^[^(,]+(\([^)]*\))?/)?.[0] ?? 'ease',
      },
    );
    placed.current = { pill: element, target, glide };
  }, [selector]);

  const pillRef = useCallback(
    (element: HTMLElement | null) => {
      pill.current = element;
      if (element) place();
    },
    [place],
  );

  useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    place();
    const resize = new ResizeObserver(place);
    resize.observe(bar);
    const mutation = new MutationObserver(place);
    mutation.observe(bar, {
      subtree: true,
      childList: true,
      attributeFilter: ['aria-current'],
    });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, [place]);

  return { barRef, pillRef, shown };
}
