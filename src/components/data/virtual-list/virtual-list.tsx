'use client';

import {
  cloneElement,
  Fragment,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefCallback,
  type UIEvent,
} from 'react';
import { flushSync } from 'react-dom';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { controls } from '../internal/controls';
import { CrossFade } from '../internal/cross-fade';
import { ScrollArea } from '../scroll-area/scroll-area';
import { useControlledState } from '../table/use-controlled-state';
import { animateHeight, animateRows, recordRow, settle, type Snapshot } from './row-motion';
import { heightOf, indexAt, offsetsOf, rangeOf, scrollToShow, type ScrollAlign } from './windowing';

/** Put all of these on the element of a row. */
export interface VirtualListRowProps {
  ref: RefCallback<HTMLElement>;
  /** Places the row. Merge your own styles with it. */
  style: CSSProperties;
  /** `0` on the one row Tab stops at, `-1` on the rest, none on rows left out. */
  tabIndex: number | undefined;
  role?: 'listitem';
  'aria-posinset'?: number;
  'aria-setsize'?: number;
  'aria-rowindex'?: number;
  'data-virtual-row': string;
}

export interface VirtualListRowState {
  index: number;
  /** The row Tab stops at. */
  active: boolean;
}

export interface VirtualListActions {
  /** @default 'auto', which scrolls only as far as it takes to show the row */
  scrollToIndex: (index: number, options?: { align?: ScrollAlign }) => void;
  /** Scrolls to the row and gives it the focus. */
  focusIndex: (index: number) => void;
}

export interface VirtualListProps<Item> extends Omit<ComponentProps<'div'>, 'children' | 'role'> {
  items: readonly Item[];
  /** A key that stays with an item while the list changes. */
  getKey: (item: Item, index: number) => string;
  /**
   * Draws a row. Spread `row` on its element, a `TableRow`, a `Card` or a
   * `<div>`, without vertical margins: space rows with `gap`.
   */
  renderItem: (item: Item, row: VirtualListRowProps, state: VirtualListRowState) => ReactNode;
  /**
   * The height of a row until it has been drawn and measured. A function is
   * asked about every row again when it is another one: in a very long list,
   * keep it the same with `useCallback`.
   * @default 48
   */
  estimateSize?: number | ((item: Item, index: number) => number);
  /** Pixels between rows. @default 2 */
  gap?: number;
  /** Rows drawn beyond each edge of the view. @default 6 */
  overscan?: number;
  /** `'list'` for a list, `'rowgroup'` for rows of a table. @default 'list' */
  role?: 'list' | 'rowgroup';
  /** The `aria-rowindex` of the first row of a `rowgroup`. @default 2 */
  firstRowIndex?: number;
  /** The key of the row Tab stops at, moved by the arrow keys. */
  activeKey?: string;
  defaultActiveKey?: string;
  onActiveKeyChange?: (key: string) => void;
  /** A row was clicked, or Enter or Space pressed on it. */
  onAction?: (item: Item, index: number) => void;
  /** Rows the keys pass over, such as group headings. */
  isItemFocusable?: (item: Item, index: number) => boolean;
  /** Stays at the top while the rows scroll under it, such as a `TableHeader`. */
  header?: ReactNode;
  /**
   * The element that holds the header and the rows inside the box that
   * scrolls. For table rows give a `Table`, with its `aria-rowcount`.
   */
  render?: ReactElement<{ className?: string; children?: ReactNode }>;
  /** Shown when there are no items. */
  empty?: ReactNode;
  actionsRef?: Ref<VirtualListActions>;
}

/** How tall the view is taken to be before it has been measured, as on a server. */
const assumedHeight = 600;

/**
 * A long list that draws only the rows in view. Give it a height, or a
 * `max-h-*`, with `className`, and name it with `aria-label` or
 * `aria-labelledby`. One row takes the Tab stop; the arrow keys, Home, End,
 * Page Up and Page Down move between rows.
 *
 *     <VirtualList
 *       aria-label="Issues"
 *       className="h-100"
 *       items={issues}
 *       getKey={(issue) => issue.id}
 *       renderItem={(issue, row) => <div {...row}>{issue.title}</div>}
 *     />
 *
 * Rows of a table go in a `Table`, under its `TableHeader`. If they can be
 * selected, give the table the keys of all rows as `allKeys`: "select all" only
 * knows the rows that are drawn without it.
 *
 *     <VirtualList
 *       role="rowgroup"
 *       render={<Table aria-label="Issues" aria-rowcount={issues.length + 1} />}
 *       header={<TableHeader><TableRow aria-rowindex={1}>…</TableRow></TableHeader>}
 *       renderItem={(issue, row) => <TableRow {...row}>…</TableRow>}
 *     />
 */
export function VirtualList<Item>({
  items,
  getKey,
  renderItem,
  estimateSize = 48,
  gap = 2,
  overscan = 6,
  role = 'list',
  firstRowIndex = 2,
  activeKey,
  defaultActiveKey,
  onActiveKeyChange,
  onAction,
  isItemFocusable,
  header,
  render,
  empty,
  actionsRef,
  onScroll,
  className,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ...props
}: VirtualListProps<Item>) {
  const key = useRef(getKey);
  key.current = getKey;
  const keys = useMemo(() => items.map((item, index) => key.current(item, index)), [items]);
  const indexes = useMemo(() => new Map(keys.map((each, index) => [each, index])), [keys]);

  // Heights as measured, by key, so that they go with the rows when they move.
  const [sizes] = useState(() => new Map<string, number>());
  const [measured, setMeasured] = useState(0);
  const sizeOf = (index: number) =>
    sizes.get(keys[index]!) ??
    (typeof estimateSize === 'number' ? estimateSize : estimateSize(items[index]!, index));
  // `measured` stands for the map, which is changed in place.
  const offsets = useMemo(
    () => offsetsOf(keys.length, sizeOf, gap),
    [keys, measured, gap, estimateSize],
  );

  const [view, setView] = useState({ start: 0, height: assumedHeight });
  const [first, last] = rangeOf(offsets, view.start, view.height, overscan);

  const focusable = (index: number) => isItemFocusable?.(items[index]!, index) ?? true;
  /** The nearest row the keys can reach from `index`, looking forwards first. */
  const near = (index: number, step: 1 | -1 = 1) => {
    for (let at = index; at >= 0 && at < keys.length; at += step) if (focusable(at)) return at;
    const back = -step as 1 | -1;
    for (let at = index + back; at >= 0 && at < keys.length; at += back)
      if (focusable(at)) return at;
    return -1;
  };

  const [chosen, setChosen] = useControlledState<string | null>(
    activeKey,
    defaultActiveKey ?? null,
    (next) => next !== null && onActiveKeyChange?.(next),
  );
  // Where it was, so that the Tab stop stays in place when its row is removed.
  const lastActive = useRef(0);
  const chosenIndex = chosen === null ? undefined : indexes.get(chosen);
  const activeIndex =
    chosenIndex !== undefined && focusable(chosenIndex)
      ? chosenIndex
      : near(Math.min(lastActive.current, keys.length - 1));

  const [focused, setFocused] = useState<string | null>(null);
  // A row asked for, until it is where it was asked to be.
  const request = useRef<{ key: string; align: ScrollAlign; focus: boolean; frame?: number }>(null);
  const [, setAsked] = useState(0);

  // The rows in view, and those that have to stay: without the one with the
  // focus, the focus is lost, and without the active one, the Tab stop.
  const drawn = new Set<number>();
  for (let index = first; index <= last; index++) drawn.add(index);
  for (const pinned of [
    activeIndex,
    focused === null ? undefined : indexes.get(focused),
    request.current ? indexes.get(request.current.key) : undefined,
  ]) {
    if (pinned !== undefined && pinned >= 0) drawn.add(pinned);
  }
  const rows = [...drawn].sort((a, b) => a - b);

  const viewport = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const [elements] = useState(() => new Map<string, HTMLElement>());
  const [resizing] = useState(() => new Map<HTMLElement, Promise<void>>());
  const [refs] = useState(() => new Map<string, RefCallback<HTMLElement>>());
  const observer = useRef<ResizeObserver>(null);

  const refOf = (each: string) => {
    let ref = refs.get(each);
    if (!ref) {
      const own: RefCallback<HTMLElement> = (element) => {
        if (!element) return;
        elements.set(each, element);
        observer.current?.observe(element);
        return () => {
          observer.current?.unobserve(element);
          if (elements.get(each) === element) elements.delete(each);
          if (refs.get(each) === own) refs.delete(each);
        };
      };
      refs.set(each, own);
      ref = own;
    }
    return ref;
  };

  /** How far down the scrolled content the rows start. */
  const listTop = () =>
    list.current!.getBoundingClientRect().top -
    viewport.current!.getBoundingClientRect().top +
    viewport.current!.scrollTop;

  /** Draws other rows if a view from here needs them. */
  const look = () => {
    const element = viewport.current;
    if (!element || !list.current) return false;
    const start = element.scrollTop - listTop();
    const height = element.clientHeight || view.height;
    const [from, to] = rangeOf(offsets, start, height, overscan);
    if (from === first && to === last && height === view.height) return false;
    setView({ start, height });
    return true;
  };

  // What the observer and the effects read, as of the last commit.
  const live = useRef({ offsets, indexes, sizeOf, look, items, measured });
  const pending = useRef<Snapshot & { total: number }>(null);
  // How far rows measured above the view have pushed it down.
  const shift = useRef(0);

  // Read at the last moment: the rows are still as they were drawn.
  const snapshot = () => {
    const before = live.current;
    const element = viewport.current;
    if (pending.current || before.items === items || !element || !list.current) return;
    if (!before.items.length || !items.length) return;
    const scroll = element.scrollTop - listTop();
    pending.current = {
      rows: new Map([...elements].map(([each, row]) => [each, recordRow(row, scroll)])),
      keys: [...before.indexes.keys()],
      offsets: before.offsets,
      scroll,
      height: element.clientHeight,
      total: list.current.offsetHeight,
    };
  };

  /** Measures rows that are new, or all of them. Says whether anything changed. */
  const measure = (all: boolean) => {
    const element = viewport.current!;
    const start = element.scrollTop - listTop();
    const above = indexAt(offsets, start);
    let changed = false;
    for (const [each, row] of elements) {
      const index = indexes.get(each);
      if (index === undefined || (!all && (sizes.has(each) || resizing.has(row)))) continue;
      if (all) settle(row);
      const height = row.offsetHeight;
      // Not laid out, as in a hidden panel.
      if (!height) continue;
      const was = sizeOf(index);
      // The observer gives fractions, which are better than what this reads.
      const differs = Math.abs(height - was) >= 1 || !sizes.has(each);
      if (!differs) continue;
      sizes.set(each, height);
      if (Math.abs(height - was) < 1) continue;
      changed = true;
      if (!all && index < above && element.scrollTop > 0) shift.current += height - was;
    }
    if (changed) setMeasured((count) => count + 1);
    return changed;
  };

  /** Keeps what was at the top of the view there when rows join or leave above. */
  const anchor = (before: Snapshot) => {
    if (before.scroll <= 0) return;
    // Not after a sort: the view would follow one row across the list.
    let previous = -1;
    for (const each of before.keys) {
      const index = indexes.get(each);
      if (index === undefined) continue;
      if (index < previous) return;
      previous = index;
    }
    for (let at = indexAt(before.offsets, before.scroll); at < before.keys.length; at++) {
      const index = indexes.get(before.keys[at]!);
      if (index === undefined) continue;
      const next = offsets[index]! - (before.offsets[at]! - before.scroll);
      viewport.current!.scrollTop = next + listTop();
      return;
    }
  };

  useLayoutEffect(() => {
    const previous = live.current;
    live.current = { offsets, indexes, sizeOf, look, items: previous.items, measured };
    if (activeIndex >= 0) lastActive.current = activeIndex;
    const element = viewport.current;
    if (!element) return;

    // The row with the focus is gone: it moves to the row that took its place.
    if (focused !== null && !indexes.has(focused)) {
      const active = element.ownerDocument.activeElement;
      if (!active || active === element.ownerDocument.body || element.contains(active)) {
        const from = previous.indexes.get(focused) ?? lastActive.current;
        const next = near(Math.min(from, keys.length - 1));
        if (next < 0) {
          setFocused(null);
          element.focus({ preventScroll: true });
        } else {
          setFocused(keys[next]!);
          setChosen(keys[next]!);
          request.current = { key: keys[next]!, align: 'auto', focus: true };
          setAsked((count) => count + 1);
        }
      }
    } else if (focused !== null) {
      // Some browsers drop the focus of an element that is moved.
      const active = element.ownerDocument.activeElement;
      if (!active || active === element.ownerDocument.body) {
        elements.get(focused)?.focus({ preventScroll: true });
      }
    }

    if (!list.current) {
      live.current.items = items;
      return;
    }

    // Other estimates for the rows above, and nothing else: the row at the top of
    // the view stays where it is. Measured heights are seen to where they are read.
    if (
      previous.offsets !== offsets &&
      previous.measured === measured &&
      previous.items === items &&
      element.scrollTop > 0
    ) {
      const start = element.scrollTop - listTop();
      const at = indexAt(previous.offsets, start);
      const moved = offsets[at]! - previous.offsets[at]!;
      if (moved) element.scrollTop += moved;
    }

    // Heights of rows long gone would be kept for ever. Some are, for a list that
    // is filtered and shown again.
    if (sizes.size > keys.length * 2 + 100) {
      for (const each of sizes.keys()) if (!indexes.has(each)) sizes.delete(each);
    }

    const before = pending.current;
    if (measure(Boolean(before))) return;
    if (shift.current) {
      element.scrollTop += shift.current;
      shift.current = 0;
    }
    if (before) {
      anchor(before);
      // Draw what the new position needs before anything is animated.
      if (look()) return;
      pending.current = null;
      animateRows({
        before,
        rows: elements,
        keys: indexes,
        offsets,
        scroll: element.scrollTop - listTop(),
        layer: ghosts.current!,
        resizing,
      });
      animateHeight(list.current, before.total);
    }
    live.current.items = items;

    const wanted = request.current;
    if (!wanted) return;
    const index = indexes.get(wanted.key);
    if (index === undefined) {
      request.current = null;
      return;
    }
    const start = listTop();
    element.scrollTop = scrollToShow(
      { top: start + offsets[index]!, size: sizeOf(index) },
      {
        scroll: element.scrollTop,
        height: element.clientHeight,
        covered: top.current?.offsetHeight ?? 0,
      },
      wanted.align,
    );
    look();
    const row = elements.get(wanted.key);
    if (row && wanted.focus) {
      row.focus({ preventScroll: true });
      wanted.focus = false;
    }
    // Two frames: by then the rows around it have been measured.
    wanted.frame ??= requestAnimationFrame(() => {
      wanted.frame = requestAnimationFrame(() => {
        if (request.current === wanted) request.current = null;
      });
    });
  });

  useLayoutEffect(() => {
    const resize = new ResizeObserver((entries) => {
      const element = viewport.current;
      if (!element || !list.current) return;
      const { offsets, indexes, sizeOf, look } = live.current;
      const above = indexAt(offsets, element.scrollTop - listTop());
      let moved = 0;
      let changed = false;
      for (const entry of entries) {
        const row = entry.target as HTMLElement;
        if (row === element) {
          look();
          continue;
        }
        const each = row.dataset.virtualRow;
        const index = each === undefined ? undefined : indexes.get(each);
        if (each === undefined || index === undefined || resizing.has(row)) continue;
        const height = entry.borderBoxSize?.[0]?.blockSize ?? row.offsetHeight;
        if (!height) continue;
        const was = sizeOf(index);
        sizes.set(each, height);
        if (Math.abs(height - was) < 0.5) continue;
        changed = true;
        if (index < above) moved += height - was;
      }
      if (!changed) return;
      // Before this frame is painted, so that rows below follow one that grows.
      flushSync(() => setMeasured((count) => count + 1));
      if (moved && element.scrollTop > 0) element.scrollTop += moved;
    });
    observer.current = resize;
    resize.observe(viewport.current!);
    for (const row of elements.values()) resize.observe(row);
    return () => {
      resize.disconnect();
      observer.current = null;
    };
  }, []);

  /** Asks for a row: scrolls to it, and draws it if it has to have the focus. */
  const ask = (index: number, align: ScrollAlign, focus: boolean) => {
    const each = keys[index];
    if (each === undefined) return;
    const take = focus && focusable(index);
    if (take) {
      setFocused(each);
      if (index !== activeIndex) setChosen(each);
    }
    request.current = { key: each, align, focus: take };
    setAsked((count) => count + 1);
  };
  const actions = useRef({ ask });
  actions.current = { ask };
  useImperativeHandle(
    actionsRef,
    () => ({
      scrollToIndex: (index, options) =>
        actions.current.ask(index, options?.align ?? 'auto', false),
      focusIndex: (index) => actions.current.ask(index, 'auto', true),
    }),
    [],
  );

  /** The row of this list an element is in: not one of a list inside it. */
  const rowOf = (target: EventTarget) => {
    let row = (target as Element).closest<HTMLElement>('[data-virtual-row]');
    while (row && row.parentElement !== list.current) {
      row = row.parentElement?.closest<HTMLElement>('[data-virtual-row]') ?? null;
    }
    return row;
  };

  /** The row a screen away. */
  const page = (index: number, step: 1 | -1) => {
    const element = viewport.current!;
    const size = element.clientHeight - (top.current?.offsetHeight ?? 0);
    const to = indexAt(offsets, offsets[index]! + step * size);
    // At least one row on, however tall the rows are.
    return near(step > 0 ? Math.max(to, index + 1) : Math.min(to, index - 1), step);
  };

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const row = rowOf(event.target);
    if (!row || row !== event.target) return;
    const index = indexes.get(row.dataset.virtualRow!);
    if (index === undefined) return;
    if (event.key === 'Enter' || event.key === ' ') {
      // A button or a link presses itself.
      if (!onAction || row.matches('a[href], button, input, summary')) return;
      event.preventDefault();
      row.click();
      return;
    }
    const moves: Record<string, () => number> = {
      ArrowDown: () => (index + 1 < keys.length ? near(index + 1) : index),
      ArrowUp: () => (index > 0 ? near(index - 1, -1) : index),
      Home: () => near(0),
      End: () => near(keys.length - 1, -1),
      PageDown: () => page(index, 1),
      PageUp: () => page(index, -1),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const next = move();
    if (next >= 0) ask(next, 'auto', true);
  }

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const row = rowOf(event.target);
    const index = row ? indexes.get(row.dataset.virtualRow!) : undefined;
    if (!row || index === undefined || event.defaultPrevented || !focusable(index)) return;
    const control = (event.target as Element).closest(controls);
    if (control && control !== row && row.contains(control)) return;
    if (index !== activeIndex) setChosen(keys[index]!);
    onAction?.(items[index]!, index);
  }

  function handleFocus(event: FocusEvent<HTMLDivElement>) {
    const row = rowOf(event.target);
    const index = row ? indexes.get(row.dataset.virtualRow!) : undefined;
    if (index === undefined) return;
    setFocused(keys[index]!);
    if (index !== activeIndex && focusable(index)) setChosen(keys[index]!);
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    // Gone elsewhere. A row removed or made inert is not a choice to leave.
    if (event.currentTarget.contains(event.relatedTarget)) return;
    if (!(event.target as Element).closest('[inert]')) setFocused(null);
  }

  const content = (
    <>
      {header ? (
        <div ref={top} className="sticky top-0 z-20 min-w-min bg-surface-raised pt-1 pb-0.5">
          {header}
        </div>
      ) : null}
      <CrossFade id={items.length ? 'rows' : 'empty'}>
        {items.length ? (
          <div className="relative">
            {/* Copies of rows that have left, fading out. */}
            <div
              ref={ghosts}
              aria-hidden
              inert
              className="pointer-events-none absolute inset-x-0 top-0"
            />
            <div
              ref={list}
              role={role}
              aria-label={label}
              aria-labelledby={labelledBy}
              aria-describedby={describedBy}
              className="relative"
              style={{ height: heightOf(offsets, gap) }}
              onKeyDown={handleKeyDown}
              onClick={handleClick}
              onFocus={handleFocus}
              onBlur={handleBlur}
            >
              {rows.map((index) => {
                const each = keys[index]!;
                const row: VirtualListRowProps = {
                  ref: refOf(each),
                  style: {
                    position: 'absolute',
                    top: offsets[index]!,
                    insetInlineStart: 0,
                    width: '100%',
                  },
                  tabIndex: focusable(index) ? (index === activeIndex ? 0 : -1) : undefined,
                  'data-virtual-row': each,
                  ...(role === 'list'
                    ? {
                        role: 'listitem',
                        'aria-posinset': index + 1,
                        'aria-setsize': keys.length,
                      }
                    : { 'aria-rowindex': index + firstRowIndex }),
                };
                return (
                  <Fragment key={each}>
                    {renderItem(items[index]!, row, { index, active: index === activeIndex })}
                  </Fragment>
                );
              })}
            </div>
          </div>
        ) : (
          empty
        )}
      </CrossFade>
    </>
  );

  return (
    <ScrollArea
      {...props}
      surface={false}
      // A header wider than the box scrolls sideways along with the rows.
      orientation={header ? 'both' : 'vertical'}
      className={className}
      viewportProps={{
        ref: viewport,
        // Tab goes to the active row; the box takes the focus only when empty.
        tabIndex: -1,
        // The rows are placed here, not by the browser.
        className: '[overflow-anchor:none]',
        onScroll: (event: UIEvent<HTMLDivElement>) => {
          onScroll?.(event);
          look();
        },
      }}
      // Room for the focus ring of a row.
      contentProps={{ className: header ? 'ps-1 pt-0' : 'ps-1 py-1' }}
    >
      <BeforeUpdate take={snapshot} />
      {/* At least as wide as its header, or a table would scroll in a box of its own. */}
      {render
        ? cloneElement(render, { className: cn(render.props.className, 'min-w-min') }, content)
        : content}
    </ScrollArea>
  );
}
