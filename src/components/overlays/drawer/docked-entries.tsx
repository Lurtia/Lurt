'use client';

// The items of a docked drawer as they join and leave it. DockedDrawerItem
// renders its own li, so each entry hands the transition state down to it.
import {
  Children,
  createContext,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';

import { usePresence, type TransitionStatus } from '../../../lib/presence';
import { mergeEntries, type Entry } from '../../navigation/transition-list';

export const DockedEntryContext = createContext<{
  /** For the li of the item. */
  ref: RefObject<HTMLElement | null>;
  status: TransitionStatus;
} | null>(null);

/** Moves focus to the item after a leaving one, else to the one before it. */
function passFocusOn(leaving: HTMLElement) {
  if (!leaving.contains(document.activeElement)) return;
  const nav = leaving.closest('nav');
  if (!nav) return;
  const staying = [...nav.querySelectorAll<HTMLElement>('[data-rail-item]:not(:disabled)')].filter(
    (item) => !item.closest('li[data-ending-style]'),
  );
  const after = staying.find(
    (item) => leaving.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  (after ?? staying.at(-1))?.focus();
}

function DockedEntry({
  present,
  appear,
  onExited,
  children,
}: {
  present: boolean;
  appear: boolean;
  onExited: () => void;
  children: ReactNode;
}) {
  const { mounted, status, ref } = usePresence(present, { appear });

  useEffect(() => {
    if (!present && !mounted) onExited();
  }, [present, mounted, onExited]);

  useLayoutEffect(() => {
    const item = ref.current;
    if (!item) return;
    if (status === 'ending') passFocusOn(item);
    // Set here and not as a prop: focus has to move away first.
    item.inert = status === 'ending';
  }, [status, ref]);

  if (!mounted) return null;

  return <DockedEntryContext value={{ ref, status }}>{children}</DockedEntryContext>;
}

/** The keyed items, each growing in when added and folding away when removed. */
export function DockedEntries({ children }: { children: ReactNode }) {
  const previous = useRef<Entry[]>([]);
  const started = useRef(false);
  const [, rerender] = useReducer((count: number) => count + 1, 0);

  const entries = mergeEntries(previous.current, Children.toArray(children).filter(isValidElement));

  useLayoutEffect(() => {
    previous.current = entries;
    started.current = true;
  });

  return entries.map((entry) => (
    <DockedEntry
      key={entry.key}
      present={entry.present}
      appear={started.current}
      onExited={() => {
        const left = previous.current.filter((other) => other.key !== entry.key || other.present);
        if (left.length === previous.current.length) return;
        previous.current = left;
        rerender();
      }}
    >
      {entry.node}
    </DockedEntry>
  ));
}
