'use client';

// A step brings a list of its own: the old one fades out, as a copy of it, over
// the new one, which comes in from the side the palette is heading to.

import { useLayoutEffect, useRef } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** A picture of the list: nothing in it can be found, focused or read out. */
function pictureOf(list: HTMLElement) {
  const copy = list.cloneNode(true) as HTMLElement;
  for (const element of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
    for (const name of ['id', 'role', 'data-row', 'data-detail']) element.removeAttribute(name);
    // A mark would fade in again on the copy.
    if (element.tagName === 'MARK') element.style.animation = 'none';
  }
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  copy.setAttribute('data-leaving', '');
  return copy;
}

/**
 * Animates the list as `stepKey` changes. Returns the ref of the list, which sits
 * in a positioned, scrolling box, and `take`, to call before React changes it.
 */
export function useStepMotion(stepKey: string, depth: number) {
  const list = useRef<HTMLDivElement>(null);
  const last = useRef({ stepKey, depth });
  const taken = useRef<{ copy: HTMLElement; top: number; scrolled: number }>(null);

  const take = () => {
    const element = list.current;
    if (!element || last.current.stepKey === stepKey) return;
    taken.current = {
      copy: pictureOf(element),
      top: element.offsetTop,
      scrolled: element.parentElement!.scrollTop,
    };
  };

  useLayoutEffect(() => {
    const element = list.current;
    const before = last.current;
    const picture = taken.current;
    last.current = { stepKey, depth };
    taken.current = null;
    if (before.stepKey === stepKey || !element) return;
    const box = element.parentElement!;
    // A new list is read from its top.
    box.scrollTop = 0;
    if (typeof element.animate !== 'function') return;

    const timing = motionTiming(element, 'base', 'standard');
    const still = prefersReducedMotion();
    const side = (depth < before.depth ? -1 : 1) * (element.matches(':dir(rtl)') ? -1 : 1);
    element.animate(
      still
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: `translateX(${side * 8}px)` },
            { opacity: 1, transform: 'translateX(0)' },
          ],
      timing,
    );

    if (!picture) return;
    const { copy, top, scrolled } = picture;
    Object.assign(copy.style, {
      position: 'absolute',
      top: `${top + box.scrollTop - scrolled}px`,
      left: `${element.offsetLeft}px`,
      width: `${element.offsetWidth}px`,
      pointerEvents: 'none',
    });
    // A longer list on its way out is no reason for a scrollbar.
    box.setAttribute('data-stepping', '');
    box.append(copy);
    const gone = () => {
      copy.remove();
      if (!box.querySelector(':scope > [data-leaving]')) box.removeAttribute('data-stepping');
    };
    void copy
      .animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, fill: 'forwards' })
      .finished.then(gone, gone);
  }, [stepKey, depth]);

  return { list, take };
}
