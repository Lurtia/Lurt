'use client';

// The items of a group, and the groups of a nav, as they join and leave. What is
// animated renders its own element, so each entry hands the transition state
// down to it.
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';

import { usePresence, type TransitionStatus } from '../../../lib/presence';
import { mergeEntries, type Entry } from '../transition-list';
import { closedPanelSelector } from './sidebar-branch';

export interface SidebarEntryState {
  /** For the li of an item, or the box of a group. */
  ref: RefObject<HTMLElement | null>;
  status: TransitionStatus;
  /** Its height is changing, so what reaches out of it is clipped. */
  moving: boolean;
}

export const SidebarEntryContext = createContext<SidebarEntryState | null>(null);

/** Whether the SidebarNav draws a line between its groups. */
export const SidebarDividersContext = createContext(false);

const controls = '[data-sidebar-row] > a[href], [data-sidebar-row] > button:not(:disabled)';

/** An item or a group on its way out. */
export const leavingSelector = 'li[data-ending-style], [data-sidebar-section][data-ending-style]';

/** Moves focus to the item after what is leaving, else to the one before it. */
function passFocusOn(leaving: HTMLElement) {
  if (!leaving.contains(document.activeElement)) return;
  const sidebar = leaving.closest('[data-sidebar]');
  if (!sidebar) return;
  const staying = [...sidebar.querySelectorAll<HTMLElement>(controls)].filter(
    (control) => !control.closest(leavingSelector) && !control.closest(closedPanelSelector),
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

/**
 * The box of one child of a SidebarNav, usually a group, which grows in and
 * folds away with it. A child that renders nothing takes no room.
 */
export function SidebarSection({ children }: { children: ReactNode }) {
  const entry = useContext(SidebarEntryContext);
  const divided = useContext(SidebarDividersContext);

  return (
    <div
      ref={entry?.ref as Ref<HTMLDivElement> | undefined}
      data-sidebar-section=""
      data-divided={divided ? '' : undefined}
      data-moving={entry?.moving ? '' : undefined}
      data-starting-style={entry?.status === 'starting' ? '' : undefined}
      data-ending-style={entry?.status === 'ending' ? '' : undefined}
      className="motion-sidebar-section sidebar-divider has-[>div:empty]:hidden"
    >
      <div>
        {/* What is inside is not this entry: items have their own. */}
        <SidebarEntryContext value={null}>{children}</SidebarEntryContext>
      </div>
    </div>
  );
}

/** Keyed children, each growing in when added and folding away when removed. */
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
