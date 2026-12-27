'use client';

// The items of a group as they join and leave it. SidebarItem renders its own
// li, so each entry hands the transition state down to it.
import {
  Children,
  createContext,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

import { usePresence, type TransitionStatus } from '../../../lib/presence';
import { mergeEntries, type Entry } from '../transition-list';

export interface SidebarEntryState {
  /** For the li of the item. */
  ref: RefObject<HTMLElement | null>;
  status: TransitionStatus;
  /** Its height is changing, so what reaches out of it is clipped. */
  moving: boolean;
}

export const SidebarEntryContext = createContext<SidebarEntryState | null>(null);

const controls = 'li > a[href], li > button:not(:disabled)';

/** Moves focus to the item after a leaving one, else to the one before it. */
function passFocusOn(leaving: HTMLElement) {
  if (!leaving.contains(document.activeElement)) return;
  const sidebar = leaving.closest('[data-sidebar]');
  if (!sidebar) return;
  const staying = [...sidebar.querySelectorAll<HTMLElement>(controls)].filter(
    (control) => !control.closest('li[data-ending-style]'),
  );
  const after = staying.find(
    (control) => leaving.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  const target =
    after ?? staying.at(-1) ?? sidebar.querySelector<HTMLElement>('a[href], button:not(:disabled)');
  target?.focus();
}

function SidebarEntry({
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
  const [moving, setMoving] = useState(appear);
  if (status === 'ending' && !moving) setMoving(true);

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

  useEffect(() => {
    if (status !== undefined || !moving) return;
    let cancelled = false;
    const running = ref.current?.getAnimations?.() ?? [];
    void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
      if (!cancelled) setMoving(false);
    });
    return () => {
      cancelled = true;
    };
  }, [status, moving, ref]);

  if (!mounted) return null;

  return <SidebarEntryContext value={{ ref, status, moving }}>{children}</SidebarEntryContext>;
}

/** The keyed children of a group, each growing in when added and folding away when removed. */
export function SidebarEntries({ children }: { children: ReactNode }) {
  const previous = useRef<Entry[]>([]);
  const started = useRef(false);
  const [, rerender] = useReducer((count: number) => count + 1, 0);

  const entries = mergeEntries(previous.current, Children.toArray(children).filter(isValidElement));

  useLayoutEffect(() => {
    previous.current = entries;
    started.current = true;
  });

  return entries.map((entry) => (
    <SidebarEntry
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
    </SidebarEntry>
  ));
}
