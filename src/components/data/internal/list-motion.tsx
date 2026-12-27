'use client';

// Animates rows and items as they join, leave or change places in a list, for
// lists Base UI has no part for. Each item marks its element with
// `data-list-key={useListKey()}`; the list puts `ref` on the elements' parent.

import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

const ListKeyContext = createContext<string | undefined>(undefined);

export const useListKey = () => useContext(ListKeyContext);

interface Entry {
  key: string;
  element: ReactElement;
  exiting: boolean;
}

function toEntries(children: ReactNode): Entry[] {
  return Children.toArray(children)
    .filter(isValidElement)
    .map((element) => ({ key: String(element.key), element, exiting: false }));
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
  top: number;
  exit?: Animation | undefined;
}

export interface ListMotionOptions {
  /** 'y' opens and closes height, 'x' width. @default 'y' */
  axis?: 'x' | 'y';
  /** The flex gap between items (negative for overlapping ones), which closes with them. */
  gap?: number;
}

function collapsed(
  element: HTMLElement,
  { axis = 'y', gap = 0 }: ListMotionOptions,
): [Keyframe, Keyframe] {
  if (prefersReducedMotion()) return [{ opacity: 0 }, { opacity: getComputedStyle(element).opacity }];
  const open = getComputedStyle(element).opacity || '1';
  if (axis === 'x') {
    const first = !element.previousElementSibling;
    return [
      {
        width: '0px',
        minWidth: '0px',
        paddingInline: '0px',
        marginInlineStart: '0px',
        // An overlapping first item has to give the next one its overlap back.
        marginInlineEnd: `${first ? -gap : 0}px`,
        opacity: 0,
        overflow: 'clip',
      },
      {
        width: `${element.offsetWidth}px`,
        minWidth: '0px',
        opacity: open,
        overflow: 'clip',
      },
    ];
  }
  return [
    {
      height: '0px',
      minHeight: '0px',
      paddingBlock: '0px',
      marginTop: `${-gap}px`,
      opacity: 0,
      overflow: 'clip',
    },
    { height: `${element.offsetHeight}px`, minHeight: '0px', opacity: open, overflow: 'clip' },
  ];
}

export function useListMotion<T extends HTMLElement>(
  children: ReactNode,
  options: ListMotionOptions = {},
) {
  const [state, setState] = useState(() => ({ source: children, entries: toEntries(children) }));
  let entries = state.entries;
  if (state.source !== children) {
    entries = merge(state.entries, toEntries(children));
    setState({ source: children, entries });
  }

  const ref = useRef<T>(null);
  const items = useRef<Map<string, Item> | null>(null);
  const order = useRef<string[]>([]);

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;
    const previous = items.current;
    const next = new Map<string, Item>();
    for (const element of container.querySelectorAll<HTMLElement>(':scope > [data-list-key]')) {
      const key = element.dataset.listKey as string;
      next.set(key, { element, top: element.offsetTop, exit: previous?.get(key)?.exit });
    }

    const remove = (key: string) =>
      setState((current) => ({
        ...current,
        entries: current.entries.filter((entry) => entry.key !== key || !entry.exiting),
      }));

    const alive = entries.filter((entry) => !entry.exiting).map((entry) => entry.key);
    const kept = alive.filter((key) => order.current.includes(key));
    const keptBefore = order.current.filter((key) => alive.includes(key));
    const reordered = kept.join('\n') !== keptBefore.join('\n');

    for (const entry of entries) {
      const item = next.get(entry.key);
      if (!item) {
        // Nothing to animate: an item that did not mark itself.
        if (entry.exiting) remove(entry.key);
        continue;
      }
      const { element } = item;
      const canAnimate = typeof element.animate === 'function';
      const before = previous?.get(entry.key);

      if (entry.exiting) {
        element.inert = true;
        element.setAttribute('aria-hidden', 'true');
        element.setAttribute('data-exiting', '');
        if (item.exit) continue;
        if (!canAnimate) {
          remove(entry.key);
          continue;
        }
        const [closed, open] = collapsed(element, options);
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
        // Back again before it had left.
        item.exit.cancel();
        item.exit = undefined;
        element.inert = false;
        element.removeAttribute('aria-hidden');
        element.removeAttribute('data-exiting');
      } else if (previous && !before && canAnimate) {
        element.animate(collapsed(element, options), motionTiming(element, 'base', 'standard'));
      } else if (reordered && before && canAnimate && !prefersReducedMotion()) {
        const distance = before.top - item.top;
        if (distance !== 0) {
          element.animate(
            [{ translate: `0 ${distance}px` }, { translate: '0 0' }],
            motionTiming(element, 'base', 'standard'),
          );
        }
      }
    }

    items.current = next;
    order.current = alive;
  });

  return {
    ref,
    children: entries.map((entry) => (
      <ListKeyContext.Provider key={entry.key} value={entry.key}>
        {entry.element}
      </ListKeyContext.Provider>
    )),
  };
}
