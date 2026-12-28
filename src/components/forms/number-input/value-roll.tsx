'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';

import { cn } from '../../../lib/cn';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/**
 * Changes closer together than this, as while a button is held, are shown as
 * they are: a value that restarts its way in every time cannot be read.
 */
const burst = 200;

/** How long an announcement stays in its region. */
const stale = 5000;

/** What happened to the value since it was last drawn. */
export interface Change {
  /** It was typed or pasted, so it is where the user put it. */
  typed: boolean;
  /** A button changed it while the input had no focus. */
  unheard: boolean;
}

/**
 * Animates the text of the input before it: the new value comes in from below
 * when it went up and from above when it went down, while a copy of the old one
 * leaves the other way. Without motion, and where there is no direction, the
 * two only cross-fade. It also says a value nothing else would announce.
 */
export function ValueRoll({
  text,
  value,
  change,
}: {
  text: string;
  value: number | null;
  change: RefObject<Change>;
}) {
  const ghost = useRef<HTMLSpanElement>(null);
  const region = useRef<HTMLSpanElement>(null);
  const latest = useRef(value);
  const shown = useRef({ text, value, at: -Infinity });
  const started = useRef(false);

  useLayoutEffect(() => {
    latest.current = value;
  });

  useLayoutEffect(() => {
    // What the field starts with is only noted: server markup may write it
    // differently from the browser, which is no change of value.
    if (!started.current) {
      started.current = true;
      const input = ghost.current?.previousElementSibling as HTMLInputElement | null | undefined;
      if (input) shown.current.text = input.value;
      return;
    }
    // After the renders that follow this one and before the paint: a value the
    // parent refuses is back by then, and was never seen.
    queueMicrotask(() => {
      const copy = ghost.current;
      const input = copy?.previousElementSibling as HTMLInputElement | null | undefined;
      const before = shown.current;
      if (!copy || !input || input.value === before.text) return;
      const { typed, unheard } = change.current;
      change.current = { typed: false, unheard: false };
      const now = performance.now();
      shown.current = { text: input.value, value: latest.current, at: typed ? before.at : now };

      if (unheard && region.current) region.current.textContent = input.value;
      if (typed || now - before.at < burst || typeof input.animate !== 'function') return;

      const direction =
        latest.current === null || before.value === null
          ? 0
          : Math.sign(latest.current - before.value);
      const offset = prefersReducedMotion() ? 0 : direction;
      const at = (by: number, opacity: number) => ({
        opacity,
        ...(offset && { translate: `0 ${by}em` }),
      });
      for (const element of [input, copy]) {
        element.getAnimations?.().forEach((animation) => {
          if (animation.id === 'roll') animation.cancel();
        });
      }
      copy.textContent = before.text;
      copy.dir = input.dir;
      const timing = motionTiming(input, 'quick', 'enter');
      input.animate([at(0.5 * offset, 0), at(0, 1)], { ...timing, id: 'roll' });
      const leaving = copy.animate([at(0, 1), at(-0.5 * offset, 0)], {
        ...motionTiming(input, 'fast', 'exit'),
        // Held unseen once gone, until the text is taken out below.
        fill: 'forwards',
        id: 'roll',
      });
      leaving.finished.then(
        () => {
          copy.textContent = '';
          leaving.cancel();
        },
        // Cancelled by the next change.
        () => undefined,
      );
    });
  }, [text, change]);

  useLayoutEffect(() => {
    const element = region.current;
    if (!element || typeof MutationObserver !== 'function') return;
    let timer: ReturnType<typeof setTimeout>;
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      if (element.textContent) timer = setTimeout(() => (element.textContent = ''), stale);
    });
    observer.observe(element, { childList: true });
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <span
        ref={ghost}
        aria-hidden
        data-number-input-ghost=""
        className={cn(
          // Centred as the input's text is, and from its start where too long.
          'pointer-events-none col-start-1 row-start-1 flex min-w-0 items-center justify-center-safe',
          'overflow-hidden whitespace-pre text-text opacity-0',
          'peer-disabled:text-disabled-text forced-colors:peer-disabled:text-[GrayText]',
        )}
      />
      <span ref={region} role="status" className="sr-only" />
    </>
  );
}
