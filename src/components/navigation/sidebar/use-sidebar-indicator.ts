'use client';

import { useLayoutEffect, useRef } from 'react';

import { closedPanelSelector } from './sidebar-branch';
import { leavingSelector } from './sidebar-entries';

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
 *
 * It watches the same sizes to tell when the items no longer fit the sidebar, and
 * the nav has to scroll.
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
    const ownTabIndex = !container.hasAttribute('tabindex');

    // The nav becomes a scroller only when the sidebar is too short for it: at
    // any other time nothing may clip what reaches out of the rail.
    const fit = () => {
      // By the boxes, as what a folding group still paints does not count, and
      // with their margins: a moving one has a negative one to close its gap.
      const bottom = Math.max(
        0,
        ...Array.from(container.children, (child) => {
          const element = child as HTMLElement;
          const margin = parseFloat(getComputedStyle(element).marginBottom || '0');
          return element.offsetTop + element.offsetHeight + Math.min(0, margin);
        }),
      );
      const room =
        container.clientHeight - parseFloat(getComputedStyle(container).paddingBottom || '0');
      // Offsets are whole pixels, so a rounding error is not an overflow.
      const scrolls = container.clientHeight > 0 && bottom > room + 2;
      if (container.hasAttribute('data-scrolls') === scrolls) return;
      container.toggleAttribute('data-scrolls', scrolls);
      // Firefox would add a Tab stop for the scroller; its items scroll it.
      if (!ownTabIndex) return;
      if (scrolls) container.setAttribute('tabindex', '-1');
      else container.removeAttribute('tabindex');
    };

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
        left,
        top,
        width: element.offsetWidth,
        height: element.offsetHeight,
      };
    };
    // A group that is growing in or folding away clips its items. The pill is
    // outside it, so it is cut off at the same edge.
    const clip = (element: HTMLElement) => {
      const section = element.closest<HTMLElement>(
        '[data-sidebar-section][data-moving], [data-sidebar-branch][data-moving]',
      );
      let cut = 0;
      if (section && !sliding()) {
        const item = measure(element);
        // The inner box: while the track of the group is a fraction of itself,
        // the outer one is taller than what it shows.
        const box = measure(section.firstElementChild as HTMLElement);
        cut = Math.min(item.height, item.top + item.height - box.top - box.height);
      }
      set('clip-path', cut > 0 ? `inset(0 0 ${cut}px 0)` : '');
    };

    const update = () => {
      fit();
      // Not one in a closed branch: the row above it is marked for it.
      const active =
        Array.from(container.querySelectorAll<HTMLElement>('[data-sidebar-row][data-active]')).find(
          (row) => !row.closest(closedPanelSelector),
        ) ?? null;
      // A leaving item or group takes the pill with it: both fade at the pace of
      // the exit.
      const leaving = Boolean(active?.closest(leavingSelector));
      set('transition-duration', leaving ? 'var(--lurt-duration-quick)' : '');

      if (active) {
        const rect = Object.entries(measure(active)).map(
          ([name, value]) => [`--indicator-${name}`, `${value}px`] as const,
        );
        const changed = rect.some(
          ([name, value]) => indicator.style.getPropertyValue(name) !== value,
        );
        const shown = !indicator.hasAttribute('data-hidden');

        if (first) set('transition', 'none');
        else if (!shown) follow();
        else if (active !== last) slide();
        else if (changed && !sliding()) follow();

        for (const [name, value] of rect) set(name, value);
        clip(active);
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
      if (!container.hasAttribute(placed)) container.setAttribute(placed, '');
    };

    const resize = new ResizeObserver(update);
    const observe = () => {
      resize.disconnect();
      resize.observe(container);
      for (const element of container.querySelectorAll('li, [data-sidebar-section]')) {
        resize.observe(element);
      }
    };
    const mutation = new MutationObserver((records) => {
      if (records.some((record) => record.type === 'childList')) observe();
      update();
    });

    // Firefox leaves an item that is partly in view where it is, with its focus
    // ring cut off.
    const reveal = ({ target }: FocusEvent) => {
      const control = target as HTMLElement;
      if (container.hasAttribute('data-scrolls') && control.matches(':focus-visible')) {
        control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    };
    container.addEventListener('focusin', reveal);

    update();
    // A branch that holds the current page marks its row a render later: until
    // then the pill still takes its place without moving or fading.
    const settled = requestAnimationFrame(() => {
      first = false;
    });
    observe();
    mutation.observe(container, {
      subtree: true,
      childList: true,
      attributeFilter: ['data-active', 'data-closed', 'data-ending-style', 'data-moving'],
    });
    return () => {
      cancelAnimationFrame(settled);
      resize.disconnect();
      mutation.disconnect();
      container.removeEventListener('focusin', reveal);
      // Or the next run would take the tabindex for the caller's.
      container.removeAttribute('data-scrolls');
      if (ownTabIndex) container.removeAttribute('tabindex');
    };
  }, []);

  return { nav, pill };
}
