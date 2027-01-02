'use client';

import {
  cloneElement,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type MouseEvent,
  type ReactElement,
} from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { useListEntries } from '../internal/list-motion';
import type { TableDensity, TableSort, TableVariant } from './table-context';
import { focusRescue, leaving, whenPopupDrops } from './table-focus';
import { SortHeaderButton } from './table-sort';

export interface NativeTableProps extends ComponentProps<'table'> {
  /** Rows are tiles, or plain with lines. @default 'tiles' */
  variant?: TableVariant;
  /** How high the body rows are, as in `Table`. @default 'default' */
  density?: TableDensity;
}

/** Whether the table is wider than its box, and what names it by a caption. */
function useScrollingBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ scrolls: false, caption: '' });
  useLayoutEffect(() => {
    const box = ref.current;
    const table = box?.firstElementChild;
    if (!box || !table) return;
    const measure = () => {
      const scrolls = box.scrollWidth > box.clientWidth + 1;
      const caption = box.querySelector('caption')?.textContent ?? '';
      setState((now) =>
        now.scrolls === scrolls && now.caption === caption ? now : { scrolls, caption },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(table);
    return () => observer.disconnect();
  }, []);
  return { ref, ...state };
}

/**
 * A real `<table>` in the looks of `Table`, for what a `<table>` does and a grid
 * of rows cannot: columns as wide as their content, `colSpan` and `rowSpan`, or
 * a table library that renders its own cells. Write `<thead>`, `<tbody>`,
 * `<tr>`, `<th>` and `<td>` in it, and name it with `aria-label` or a
 * `<caption>`. A wider table scrolls sideways in its own box.
 *
 * Rows take `data-selected`, and `data-disabled` with `aria-disabled`. To open
 * a row, put a link or a button in one of its cells.
 *
 * Columns take the width of their content, and take a new one at once when the
 * content changes: give the headers widths to keep them still.
 */
export function NativeTable({
  variant = 'tiles',
  density = 'default',
  id,
  className,
  ...props
}: NativeTableProps) {
  const generated = useId();
  const tableId = id ?? generated;
  const box = useScrollingBox();
  const labelledBy = props['aria-labelledby'];
  const label = props['aria-label'] ?? (box.caption || undefined);

  return (
    <div
      ref={box.ref}
      data-slot="native-table"
      // The keyboard has to be able to scroll it, and then it needs a name.
      {...(box.scrolls
        ? {
            role: 'group',
            tabIndex: 0,
            'aria-labelledby': labelledBy,
            'aria-label': labelledBy ? undefined : label,
          }
        : {})}
      className={cn(
        // The padding keeps focus rings from being cut off at the edges. The
        // width is the parent's: `auto` could be that of the content. Positioned,
        // or a `sr-only` text in a cell would stretch the page instead.
        'relative -m-1 w-[calc(100%+0.5rem)] min-w-0 overflow-x-auto overflow-y-hidden rounded-snug p-1',
        'focus-visible:shadow-focus-accent focus-visible:outline-hidden',
      )}
    >
      <table
        {...props}
        id={tableId}
        data-variant={variant}
        data-density={density}
        className={cn(
          // It takes the focus when the last row goes with what had it.
          'native-table rounded-lg focus-visible:shadow-focus-accent focus-visible:outline-hidden',
          className,
        )}
      />
    </div>
  );
}

export interface NativeTableHeadProps extends Omit<ComponentProps<'th'>, 'align'> {
  /** How this column is sorted, for `aria-sort` and the arrow. */
  sortDirection?: TableSort['direction'] | false | null;
  /** Makes the header a sort button. Sorting the rows is up to you. */
  onSort?: (event: MouseEvent<HTMLElement>) => void;
  /** `'end'` for numbers. Give the cells under it `text-end`. @default 'start' */
  align?: 'start' | 'end';
}

/** A `<th>` of a `NativeTable`, with its sort button. */
export function NativeTableHead({
  sortDirection,
  onSort,
  align = 'start',
  className,
  children,
  ...props
}: NativeTableHeadProps) {
  return (
    <th
      scope="col"
      aria-sort={sortDirection || undefined}
      {...props}
      className={cn(align === 'end' && 'text-end', className)}
    >
      {onSort ? (
        <SortHeaderButton direction={sortDirection || 'none'} align={align} onClick={onSort}>
          {children}
        </SortHeaderButton>
      ) : (
        children
      )}
    </th>
  );
}

const nativeRow = 'tr[data-list-key]';

const rowsOf = (body: HTMLElement) =>
  Array.from(body.children).filter(
    (row): row is HTMLElement => row instanceof HTMLElement && 'listKey' in row.dataset,
  );

/** Where a row is drawn: its cells may still be on their way there. */
function drawnTop(row: HTMLElement) {
  const cell = row.firstElementChild;
  const [, y = ''] = cell ? (getComputedStyle(cell).translate || '').split(' ') : [];
  return row.getBoundingClientRect().top + (parseFloat(y) || 0);
}

/** The props of a `tbody`. */
export type NativeTableBodyProps = ComponentProps<'tbody'>;

/**
 * A `<tbody>` whose rows fade as they are added and removed, and slide as they
 * are sorted. Focus in a row that is removed moves on to the next one. Give
 * every row a `key`; a row of your own component has to pass
 * `data-*` props and `ref` on to its `<tr>`.
 */
export function NativeTableBody({ children, ref, onFocus, ...props }: NativeTableBodyProps) {
  const list = useListEntries(children);
  const body = useRef<HTMLTableSectionElement>(null);
  useImperativeHandle(ref, () => body.current as HTMLTableSectionElement, []);
  const known = useRef<Set<string>>(null);
  const fades = useRef(new Map<string, Animation>());
  const resize = useRef<Animation>(undefined);
  const before = useRef({ tops: new Map<string, number>(), height: 0 });

  // The last control of a row that had focus, for a popup opened from it.
  const opener = useRef<HTMLElement | null>(null);
  const stopWaiting = useRef<() => void>(undefined);
  useEffect(() => () => stopWaiting.current?.(), []);

  const boxOf = () => body.current?.closest<HTMLElement>('[data-slot="native-table"]');

  // Read at the last moment, with whatever still moves where it is drawn now.
  const measure = () => {
    const element = body.current;
    if (!element) return;
    const origin = element.getBoundingClientRect().top;
    before.current = {
      tops: new Map(
        rowsOf(element).map((row) => [row.dataset.listKey!, drawnTop(row) - origin]),
      ),
      height: boxOf()?.getBoundingClientRect().height ?? 0,
    };
  };

  useLayoutEffect(() => {
    const element = body.current;
    if (!element) return;
    const rows = new Map(rowsOf(element).map((row) => [row.dataset.listKey!, row]));
    const still = prefersReducedMotion();
    // Read before its row turns inert, which takes the focus off it.
    const active = element.ownerDocument.activeElement as HTMLElement | null;
    const held = active && element.contains(active) ? active : null;

    for (const { key, exiting } of list.entries) {
      const row = rows.get(key);
      const fading = fades.current.get(key);
      const canAnimate = typeof row?.animate === 'function';
      if (exiting) {
        if (!row) {
          list.remove(key);
          continue;
        }
        if (row.hasAttribute('data-exiting')) continue;
        row.inert = true;
        row.setAttribute('aria-hidden', 'true');
        row.setAttribute('data-exiting', '');
        if (!canAnimate) {
          list.remove(key);
          continue;
        }
        const from = getComputedStyle(row).opacity || '1';
        fading?.cancel();
        const exit = row.animate([{ opacity: from }, { opacity: 0 }], {
          ...motionTiming(row, 'quick', 'exit'),
          fill: 'forwards',
        });
        fades.current.set(key, exit);
        exit.finished.then(
          () => list.remove(key),
          () => {},
        );
      } else if (row && canAnimate) {
        const back = row.hasAttribute('data-exiting');
        if (!back && (!known.current || known.current.has(key))) continue;
        const from = back ? getComputedStyle(row).opacity : '0';
        fading?.cancel();
        row.inert = false;
        row.removeAttribute('aria-hidden');
        row.removeAttribute('data-exiting');
        fades.current.set(
          key,
          row.animate(
            [{ opacity: from }, { opacity: getComputedStyle(row).opacity || '1' }],
            motionTiming(row, 'base', 'enter'),
          ),
        );
      }
    }
    known.current = new Set(list.entries.map((entry) => entry.key));

    const from = opener.current;
    if (held?.closest(leaving)) {
      opener.current = null;
      focusRescue(element, held, nativeRow)();
    } else if (!held && from && element.contains(from) && from.closest(leaving)) {
      // The focus is in a menu or dialog of a row that is now leaving.
      opener.current = null;
      stopWaiting.current?.();
      stopWaiting.current = whenPopupDrops(element, focusRescue(element, from, nativeRow));
    }

    if (still) return;
    // A table cannot animate the height of a row, so the cells slide from where
    // the row was, and the box around the table takes its new height gently.
    resize.current?.cancel();
    const origin = element.getBoundingClientRect().top;
    for (const [key, row] of rows) {
      const from = before.current.tops.get(key);
      if (from === undefined) continue;
      const distance = from - (row.getBoundingClientRect().top - origin);
      if (Math.abs(distance) < 0.5) continue;
      for (const cell of row.children) {
        if (typeof cell.animate !== 'function') continue;
        for (const running of cell.getAnimations()) {
          if (running.id === 'row-move') running.cancel();
        }
        cell.animate([{ translate: `0 ${distance}px` }, { translate: '0 0' }], {
          ...motionTiming(cell, 'base', 'standard'),
          id: 'row-move',
        });
      }
    }
    const box = boxOf();
    const height = box?.getBoundingClientRect().height ?? 0;
    const was = before.current.height;
    if (box && was && Math.abs(height - was) >= 0.5 && typeof box.animate === 'function') {
      resize.current = box.animate(
        [{ height: `${was}px` }, { height: `${height}px` }],
        motionTiming(box, 'base', 'standard'),
      );
    }
  });

  return (
    <tbody
      {...props}
      ref={body}
      onFocus={(event: FocusEvent<HTMLTableSectionElement>) => {
        onFocus?.(event);
        // Focus in a popup of a row bubbles to here as well.
        if (event.currentTarget.contains(event.target)) opener.current = event.target;
      }}
    >
      <BeforeUpdate take={measure} />
      {list.entries.map((entry) =>
        cloneElement(entry.element as ReactElement<{ 'data-list-key': string }>, {
          key: entry.key,
          'data-list-key': entry.key,
        }),
      )}
    </tbody>
  );
}
