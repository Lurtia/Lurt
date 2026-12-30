'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import {
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type ReactNode,
  type Ref,
  type RefCallback,
} from 'react';

import { cn } from '../../../lib/cn';
import { usePresence } from '../../../lib/presence';
import { mergeEntries, type Entry } from '../transition-list';
import { SidebarRowContext } from './sidebar-branch';
import { unwrapFragments } from './unwrap-fragments';

/** When the actions of a row or of a group's header are to be seen. */
export type SidebarActionVisibility = 'always' | 'hover';

/**
 * Every prop of a `<button>`, and `render` to use another element or component.
 * It holds an icon alone, so name it with `aria-label`.
 */
export type SidebarActionProps = useRender.ComponentProps<'button'>;

/**
 * A small round button for the `action` of a SidebarItem or a SidebarGroup, as
 * tall as the density allows. `render` turns it into a link or the trigger of a
 * menu: `<MenuTrigger render={<SidebarAction aria-label="Team options" />}>`.
 */
export function SidebarAction({ render, ref, className, ...props }: SidebarActionProps) {
  const row = useContext(SidebarRowContext);

  return useRender({
    render,
    ref,
    defaultTagName: 'button',
    props: mergeProps<'button'>(
      {
        ...(!render && { type: 'button' as const }),
        className: cn(
          'relative grid size-(--sidebar-control,--spacing(8)) shrink-0 cursor-pointer place-items-center touch-target',
          'rounded-control outline-hidden motion-sidebar-part focus-visible:shadow-focus-accent [&_svg]:size-4',
          'disabled:cursor-not-allowed disabled:text-disabled-text',
          row?.filled
            ? [
                'text-on-accent hover:bg-accent-hover data-popup-open:bg-accent-hover',
                'forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none',
              ]
            : 'text-text-muted hover:bg-surface-pressed hover:text-text data-popup-open:bg-surface-pressed data-popup-open:text-text',
          className,
        ),
      },
      props,
    ),
  });
}

/** One action, which grows in and folds away. */
function ActionEntry({
  present,
  appear,
  onExited,
  onLeavingWithFocus,
  children,
}: {
  present: boolean;
  appear: boolean;
  onExited: () => void;
  onLeavingWithFocus: () => void;
  children: ReactNode;
}) {
  const { mounted, status, ref } = usePresence(present, { appear });

  useEffect(() => {
    if (!present && !mounted) onExited();
  }, [present, mounted, onExited]);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (status === 'ending' && element.contains(document.activeElement)) onLeavingWithFocus();
    // Set here and not as a prop: focus has to move away first.
    element.inert = status === 'ending';
  }, [status, ref, onLeavingWithFocus]);

  if (!mounted) return null;

  return (
    <span
      ref={ref as Ref<HTMLSpanElement>}
      className="motion-item"
      data-starting-style={status === 'starting' ? '' : undefined}
      data-ending-style={status === 'ending' ? '' : undefined}
    >
      <span className="flex">{children}</span>
    </span>
  );
}

/**
 * The box of the actions of a row or of a header. Each joins and leaves by
 * itself; `present` is false to have them all leave.
 */
export function SidebarActions({
  present,
  visibility,
  onLeavingWithFocus,
  children,
}: {
  present: boolean;
  visibility: SidebarActionVisibility;
  /** An action that has focus is going: move focus elsewhere. */
  onLeavingWithFocus: () => void;
  children: ReactNode;
}) {
  const previous = useRef<Entry[]>([]);
  const started = useRef(false);
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  const actions = present ? unwrapFragments(children).filter(isValidElement) : [];
  const entries = mergeEntries(previous.current, actions);

  useLayoutEffect(() => {
    previous.current = entries;
    started.current = true;
  });

  return (
    <span
      data-sidebar-actions=""
      className={cn(
        'flex shrink-0 items-center motion-inherited',
        visibility === 'hover' && [
          // Out of sight only where there is a pointer to bring it back with.
          '[@media(hover:hover)]:opacity-0',
          'group-hover/sidebar-row:opacity-100 group-has-[:focus-visible]/sidebar-row:opacity-100',
          // While its menu is open.
          'group-has-[[data-popup-open]]/sidebar-row:opacity-100',
        ],
        // Gone before the label beside it reaches them.
        !present && 'opacity-0!',
      )}
    >
      {entries.map((entry) => (
        <ActionEntry
          key={entry.key}
          present={entry.present}
          appear={started.current}
          onLeavingWithFocus={onLeavingWithFocus}
          onExited={() => {
            const left = previous.current.filter(
              (other) => other.key !== entry.key || other.present,
            );
            if (left.length === previous.current.length) return;
            previous.current = left;
            rerender();
          }}
        >
          {entry.node}
        </ActionEntry>
      ))}
    </span>
  );
}

/**
 * What lies at the end of a row, over the link or button. Its width is written
 * to the row, for the label to keep clear of it.
 */
export function SidebarTrailing({ children }: { children: ReactNode }) {
  const measure = useCallback<RefCallback<HTMLSpanElement>>((element) => {
    const row = element?.parentElement;
    if (!element || !row) return;
    const write = () => row.style.setProperty('--sidebar-trailing', `${element.offsetWidth}px`);
    write();
    const observer = new ResizeObserver(write);
    observer.observe(element);
    return () => {
      observer.disconnect();
      row.style.removeProperty('--sidebar-trailing');
    };
  }, []);

  return (
    <span
      ref={measure}
      data-sidebar-trailing=""
      className="pointer-events-none absolute end-(--sidebar-inset) top-0 z-1 flex h-full items-center motion-resize *:pointer-events-auto"
    >
      {children}
    </span>
  );
}
