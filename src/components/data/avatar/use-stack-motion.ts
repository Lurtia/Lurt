'use client';

// Motion for a row of overlapping items. Nothing changes size: one that joins
// fades in while it slides into its place and grows a little, one that leaves
// does the reverse, and the rest only move.
//
// The row is laid out in its final state at once, and each item is drawn back to
// where it was and released (FLIP). So the last frame is the layout itself.

import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { useListEntries } from '../internal/list-motion';

interface Item {
  element: HTMLElement;
  /** Where the layout puts it, in the row. */
  left: number;
  top: number;
  exit?: Animation | undefined;
  move?: Animation | undefined;
}

interface Row {
  items: Map<string, Item>;
  /** The keys that are staying, in order. */
  order: string;
  width: number;
  height: number;
  resize?: Animation | undefined;
}

const running = (animation: Animation | undefined) =>
  animation !== undefined && animation.playState !== 'finished' && animation.playState !== 'idle';

/** How far from its place a running move still draws the element. */
function offset(element: HTMLElement) {
  const [x = 0, y = 0] = getComputedStyle(element)
    .translate.split(' ')
    .map((value) => parseFloat(value) || 0);
  return { x, y };
}

const leaving = ['position', 'left', 'top', 'margin'] as const;

/** Out of the row's layout, but still drawn where it was. */
function takeOut(element: HTMLElement, left: number, top: number) {
  element.inert = true;
  element.setAttribute('aria-hidden', 'true');
  element.setAttribute('data-exiting', '');
  Object.assign(element.style, {
    position: 'absolute',
    left: `${left}px`,
    top: `${top}px`,
    margin: '0',
  });
}

function putBack(element: HTMLElement) {
  element.inert = false;
  element.removeAttribute('aria-hidden');
  element.removeAttribute('data-exiting');
  for (const property of leaving) element.style.removeProperty(property);
}

/** Off to the side and a little smaller: where an item comes from and leaves to. */
function away(element: HTMLElement, atStart: boolean): Keyframe {
  if (prefersReducedMotion()) return { opacity: 0 };
  const rtl = getComputedStyle(element).direction === 'rtl';
  const distance = Math.round(element.offsetWidth * 0.4) * (atStart !== rtl ? -1 : 1);
  return { opacity: 0, transform: `translateX(${distance}px) scale(0.8)` };
}

export function useStackMotion<T extends HTMLElement>(children: ReactNode) {
  const { entries, remove, children: rendered } = useListEntries(children);
  const ref = useRef<T>(null);
  const row = useRef<Row | null>(null);

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;
    const previous = row.current;
    const elements = new Map<string, HTMLElement>();
    for (const element of container.querySelectorAll<HTMLElement>(':scope > [data-list-key]')) {
      elements.set(element.dataset.listKey as string, element);
    }

    const alive = entries.filter((entry) => !entry.exiting).map((entry) => entry.key);
    const order = alive.join('\n');
    const changed = previous !== null && previous.order !== order;

    // Where everyone is on screen now, before anything is stopped or moved.
    const seen = new Map<string, { left: number; top: number }>();
    let width = previous?.width ?? 0;
    let height = previous?.height ?? 0;
    if (changed) {
      for (const [key, item] of previous.items) {
        const { x, y } = running(item.move) ? offset(item.element) : { x: 0, y: 0 };
        seen.set(key, { left: item.left + x, top: item.top + y });
        item.move?.cancel();
      }
      if (running(previous.resize)) {
        width = container.offsetWidth;
        height = container.offsetHeight;
      }
      previous.resize?.cancel();
    }

    const items = new Map<string, Item>();
    const exiting: [string, Item][] = [];

    // Those leaving come out first, so that the rest are measured without them.
    for (const [index, entry] of entries.entries()) {
      const element = elements.get(entry.key);
      if (!element) {
        // Nothing to animate: an item that did not mark itself.
        if (entry.exiting) remove(entry.key);
        continue;
      }
      const before = previous?.items.get(entry.key);
      const item: Item = { element, left: 0, top: 0, exit: before?.exit, move: before?.move };
      items.set(entry.key, item);

      if (!entry.exiting) {
        if (item.exit) {
          // Back again before it had left.
          item.exit.cancel();
          item.exit = undefined;
          putBack(element);
        }
        continue;
      }

      const from = seen.get(entry.key) ?? before ?? item;
      item.left = from.left;
      item.top = from.top;
      if (typeof element.animate !== 'function') {
        remove(entry.key);
        continue;
      }
      takeOut(element, item.left, item.top);
      if (item.exit) continue;
      // The first one leaves towards the start, the others towards the end.
      const { opacity, transform } = getComputedStyle(element);
      item.exit = element.animate(
        [{ opacity, transform }, away(element, index === 0 && alive.length > 0)],
        { ...motionTiming(element, 'quick', 'exit'), fill: 'forwards' },
      );
      exiting.push([entry.key, item]);
    }

    const resizing = changed && running(previous.resize);
    const next: Row = {
      items,
      order,
      // While the row is still changing size, keep the size it is heading for.
      width: resizing ? previous.width : container.offsetWidth,
      height: resizing ? previous.height : container.offsetHeight,
      resize: previous?.resize,
    };

    for (const [index, key] of alive.entries()) {
      const item = items.get(key);
      if (!item) continue;
      const { element } = item;
      item.left = element.offsetLeft;
      item.top = element.offsetTop;
      if (!previous || typeof element.animate !== 'function') continue;

      const from = seen.get(key) ?? previous.items.get(key);
      if (!from) {
        const { opacity } = getComputedStyle(element);
        element.animate(
          [away(element, index === 0 && alive.length > 1), { opacity, transform: 'none' }],
          motionTiming(element, 'base', 'standard'),
        );
        continue;
      }
      const x = from.left - item.left;
      const y = from.top - item.top;
      if (changed && (x || y) && !prefersReducedMotion()) {
        item.move = element.animate(
          [{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }],
          motionTiming(element, 'base', 'standard'),
        );
      }
    }

    // The row grows and shrinks with them, so that what follows it moves too.
    if (
      changed &&
      (width !== next.width || height !== next.height) &&
      typeof container.animate === 'function' &&
      !prefersReducedMotion()
    ) {
      next.resize = container.animate(
        [
          { width: `${width}px`, height: `${height}px`, minWidth: '0px' },
          { width: `${next.width}px`, height: `${next.height}px`, minWidth: '0px' },
        ],
        motionTiming(container, 'base', 'standard'),
      );
    }

    for (const [key, item] of exiting) {
      item.exit?.finished.then(
        () => remove(key),
        () => {},
      );
    }
    row.current = next;
  });

  return { ref, children: rendered };
}
