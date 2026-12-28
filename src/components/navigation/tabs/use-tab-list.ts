'use client';

import { useEffect, useLayoutEffect, useRef, type FocusEvent, type RefObject } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { createIndicatorFade, createTabMotion } from './tab-motion';

/** How much of the next tab stays in view beside the selected one, in px. */
const peek = 32;

const tabsOf = (list: HTMLElement) =>
  Array.from(list.querySelectorAll<HTMLElement>('[role="tab"]'));
const selectedTab = (list: HTMLElement) =>
  list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');

/**
 * Scrolls the list, never the page, until the selected tab is in view. Smoothly,
 * it goes on the indicator's duration and curve: the indicator scrolls with the
 * list, and any other pace would throw it off course. Returns how to stop.
 */
function reveal(list: HTMLElement, smooth: boolean) {
  const tab = selectedTab(list);
  const max = list.scrollWidth - list.clientWidth;
  if (!tab || max <= 0) return;
  const box = list.getBoundingClientRect();
  const target = tab.getBoundingClientRect();
  const room = Math.max(0, Math.min(peek, (box.width - target.width) / 2));
  const before = target.left - room - box.left;
  const after = target.right + room - box.right;
  const { direction, paddingLeft, paddingRight } = getComputedStyle(list);
  const rtl = direction === 'rtl';
  let by = before < 0 ? before : after > 0 ? after : 0;
  // A tab wider than the list shows its start, where its label begins.
  if (target.width > box.width) {
    by = rtl
      ? target.right + (parseFloat(paddingRight) || 0) - box.right
      : target.left - (parseFloat(paddingLeft) || 0) - box.left;
  }

  const from = list.scrollLeft;
  // scrollLeft runs from 0 down to -max from right to left.
  const [min, limit] = rtl ? [-max, 0] : [0, max];
  const to = Math.min(limit, Math.max(min, from + by));
  if (to === from) return;
  const scroll = (left: number) => list.scrollTo?.({ left, behavior: 'instant' });
  if (!smooth || typeof list.animate !== 'function') {
    scroll(to);
    return;
  }

  // No keyframes: only a clock.
  const clock = list.animate(null, motionTiming(list, 'base', 'standard'));
  let frame = requestAnimationFrame(function step() {
    scroll(from + (to - from) * (clock.effect?.getComputedTiming().progress ?? 1));
    if (clock.playState !== 'finished') frame = requestAnimationFrame(step);
  });
  return () => {
    cancelAnimationFrame(frame);
    clock.cancel();
  };
}

/**
 * What Base UI leaves to a tab list: the selected tab stays in view when the
 * list scrolls, Tab enters on the selected tab, tabs that are added or removed
 * fold in and out, and removing the focused tab moves focus to its neighbour.
 * Returns the list's focus handler, and what to call before the list changes.
 */
export function useTabList(ref: RefObject<HTMLElement | null>) {
  const tabbing = useRef(false);
  const motion = useRef<ReturnType<typeof createTabMotion>>(null);

  useEffect(() => {
    const doc = ref.current?.ownerDocument;
    if (!doc) return;
    const onKeyDown = (event: KeyboardEvent) => {
      tabbing.current = event.key === 'Tab';
    };
    const release = () => {
      tabbing.current = false;
    };
    doc.addEventListener('keydown', onKeyDown, true);
    doc.addEventListener('keyup', release, true);
    doc.addEventListener('pointerdown', release, true);
    return () => {
      doc.removeEventListener('keydown', onKeyDown, true);
      doc.removeEventListener('keyup', release, true);
      doc.removeEventListener('pointerdown', release, true);
    };
  }, [ref]);

  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const doc = list.ownerDocument;

    let focused: HTMLElement | null = null;
    let focusedIndex = -1;
    const onFocusIn = (event: globalThis.FocusEvent) => {
      focused = event.target as HTMLElement;
      focusedIndex = tabsOf(list).indexOf(focused);
    };
    const onFocusOut = (event: globalThis.FocusEvent) => {
      const left = event.target;
      // Forget it if the user moved on, not if it is being taken away.
      queueMicrotask(() => {
        if (focused === left && focused?.isConnected && doc.activeElement !== left) focused = null;
      });
    };
    list.addEventListener('focusin', onFocusIn);
    list.addEventListener('focusout', onFocusOut);

    let selected = selectedTab(list);
    let stop: (() => void) | undefined;
    const tabs = createTabMotion(list);
    const fadeIndicator = createIndicatorFade(list);
    fadeIndicator();
    motion.current = tabs;
    tabs.take();
    const settled = () => {
      stop?.();
      stop = reveal(list, !prefersReducedMotion());
    };
    const mutation = new MutationObserver((records) => {
      if (focused && !focused.isConnected) {
        const rest = tabsOf(list);
        if (doc.activeElement === doc.body) {
          rest[Math.min(Math.max(focusedIndex, 0), rest.length - 1)]?.focus();
        } else focused = null;
      } else if (focused) focusedIndex = tabsOf(list).indexOf(focused);

      // While tabs fold, the selected one is not yet where it will be.
      const folding = tabs.apply(records, settled);
      fadeIndicator();
      const next = selectedTab(list);
      if (next === selected) return;
      selected = next;
      stop?.();
      if (folding) return;
      // Picked while tabs fold: the indicator takes its usual way from here.
      tabs.stop();
      stop = reveal(list, !prefersReducedMotion());
    });
    mutation.observe(list, {
      subtree: true,
      childList: true,
      attributes: true,
      // The indicator's own two, to know where it was when it goes.
      attributeFilter: ['aria-selected', 'hidden', 'style'],
    });

    // Fires once on observing, which brings the default tab into view, and then
    // when the list gets narrower or wider.
    let width = -1;
    const resize = new ResizeObserver(() => {
      if (width === list.clientWidth) return;
      width = list.clientWidth;
      stop?.();
      reveal(list, false);
    });
    resize.observe(list);
    // Base UI scrolls too, once the tabs are registered, and to the end of a tab
    // wider than the list: its start wins. WebKit can report that smooth scroll
    // before it has moved, so wait for a position to take back.
    const showStart = () => {
      const tab = selectedTab(list);
      if (!tab || tab.offsetWidth <= list.clientWidth) return;
      const from = list.scrollLeft;
      // Also ends the smooth scroll under way.
      reveal(list, false);
      if (list.scrollLeft !== from) list.removeEventListener('scroll', showStart);
    };
    list.addEventListener('scroll', showStart);

    return () => {
      list.removeEventListener('scroll', showStart);
      list.removeEventListener('focusin', onFocusIn);
      list.removeEventListener('focusout', onFocusOut);
      mutation.disconnect();
      resize.disconnect();
      stop?.();
      tabs.stop();
      motion.current = null;
    };
  }, [ref]);

  const take = () => motion.current?.take();

  // A React handler, so that it runs together with Base UI's own.
  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const list = event.currentTarget;
    const target = event.target;
    if (!tabbing.current || list.contains(event.relatedTarget)) return;
    const tab = selectedTab(list);
    if (!tab || tab === target || tab.hasAttribute('data-disabled')) return;
    // After Base UI has taken note of the tab that got focus first.
    queueMicrotask(() => {
      if (list.ownerDocument.activeElement === target) tab.focus();
    });
  };

  return { onFocus, take };
}
