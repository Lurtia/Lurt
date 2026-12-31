'use client';

// Animates rows and items as they join, leave or change places in a list, for
// lists Base UI has no part for. Each item marks its element with
// `data-list-key={useListKey()}`; the list puts `ref` on the elements' parent.

import {
  Children,
  createContext,
  Fragment,
  isValidElement,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

const ListKeyContext = createContext<string | undefined>(undefined);
const ListExitingContext = createContext(false);

export const useListKey = () => useContext(ListKeyContext);
/** The item has been removed and is only here to animate out. */
export const useListExiting = () => useContext(ListExitingContext);

interface Entry {
  key: string;
  element: ReactElement;
  exiting: boolean;
}

/** The items by key, those grouped in a fragment each on their own. */
export function toEntries(children: ReactNode, prefix = ''): Entry[] {
  return Children.toArray(children)
    .filter(isValidElement)
    .flatMap((element) => {
      const key = prefix + String(element.key);
      return element.type === Fragment
        ? toEntries((element.props as { children?: ReactNode }).children, key)
        : [{ key, element, exiting: false }];
    });
}

/** The new items, with the removed ones left where they were. */
function merge(previous: Entry[], next: Entry[]) {
  const result = [...next];
  let insertAt = 0;
  for (const entry of previous) {
    const index = result.findIndex((other) => other.key === entry.key);
    if (index >= 0) {
      insertAt = index + 1;
    } else {
      result.splice(insertAt, 0, { ...entry, exiting: true });
      insertAt += 1;
    }
  }
  return result;
}

interface Item {
  element: HTMLElement;
  /** Opening up, or closing: only one of the two runs. */
  open?: Animation | undefined;
  exit?: Animation | undefined;
  move?: Animation | undefined;
}

const itemsOf = (container: HTMLElement) =>
  container.querySelectorAll<HTMLElement>(':scope > [data-list-key]');

/** Where an item is drawn, which is not where it is laid out while it moves. */
function drawnTop(element: HTMLElement) {
  const [, y = ''] = (getComputedStyle(element).translate || '').split(' ');
  return element.offsetTop + (parseFloat(y) || 0);
}

/**
 * The children by key, keeping each one that was removed until `remove` is
 * called for it, so that it can animate out.
 */
export function useListEntries(children: ReactNode) {
  const [state, setState] = useState(() => ({ source: children, entries: toEntries(children) }));
  let entries = state.entries;
  if (state.source !== children) {
    entries = merge(state.entries, toEntries(children));
    setState({ source: children, entries });
  }

  const remove = (key: string) =>
    setState((current) => ({
      ...current,
      entries: current.entries.filter((entry) => entry.key !== key || !entry.exiting),
    }));

  return {
    entries,
    remove,
    /** What to render in place of `children`. */
    children: entries.map((entry) => (
      <ListKeyContext.Provider key={entry.key} value={entry.key}>
        <ListExitingContext.Provider value={entry.exiting}>
          {entry.element}
        </ListExitingContext.Provider>
      </ListKeyContext.Provider>
    )),
  };
}

export interface ListMotionOptions {
  /** How far an item draws above its own box, such as a line, and must keep drawing. */
  overhang?: number;
}

/** Cuts off what no longer fits a collapsing item. */
const clip = ({ overhang }: ListMotionOptions): Keyframe =>
  overhang ? { clipPath: `inset(-${overhang}px 0 0)` } : { overflow: 'clip' };

/** The item closed, and as it is drawn right now. */
function collapsed(element: HTMLElement, options: ListMotionOptions): [Keyframe, Keyframe] {
  const { opacity = '1', marginTop = '0px' } = getComputedStyle(element);
  // The gap between items closes with them.
  const gap = parseFloat(getComputedStyle(element.parentElement!).rowGap) || 0;
  if (prefersReducedMotion()) return [{ opacity: 0 }, { opacity: opacity || '1' }];
  return [
    {
      height: '0px',
      minHeight: '0px',
      paddingBlock: '0px',
      marginTop: `${-gap}px`,
      opacity: 0,
      ...clip(options),
    },
    {
      height: `${element.offsetHeight}px`,
      minHeight: '0px',
      marginTop: marginTop || '0px',
      opacity: opacity || '1',
      ...clip(options),
    },
  ];
}

export function useListMotion<T extends HTMLElement>(
  children: ReactNode,
  options: ListMotionOptions = {},
) {
  const list = useListEntries(children);
  const { entries, remove } = list;

  const ref = useRef<T>(null);
  const items = useRef<Map<string, Item> | null>(null);
  const order = useRef<string[]>([]);
  const tops = useRef(new Map<string, number>());

  // Read at the last moment: items may have moved since the last render.
  const measure = () => {
    if (!ref.current) return;
    tops.current = new Map(
      Array.from(itemsOf(ref.current), (element) => [
        element.dataset.listKey as string,
        drawnTop(element),
      ]),
    );
  };

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;
    const previous = items.current;
    const next = new Map<string, Item>();
    for (const element of itemsOf(container)) {
      const key = element.dataset.listKey as string;
      const { open, exit, move } = previous?.get(key) ?? {};
      next.set(key, { element, open, exit, move });
    }

    const alive = entries.filter((entry) => !entry.exiting).map((entry) => entry.key);
    const kept = alive.filter((key) => order.current.includes(key));
    const keptBefore = order.current.filter((key) => alive.includes(key));
    const reordered = kept.join('\n') !== keptBefore.join('\n');
    // Without motion an item on its way out keeps its full size, so where others
    // take its place, as on a new page, both would stand there at once.
    const replaced =
      prefersReducedMotion() && previous !== null && alive.some((key) => !previous.has(key));

    for (const entry of entries) {
      const item = next.get(entry.key);
      if (!item) {
        // Nothing to animate: an item that did not mark itself.
        if (entry.exiting) remove(entry.key);
        continue;
      }
      const { element } = item;
      const canAnimate = typeof element.animate === 'function';

      if (entry.exiting) {
        element.inert = true;
        element.setAttribute('aria-hidden', 'true');
        element.setAttribute('data-exiting', '');
        if (item.exit) continue;
        if (!canAnimate || replaced) {
          remove(entry.key);
          continue;
        }
        // Read before the item stops opening, so that it closes from there.
        const [closed, open] = collapsed(element, options);
        item.open?.cancel();
        item.open = undefined;
        const exit = element.animate([open, closed], {
          ...motionTiming(element, 'base', 'standard'),
          fill: 'forwards',
        });
        item.exit = exit;
        exit.finished.then(
          () => remove(entry.key),
          () => {},
        );
        continue;
      }

      if (item.exit) {
        // Back again before it had left: open up again from where it got to.
        const [, from] = collapsed(element, options);
        item.exit.cancel();
        item.exit = undefined;
        element.inert = false;
        element.removeAttribute('aria-hidden');
        element.removeAttribute('data-exiting');
        const [, open] = collapsed(element, options);
        item.open = element.animate(
          [from, { ...open, marginTop: '0px' }],
          motionTiming(element, 'base', 'standard'),
        );
      } else if (previous && !previous.has(entry.key) && canAnimate) {
        item.open = element.animate(
          collapsed(element, options),
          motionTiming(element, 'base', 'standard'),
        );
      }
    }

    // Once every item that joins or leaves is as it starts out, the others are
    // laid out where their move ends.
    if (reordered && !prefersReducedMotion()) {
      for (const key of kept) {
        const item = next.get(key);
        const before = tops.current.get(key);
        if (!item || before === undefined || typeof item.element.animate !== 'function') continue;
        item.move?.cancel();
        const distance = before - item.element.offsetTop;
        if (distance === 0) continue;
        item.move = item.element.animate(
          [{ translate: `0 ${distance}px` }, { translate: '0 0' }],
          motionTiming(item.element, 'base', 'standard'),
        );
      }
    }

    items.current = next;
    order.current = alive;
  });

  return {
    ref,
    children: [<BeforeUpdate key="before-update" take={measure} />, ...list.children],
  };
}
