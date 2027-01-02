'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { prefersReducedMotion } from '../../../lib/motion-timing';

interface Placed {
  pill: HTMLElement;
  target: HTMLElement;
  glide?: Animation;
  /** Aims a glide that left one that is leaving at where its destination is now. */
  aim?: (left: number, top: number, width: number) => void;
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
    // A destination on its way out takes the pill along: the pill fades and folds
    // with it.
    const found = Array.from(bar.querySelectorAll<HTMLElement>(selector));
    const target = found.find((one) => !one.closest('li[data-leaving]')) ?? found[0];
    const leaving = target?.closest<HTMLElement>('li[data-leaving]');
    setShown((before) => (target && !leaving ? true : before === undefined ? undefined : false));
    const element = pill.current;
    // Without a target the pill stays where it was while it fades.
    if (!element || !target) return;

    // offset* ignore transforms, so a popup that is still scaling in measures right.
    const offset = (of: HTMLElement) => {
      let left = 0;
      let top = 0;
      for (let node: HTMLElement | null = of; node && node !== bar;) {
        left += node.offsetLeft;
        top += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      return { left, top };
    };
    // A destination that is gone from the page is nothing to glide from.
    const last =
      placed.current?.pill === element && placed.current.target.isConnected ? placed.current : null;
    // A glide arrives at full size, though its destination may still be unfolding.
    const playing = last?.glide?.playState;
    const gliding = last && (last.target !== target || playing === 'running' || playing === 'paused');
    const folding = leaving ?? (gliding ? null : target.closest<HTMLElement>('li[data-moving]'));

    let { left, top } = offset(target);
    let width = target.offsetWidth;
    const whole = folding?.firstElementChild as HTMLElement | null | undefined;
    if (folding && whole?.offsetWidth) {
      // As much smaller as its destination is, about the same place in it. Cut
      // off at its edge instead, a marker would start to change size abruptly.
      const part = Math.min(1, folding.offsetWidth / whole.offsetWidth);
      left = offset(folding).left + (left - offset(whole).left) * part;
      width *= part;
    }
    const write = () => {
      element.style.setProperty('--indicator-left', `${left}px`);
      element.style.setProperty('--indicator-top', `${top}px`);
      element.style.setProperty('--indicator-width', `${width}px`);
      element.style.setProperty('--indicator-height', `${target.offsetHeight}px`);
    };

    if (!last || last.target === target || !element.animate || prefersReducedMotion()) {
      write();
      if (last?.glide?.playState === 'running') last.aim?.(left, top, width);
      placed.current = { ...last, pill: element, target };
      return;
    }

    // From where it is seen now, part of the way through a glide or not.
    const from = element.getBoundingClientRect();
    last.glide?.cancel();
    write();
    const to = element.getBoundingClientRect();
    // The size only differs when it left a destination that was folding away.
    // Animating it otherwise would hold it while the bar changes.
    const resized = Math.abs(from.width - to.width) > 0.5;
    const between = (x: number, y: number, end: number) => [
      {
        transform: `translate(${x}px, ${y}px)`,
        ...(resized && { width: `${from.width}px` }),
      },
      { transform: 'translate(0px, 0px)', ...(resized && { width: `${end}px` }) },
    ];
    const { transitionDuration, transitionTimingFunction } = getComputedStyle(element);
    const glide = element.animate(
      between(from.x - to.x, from.y - to.y, to.width),
      {
        duration: parseFloat(transitionDuration) * 1000 || 0,
        // The first of a list; the commas inside cubic-bezier() are not one.
        easing: transitionTimingFunction.match(/^[^(,]+(\([^)]*\))?/)?.[0] ?? 'ease',
      },
    );
    // Away from one that is leaving, the destination comes towards where the
    // glide began as the other folds. An offset set once would ride along with it
    // and carry the pill back past there, so the offset is kept from that start.
    const aim = last.target.closest('li[data-leaving]')
      ? (nowLeft: number, nowTop: number, nowWidth: number) =>
          (glide.effect as KeyframeEffect).setKeyframes(
            between(from.x - to.x + left - nowLeft, from.y - to.y + top - nowTop, nowWidth),
          )
      : undefined;
    placed.current = { pill: element, target, glide, aim };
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
    // The items too: they can move the current one without resizing the bar.
    const watch = () => {
      for (const one of [bar, ...bar.querySelectorAll('li')]) resize.observe(one);
    };
    watch();
    const mutation = new MutationObserver(() => {
      watch();
      place();
    });
    mutation.observe(bar, {
      subtree: true,
      childList: true,
      attributeFilter: ['aria-current', 'data-leaving', 'data-moving'],
    });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, [place]);

  return { barRef, pillRef, shown };
}
