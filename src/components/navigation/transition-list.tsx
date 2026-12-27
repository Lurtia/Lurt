'use client';

import {
  Children,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../lib/cn';
import { usePresence } from '../../lib/presence';

export interface Entry {
  key: string;
  node: ReactElement;
  present: boolean;
}

/** Puts the entries that are gone back where they were, marked as leaving. */
export function mergeEntries(previous: Entry[], next: ReactElement[]): Entry[] {
  const merged: Entry[] = next.map((node) => ({ key: String(node.key), node, present: true }));
  let at = 0;
  for (const entry of previous) {
    const index = merged.findIndex((other) => other.key === entry.key);
    if (index === -1) merged.splice(at++, 0, { ...entry, present: false });
    else at = index + 1;
  }
  return merged;
}

function Item({
  present,
  appear,
  onExited,
  className,
  children,
}: {
  present: boolean;
  appear: boolean;
  onExited: () => void;
  className?: string;
  children: ReactNode;
}) {
  const { mounted, status, ref } = usePresence(present, { appear });

  useEffect(() => {
    if (!present && !mounted) onExited();
  }, [present, mounted, onExited]);

  if (!mounted) return null;

  return (
    <li
      ref={ref as Ref<HTMLLIElement>}
      className={cn('motion-item', className)}
      inert={status === 'ending'}
      data-starting-style={status === 'starting' ? '' : undefined}
      data-ending-style={status === 'ending' ? '' : undefined}
    >
      <div>{children}</div>
    </li>
  );
}

/**
 * The keyed children of a list, each in an `li` that grows in when it is added
 * and shrinks away when it is removed.
 */
export function TransitionList({
  itemClassName,
  children,
}: {
  itemClassName?: string;
  children: ReactNode;
}) {
  const previous = useRef<Entry[]>([]);
  const started = useRef(false);
  const [, rerender] = useReducer((count: number) => count + 1, 0);

  const entries = mergeEntries(previous.current, Children.toArray(children).filter(isValidElement));

  useLayoutEffect(() => {
    previous.current = entries;
    started.current = true;
  });

  return entries.map((entry) => (
    <Item
      key={entry.key}
      present={entry.present}
      appear={started.current}
      className={itemClassName}
      onExited={() => {
        const left = previous.current.filter((other) => other.key !== entry.key || other.present);
        if (left.length === previous.current.length) return;
        previous.current = left;
        rerender();
      }}
    >
      {entry.node}
    </Item>
  ));
}
