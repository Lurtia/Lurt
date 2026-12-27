'use client';

import { useLayoutEffect, useRef } from 'react';

/** Set on the nav once the pill is under the active item. */
const placed = 'data-sidebar-pill';

/**
 * Keeps the pill of a SidebarNav under its active item. Unlike the shared
 * useIndicator it writes to the DOM from the observer itself, so the pill never
 * trails an item that is moving, and it tells apart the three ways the target
 * can change:
 *
 * - another item is selected: the pill slides to it;
 * - the same item moves (rail, items joining or leaving): the pill follows at
 *   once, or the slide in progress is retargeted;
 * - there was no active item: the pill takes its place and fades in.
 */
export function useSidebarIndicator() {
  const nav = useRef<HTMLElement>(null);
  const pill = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const container = nav.current;
    const indicator = pill.current;
    if (!container || !indicator) return;
    let last: HTMLElement | null = null;
    let first = true;

    // Only what differs, so that watching the nav does not wake itself.
    const set = (property: string, value: string) => {
      if (indicator.style.getPropertyValue(property) !== value) {
        indicator.style.setProperty(property, value);
      }
    };
    const hide = (hidden: boolean) => {
      if (indicator.hasAttribute('data-hidden') !== hidden) {
        indicator.toggleAttribute('data-hidden', hidden);
      }
    };
    // Position and size apply at once; only the fade stays.
    const follow = () => set('transition-property', 'opacity');
    const slide = () => indicator.style.removeProperty('transition-property');
    const sliding = () =>
      (indicator.getAnimations?.() ?? []).some(
        (animation) =>
          'transitionProperty' in animation &&
          animation.transitionProperty !== 'opacity' &&
          animation.playState !== 'finished',
      );
    // offset* ignore transforms, so a popup that is still scaling in measures right.
    const measure = (element: HTMLElement) => {
      let left = 0;
      let top = 0;
      let node: HTMLElement | null = element;
      while (node && node !== container) {
        left += node.offsetLeft;
        top += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      return {
        '--indicator-left': `${left}px`,
        '--indicator-top': `${top}px`,
        '--indicator-width': `${element.offsetWidth}px`,
        '--indicator-height': `${element.offsetHeight}px`,
      };
    };

    const update = () => {
      const active = container.querySelector<HTMLElement>('li[data-active]');
      // A leaving item takes the pill with it: both fade at the pace of the exit.
      const leaving = active?.hasAttribute('data-ending-style') ?? false;
      set('transition-duration', leaving ? 'var(--lurt-duration-quick)' : '');

      if (active) {
        const rect = Object.entries(measure(active));
        const changed = rect.some(([name, value]) => indicator.style.getPropertyValue(name) !== value);
        const shown = !indicator.hasAttribute('data-hidden');

        if (first) set('transition', 'none');
        else if (!shown) follow();
        else if (active !== last) slide();
        else if (changed && !sliding()) follow();

        for (const [name, value] of rect) set(name, value);
        if (!first && !shown && !leaving) {
          // The new place has to be computed before the fade begins.
          void indicator.offsetWidth;
        }
        hide(leaving);
        if (first) {
          void indicator.offsetWidth;
          indicator.style.removeProperty('transition');
        }
      } else {
        hide(true);
      }
      last = active;
      first = false;
      if (!container.hasAttribute(placed)) container.setAttribute(placed, '');
    };

    const resize = new ResizeObserver(update);
    const observe = () => {
      resize.disconnect();
      resize.observe(container);
      for (const item of container.querySelectorAll('li')) resize.observe(item);
    };
    const mutation = new MutationObserver((records) => {
      if (records.some((record) => record.type === 'childList')) observe();
      update();
    });

    update();
    observe();
    mutation.observe(container, {
      subtree: true,
      childList: true,
      attributeFilter: ['data-active', 'data-ending-style'],
    });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, []);

  return { nav, pill };
}
