'use client';

import { Collapsible } from '@base-ui/react/collapsible';
import {
  Children,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { usePresence } from '../../../lib/presence';
import { CrossFade } from '../internal/cross-fade';
import { useListMotion } from '../internal/list-motion';
import {
  TableContext,
  TableSectionContext,
  type TableDensity,
  type TableSort,
  type TableStatus,
  type TableVariant,
} from './table-context';
import { focusAround, focusRescue, leaving, whenPopupDrops } from './table-focus';
import { useTableSelection, type TableSelectionProps } from './table-selection';
import { useControlledState } from './use-controlled-state';

export interface TableProps extends ComponentProps<'div'>, TableSelectionProps {
  /** Rows are tiles, or plain with lines and no card around them. @default 'tiled' */
  variant?: TableVariant;
  /**
   * How high the body rows are at least. `'compact'` is for long lists, such as
   * issues: 48px instead of 68px for tiles, 40px instead of 48px for plain rows.
   * @default 'default'
   */
  density?: TableDensity;
  /**
   * The column widths, as CSS `grid-template-columns`: `'300px 160px 1fr'`.
   * Equal columns without it. Use lengths and fractions, not `auto`: every row
   * lays itself out on its own.
   */
  columns?: string;
  /** The sorted column, for `<TableHead column>`. Sorting the rows is up to you. */
  sort?: TableSort | null;
  /** The column sorted at first, when `sort` is not given. @default null */
  defaultSort?: TableSort | null;
  /** A sort header was pressed. `null` means the rows are back in their own order. */
  onSortChange?: (sort: TableSort | null) => void;
  /** Said by screen readers when the body starts loading. @default 'Loading' */
  loadingLabel?: string;
  /**
   * Names the check column while its header holds `check` in place of the
   * "select all" checkbox. @default 'Selection'
   */
  selectionColumnLabel?: string;
}

/**
 * A table of rows and columns. Name it with `aria-label` or `aria-labelledby`.
 * Rows keep at least 8rem a column; a narrower table scrolls sideways in its own
 * box. On a phone, consider `TableStackedRow` instead.
 */
export function Table({
  variant = 'tiled',
  density = 'default',
  columns,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  renderCheckbox,
  selectedKeys,
  defaultSelectedKeys,
  allKeys,
  onSelectedKeysChange,
  selectAllLabel,
  selectRowLabel,
  loadingLabel = 'Loading',
  selectionColumnLabel = 'Selection',
  className,
  children,
  ref,
  tabIndex,
  style,
  onTransitionEnd,
  ...props
}: TableProps) {
  const [sort, setSort] = useControlledState(sortProp, defaultSort, onSortChange);
  const column = useCheckColumn(renderCheckbox);
  const selection = useTableSelection({
    renderCheckbox: column.draw,
    selectedKeys,
    defaultSelectedKeys,
    allKeys,
    onSelectedKeysChange,
    selectAllLabel,
    selectRowLabel,
  });
  // Known from the start where the body is a child of the table, so that a table
  // that opens in a state is rendered in it, on the server too.
  const [status, setStatus] = useState(() => initialStatus(children));
  const [message, setMessage] = useState('');
  const { scrolls, scrollRef, measure } = useScrolls<HTMLDivElement>(ref, column.element);
  return (
    <TableContext.Provider
      value={{
        variant,
        density,
        columns,
        sort,
        setSort,
        selection,
        status,
        setStatus,
        setMessage,
        loadingLabel,
        selectionColumnLabel,
      }}
    >
      <div
        role="table"
        {...props}
        ref={scrollRef}
        // The keyboard has to be able to scroll it.
        tabIndex={tabIndex ?? (scrolls ? 0 : undefined)}
        data-slot="table"
        aria-busy={status === 'loading' || props['aria-busy']}
        data-variant={variant}
        data-selecting={renderCheckbox ? '' : undefined}
        // Every row takes the width of its check column from here, so that all
        // of them grow and shrink it together. See the data group's styles.
        style={
          {
            '--table-check-width': renderCheckbox ? '3.5rem' : '0px',
            '--table-check-opacity': renderCheckbox ? 1 : 0,
            ...style,
          } as CSSProperties
        }
        onTransitionEnd={(event) => {
          onTransitionEnd?.(event);
          // The wider rows may not fit any more.
          if (event.propertyName === '--table-check-width') measure();
        }}
        className={cn(
          'lurt-table flex w-full min-w-0 flex-col rounded-lg',
          'focus-visible:shadow-focus-accent focus-visible:outline-hidden',
          // The padding keeps focus rings from being cut off at the edges. Nothing
          // scrolls up or down, not even while a row collapses past the end. The
          // width comes from the parent either way: `auto` would be as wide as
          // the content wherever the parent does not stretch, which then fits,
          // stops scrolling and overflows again, for ever.
          scrolls && '-m-1 w-[calc(100%+0.5rem)] overflow-x-auto overflow-y-hidden p-1',
          className,
        )}
      >
        {children}
      </div>
      {/* Outside the table, and there before it has anything to say. At the top
          of its containing block: where it stands in the flow, after a long
          table, it would stretch the page past a box the caller scrolls. */}
      <span role="status" className="sr-only top-0">
        {message}
      </span>
    </TableContext.Provider>
  );
}

function statusOf({ loading, error, children }: TableBodyProps): TableStatus {
  if (loading) return 'loading';
  if (error) return 'error';
  return Children.toArray(children).length === 0 ? 'empty' : 'rows';
}

function initialStatus(children: ReactNode) {
  const body = Children.toArray(children).find(
    (child): child is ReactElement<TableBodyProps> =>
      isValidElement(child) && child.type === TableBody,
  );
  return body ? statusOf(body.props) : 'rows';
}

/** Keeps the check column, drawn as it last was, until it has closed. */
function useCheckColumn(renderCheckbox: TableProps['renderCheckbox']) {
  const { mounted, status, ref } = usePresence(Boolean(renderCheckbox));
  const last = useRef(renderCheckbox);
  useLayoutEffect(() => {
    if (renderCheckbox) last.current = renderCheckbox;
  });

  const closing = status === 'ending';
  useLayoutEffect(() => {
    const table = ref.current;
    if (!table) return;
    const cells = Array.from(table.querySelectorAll<HTMLElement>('[data-table-check]')).filter(
      (cell) => cell.closest('[data-slot="table"]') === table,
    );
    const held = cells.find((cell) => cell.contains(cell.ownerDocument.activeElement));
    for (const cell of cells) if (cell !== held) cell.inert = closing;
    if (!held) return;
    // The focus moves on before this cell stops taking it: to the row where that
    // can be pressed, or else past the other cells to what follows.
    if (closing) {
      const row = held.closest<HTMLElement>('[data-slot="table-row"]');
      if (row && row.tabIndex >= 0) row.focus();
      else focusAround(held);
    }
    held.inert = closing;
  }, [closing, ref]);

  return { draw: renderCheckbox ?? (mounted ? last.current : undefined), element: ref };
}

/** Whether the content is wider than the box, and a ref that also feeds `forwarded`. */
function useScrolls<T extends HTMLElement>(
  forwarded: Ref<T> | undefined,
  also: RefObject<HTMLElement | null>,
) {
  const [element, setElement] = useState<T | null>(null);
  const [scrolls, setScrolls] = useState(false);
  const measure = useCallback(() => {
    if (element) setScrolls(element.scrollWidth > element.clientWidth + 1);
  }, [element]);
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, measure]);
  // From `also`, not from the state: the state is only set a render later, and
  // the caller's mount effects would find nothing.
  useImperativeHandle(forwarded, () => also.current as T, [also]);
  const scrollRef = useCallback(
    (node: T | null) => {
      also.current = node;
      setElement(node);
    },
    [also],
  );
  return { scrolls, scrollRef, measure };
}

/** The props of a `div`. */
export type TableHeaderProps = ComponentProps<'div'>;

/** Folds away while the body shows an error. */
export function TableHeader({ className, children, ...props }: TableHeaderProps) {
  const { status } = useContext(TableContext);
  return (
    <TableSectionContext.Provider value="header">
      <Collapsible.Root open={status !== 'error'}>
        <Collapsible.Panel
          render={<div role="rowgroup" inert={status === 'error'} {...props} />}
          // Clipped while it folds, with room left for the focus ring. Safari
          // has no overflow-clip-margin, so it is a clip path.
          className={cn('motion-collapse min-w-min [clip-path:inset(-4px)] [overflow:visible]!', className)}
        >
          <div className="min-w-min pb-0.5">{children}</div>
        </Collapsible.Panel>
      </Collapsible.Root>
    </TableSectionContext.Provider>
  );
}

function Rows({ children }: { children: ReactNode }) {
  const { variant } = useContext(TableContext);
  // In the simple table the gap holds the line and 2px either side of it, and
  // a collapsing row keeps drawing that line.
  const list = useListMotion<HTMLDivElement>(
    children,
    variant === 'simple' ? { overhang: 3 } : {},
  );
  return (
    <div
      ref={list.ref}
      // As wide as the widest row, so that every row is, when the table scrolls.
      className={cn(
        'relative flex min-w-min flex-col',
        variant === 'simple' ? 'gap-[5px]' : 'gap-0.5',
      )}
    >
      {list.children}
    </div>
  );
}

export interface TableBodyProps extends ComponentProps<'div'> {
  /** Shows `skeleton` in place of the rows. */
  loading?: boolean;
  /** Placeholder rows: `TableRow`s holding your skeletons. */
  skeleton?: ReactNode;
  /** Shown when there are no rows, usually a `TableEmpty`. */
  empty?: ReactNode;
  /** Shown instead of the rows, usually a `TableEmpty tone="danger"`. */
  error?: ReactNode;
}

/** What a screen reader is told about the state that replaced the rows. */
function messageOf(body: HTMLElement) {
  // The last layer is the one that is here; those before it are on their way out.
  const layer = body.firstElementChild?.lastElementChild;
  if (!layer) return '';
  const parts = Array.from(layer.querySelectorAll('[data-table-message]'))
    // Nor is a text that another is fading in over.
    .filter((part) => !layer.contains(part.closest('[inert]')))
    .map((part) => (part.textContent ?? '').trim().replace(/[.!?]?$/, (end) => end || '.'));
  return parts.length ? parts.join(' ') : (layer.textContent ?? '');
}

/** Give the rows a `key`: they are animated as they are added, removed and sorted. */
export function TableBody({
  loading = false,
  skeleton,
  empty,
  error,
  className,
  children,
  ref,
  onFocus,
  onBlur,
  ...props
}: TableBodyProps) {
  const { setStatus, setMessage, loadingLabel } = useContext(TableContext);
  const status = statusOf({ loading, error, children });

  const body = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => body.current as HTMLDivElement, []);
  const focused = useRef<HTMLElement | null>(null);
  // The last one in the body itself, not in a popup opened from it.
  const opener = useRef<HTMLElement | null>(null);
  const stopWaiting = useRef<() => void>(undefined);
  useEffect(() => () => stopWaiting.current?.(), []);

  // Runs after the rows and states have been marked as leaving.
  useLayoutEffect(() => {
    const element = body.current;
    if (!element) return;
    setStatus(status);
    setMessage(
      status === 'loading' ? loadingLabel : status === 'rows' ? '' : messageOf(element),
    );

    const { activeElement } = element.ownerDocument;
    const held =
      !activeElement || activeElement === element.ownerDocument.body
        ? focused.current
        : (activeElement as HTMLElement);
    const table = element.closest('[data-slot="table"]');
    const left = held && element.contains(held) && held.closest(leaving);
    // The header folds away under an error.
    const folding =
      status === 'error' &&
      held &&
      table?.contains(held) &&
      held.closest('[role="rowgroup"]') !== element;
    const from = opener.current;
    if (left || folding) {
      focused.current = null;
      opener.current = null;
      focusRescue(element, held)();
    } else if (from && element.contains(from) && from.closest(leaving)) {
      // The focus is in a menu or dialog of a row that is now leaving.
      opener.current = null;
      stopWaiting.current?.();
      stopWaiting.current = whenPopupDrops(element, focusRescue(element, from));
    }
  });

  return (
    <div
      role="rowgroup"
      {...props}
      ref={body}
      // As wide as the rows, or a table scrolled sideways would have them cut at
      // the edge of its box while the body resizes.
      className={cn('min-w-min', className)}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        onFocus?.(event);
        focused.current = event.target as HTMLElement;
        if (event.currentTarget.contains(focused.current)) opener.current = focused.current;
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        // Some browsers blur what turns inert at once: that one is remembered.
        if (!(event.target as Element).closest(leaving)) focused.current = null;
      }}
    >
      <CrossFade id={status}>
        {status === 'rows' ? <Rows>{children}</Rows> : null}
        {status === 'loading' ? <Rows>{skeleton}</Rows> : null}
        {status === 'error' ? error : null}
        {status === 'empty' ? empty : null}
      </CrossFade>
    </div>
  );
}
