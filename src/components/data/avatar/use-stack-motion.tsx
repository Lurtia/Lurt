'use client';

// Motion for a row of overlapping items. Nothing changes size: one that joins
// fades in while it slides into its place and grows a little, one that leaves
// does the reverse, and the rest only move.
//
// The row is laid out in its final state at once, and each item is drawn back to
// where it was and released (FLIP). So the last frame is the layout itself. The
// places are measured on screen: the row's own start moves too, when it is
// centred, aligned to the end or right-to-left. Only along the row: across it,
// the layout keeps everyone centred as the row changes.

import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { useListEntries } from '../internal/list-motion';

interface Item {
  element: HTMLElement;
  /** Joining or leaving: only one of the two runs. */
  fade?: Animation | undefined;
  move?: Animation | undefined;
}

interface Row {
  items: Map<string, Item>;
  /** The keys that are staying, in order. */
  order: string;
  resize?: Animation | undefined;
}

/** What was on screen before React changed it. */
interface Snapshot {
  /** The middle of each item, along the row. */
  places: Map<string, number>;
  width: number;
  height: number;
}

/** The middle of an element, which scaling about it does not move. */
function place(element: Element) {
  const { x, width } = element.getBoundingClientRect();
  return x + width / 2;
}

/**
 * The row's items by key. One may be wrapped, in a link say: the key is then on
 * an element inside, and the wrapper is what moves.
 */
function itemsOf(container: HTMLElement) {
  const items = new Map<string, HTMLElement>();
  for (const child of container.children as HTMLCollectionOf<HTMLElement>) {
    const marked = child.matches('[data-list-key]')
      ? child
      : child.querySelector<HTMLElement>('[data-list-key]');
    const key = marked?.dataset.listKey;
    if (key !== undefined) items.set(key, child);
  }
  return items;
}

/** Out of the row's layout; a translation draws it where it was. */
function takeOut(element: HTMLElement) {
  const top = `${element.offsetTop}px`;
  element.inert = true;
  element.setAttribute('aria-hidden', 'true');
  element.setAttribute('data-exiting', '');
  Object.assign(element.style, { position: 'absolute', left: '0px', top, margin: '0' });
}

function putBack(element: HTMLElement) {
  element.inert = false;
  element.removeAttribute('aria-hidden');
  element.removeAttribute('data-exiting');
  for (const property of ['position', 'left', 'top', 'margin']) {
    element.style.removeProperty(property);
  }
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
  const snapshot = useRef<Snapshot | null>(null);

  // Read at the last moment: items may have moved since the last render.
  const measure = () => {
    const container = ref.current;
    if (!container) return;
    snapshot.current = {
      places: new Map(Array.from(itemsOf(container), ([key, element]) => [key, place(element)])),
      width: container.offsetWidth,
      height: container.offsetHeight,
    };
  };

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;
    const previous = row.current;
    const before = snapshot.current;
    const elements = itemsOf(container);

    const alive = entries.filter((entry) => !entry.exiting).map((entry) => entry.key);
    const order = alive.join('\n');

    const items = new Map<string, Item>();
    for (const entry of entries) {
      const element = elements.get(entry.key);
      // Nothing to animate: an item that did not mark itself, or a browser
      // without element.animate().
      if (!element || (entry.exiting && typeof element.animate !== 'function')) {
        if (entry.exiting) remove(entry.key);
        continue;
      }
      const known = previous?.items.get(entry.key);
      items.set(entry.key, known?.element === element ? known : { element });
    }

    const next: Row = { items, order, resize: previous?.resize };
    row.current = next;
    if (!previous || !before || previous.order === order) return;

    // Stop what moves the boxes, so that the final layout can be measured.
    previous.resize?.cancel();
    next.resize = undefined;
    for (const item of items.values()) item.move?.cancel();

    const leaving: [string, Item, Keyframe][] = [];
    const returning: [Item, Keyframe][] = [];
    for (const entry of entries) {
      const item = items.get(entry.key);
      if (!item) continue;
      const { element } = item;
      const out = element.hasAttribute('data-exiting');
      if (entry.exiting === out) continue;
      // Read before its fade stops, so that the next one starts from there.
      const { opacity, transform } = getComputedStyle(element);
      item.fade?.cancel();
      item.fade = undefined;
      if (entry.exiting) {
        takeOut(element);
        leaving.push([entry.key, item, { opacity, transform }]);
      } else {
        putBack(element);
        returning.push([item, { opacity, transform }]);
      }
    }

    const width = container.offsetWidth;
    const height = container.offsetHeight;
    const final = new Map(Array.from(items, ([key, item]) => [key, place(item.element)]));

    for (const [item, from] of returning) {
      const { opacity } = getComputedStyle(item.element);
      item.fade = item.element.animate?.(
        [from, { opacity, transform: 'none' }],
        motionTiming(item.element, 'base', 'standard'),
      );
    }
    for (const [key, item, from] of leaving) {
      const { element } = item;
      // The first one leaves towards the start, the others towards the end.
      const atStart = entries[0]?.key === key && alive.length > 0;
      item.fade = element.animate([from, away(element, atStart)], {
        ...motionTiming(element, 'quick', 'exit'),
        fill: 'forwards',
      });
      item.fade.finished.then(
        () => remove(key),
        () => {},
      );
    }

    // The row grows and shrinks with them, so that what follows it moves too.
    // An emptied row closes only once the last ones have faded: what is around it
    // need not move evenly as its height goes, and would pull them about.
    const emptied = alive.length === 0;
    const after = emptied ? motionTiming(container, 'quick', 'exit').duration : 0;
    if (
      (before.width !== width || before.height !== height) &&
      typeof container.animate === 'function' &&
      !prefersReducedMotion()
    ) {
      // The first into an empty row stay at its top while it opens: centred in no
      // height at all, they would start half above it.
      const held = previous.order === '' ? { alignItems: 'flex-start' } : {};
      next.resize = container.animate(
        [
          { width: `${before.width}px`, height: `${before.height}px`, minWidth: '0px', ...held },
          { width: `${width}px`, height: `${height}px`, minWidth: '0px', ...held },
        ],
        { ...motionTiming(container, 'base', 'standard'), delay: after, fill: 'backwards' },
      );
    }

    // Each item goes in a straight line from one point on screen to another,
    // while the row under it changes size.
    for (const [key, item] of items) {
      const { element } = item;
      const end = final.get(key);
      if (end === undefined || typeof element.animate !== 'function') continue;
      const leaves = element.hasAttribute('data-exiting');
      const joins = !leaves && !previous.items.has(key);
      const from = joins ? end : before.places.get(key);
      if (from === undefined) continue;
      // One that is leaving stays where it was.
      const to = leaves ? from : end;
      let start = from - place(element);
      // In an emptied row nothing has to make up for it: they are gone first.
      const stop = emptied ? start : to - end;
      if (prefersReducedMotion()) start = stop;
      if (start || stop) {
        item.move = element.animate([{ translate: `${start}px` }, { translate: `${stop}px` }], {
          ...motionTiming(element, 'base', 'standard'),
          fill: leaves ? 'forwards' : 'none',
        });
      }
    }

    for (const [index, key] of alive.entries()) {
      const item = items.get(key);
      if (!item || previous.items.has(key) || typeof item.element.animate !== 'function') continue;
      const { element } = item;
      const { opacity } = getComputedStyle(element);
      item.fade = element.animate(
        [away(element, index === 0 && alive.length > 1), { opacity, transform: 'none' }],
        motionTiming(element, 'base', 'standard'),
      );
    }
  });

  return { ref, children: [<BeforeUpdate key="before-update" take={measure} />, ...rendered] };
}
