'use client';

import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useLayoutEffect,
  useReducer,
  useRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';

import { mergeEntries, type Entry } from '../transition-list';

/** Every destination gets an item of its own, one out of a fragment too. */
function flatten(children: ReactNode): ReactElement[] {
  return Children.toArray(children)
    .filter(isValidElement)
    .flatMap((child) => {
      if (child.type !== Fragment) return [child];
      const inside = (child.props as { children?: ReactNode }).children;
      return flatten(inside).map((inner) =>
        cloneElement(inner, { key: `${child.key}/${inner.key}` }),
      );
    });
}

const staying = 'li:not([data-leaving])';

/** Where focus goes in the bar: the current destination, else the first. */
export function destinationToFocus(bar: ParentNode | null) {
  return (
    bar?.querySelector<HTMLElement>(`${staying} [aria-current]`) ??
    bar?.querySelector<HTMLElement>(`${staying} :is(a, button, [tabindex])`)
  );
}

/** Focus in a destination that leaves goes to the current one, else a neighbour. */
function handOverFocus(from: HTMLLIElement) {
  if (!from.contains(document.activeElement)) return;
  const items = Array.from(from.parentElement!.children);
  const at = items.indexOf(from);
  const neighbour = [...items.slice(at + 1), ...items.slice(0, at).reverse()].find((item) =>
    item.matches(staying),
  );
  (
    from.parentElement!.querySelector<HTMLElement>(`${staying} [aria-current]`) ??
    neighbour?.querySelector<HTMLElement>('a, button, [tabindex]')
  )?.focus();
}

// Unlike offsetWidth not rounded, and unlike a client rect not scaled by a
// popup that is still opening.
const widthOf = (item: HTMLLIElement) =>
  (item.firstElementChild && parseFloat(getComputedStyle(item.firstElementChild).width)) || 0;

/**
 * The list of destinations. One that is added unfolds to its width and fades in,
 * one that is removed stays until it has folded away. `motion-destination` says
 * how; this measures, and sets the states it transitions between.
 */
export function Destinations({
  className,
  spread,
  children,
}: {
  className: string;
  /** The free space goes between the destinations, each 80px wide. */
  spread: boolean;
  children: ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const previous = useRef<Entry[]>([]);
  const started = useRef(false);
  const seen = useRef(new WeakMap<HTMLLIElement, { present: boolean; turn: number }>());
  const [, rerender] = useReducer((count: number) => count + 1, 0);

  const entries = mergeEntries(previous.current, flatten(children));
  const present = entries.filter((entry) => entry.present);

  useLayoutEffect(() => {
    previous.current = entries;
    const items = Array.from(list.current!.children) as HTMLLIElement[];
    const changed = items.flatMap((item, index) => {
      const entry = entries[index]!;
      const before = seen.current.get(item);
      const turned = before ? before.present !== entry.present : started.current;
      const turn = (before?.turn ?? 0) + (turned ? 1 : 0);
      seen.current.set(item, { present: entry.present, turn });
      return turned ? [{ item, turn, key: entry.key, present: entry.present }] : [];
    });
    started.current = true;
    if (changed.length === 0) return;

    // Everything is read before anything is written. One that joins is measured
    // as it will be once those on their way out are gone.
    const atRest = changed.filter(({ item }) => !item.hasAttribute('data-moving'));
    const widths = new Map(
      atRest.filter((change) => !change.present).map(({ item }) => [item, widthOf(item)]),
    );
    const joining = atRest.filter((change) => change.present);
    if (spread) {
      // Line items share the width equally. Their margins are still on the way
      // from the old count, so measuring one now would find it squeezed.
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const share = (parseFloat(getComputedStyle(list.current!).width) || 0) / present.length;
      for (const { item } of joining) widths.set(item, Math.min(5 * root, share));
    } else if (joining.length > 0) {
      const gone = items.filter((_, index) => !entries[index]!.present);
      for (const item of gone) item.style.position = 'absolute';
      for (const { item } of joining) widths.set(item, widthOf(item));
      for (const item of gone) item.style.position = '';
    }

    for (const { item, present } of atRest) {
      item.setAttribute('data-moving', '');
      // A new one starts folded, without a way there. Not one that leaves:
      // that would cut short what it has just started to transition.
      if (present) {
        item.setAttribute('data-still', '');
        item.setAttribute('data-collapsed', '');
      }
      const width = `${widths.get(item)}px`;
      item.style.setProperty('--item-width', width);
      item.style.width = width;
    }
    // The start has to be computed, or there is nothing to transition from.
    list.current!.getBoundingClientRect();

    for (const { item, present } of changed) {
      item.removeAttribute('data-still');
      if (!present) handOverFocus(item);
      item.inert = !present;
      item.toggleAttribute('data-collapsed', !present);
    }

    for (const { item, turn, key, present } of changed) {
      const running = (item.getAnimations?.({ subtree: true }) ?? []).filter(
        (animation) => animation.effect?.getComputedTiming().endTime !== Infinity,
      );
      const done = () => {
        // It has turned round since, and that turn finishes it.
        if (seen.current.get(item)?.turn !== turn) return;
        if (present) {
          item.removeAttribute('data-moving');
          item.style.removeProperty('--item-width');
          item.style.width = '';
          return;
        }
        previous.current = previous.current.filter((entry) => entry.key !== key);
        rerender();
      };
      if (running.length === 0) done();
      else void Promise.allSettled(running.map((animation) => animation.finished)).then(done);
    }
  });

  return (
    <ul ref={list} className={className} style={{ '--items': present.length } as CSSProperties}>
      {entries.map((entry, index) => (
        <li
          key={entry.key}
          className="motion-destination group/item flex min-w-0 empty:hidden"
          // The outer corners. One on its way out at an end keeps its own.
          data-first={index === 0 || entry === present[0] ? '' : undefined}
          data-last={index === entries.length - 1 || entry === present.at(-1) ? '' : undefined}
          data-spread={spread ? '' : undefined}
          // From React, so that it holds from the first style that is computed:
          // Firefox mishandles a margin that changes twice in one frame.
          data-leaving={entry.present ? undefined : ''}
        >
          {entry.node}
        </li>
      ))}
    </ul>
  );
}
