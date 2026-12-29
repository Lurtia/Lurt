'use client';

import { GripVertical } from 'lucide-react';
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
} from 'react';

import { cn } from '../../../lib/cn';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { useListKey, useListMotion } from '../internal/list-motion';
import { defaultLabels, type SortableListLabels } from './labels';
import { indexAt, move, reconcile, shiftOf, slotOffset, type Layout } from './order';

/** How an item moved. The positions count from 0. */
export interface SortableMove {
  /** The `value` of the item that was moved. */
  value: string;
  from: number;
  to: number;
}

export interface SortableListProps extends Omit<ComponentProps<'ul'>, 'defaultValue'> {
  /**
   * The order, as the items' values. Items it does not name keep their place in
   * `children`.
   */
  value?: readonly string[];
  /** The order to begin with, when you do not control it. @default the order of `children` */
  defaultValue?: readonly string[];
  /** Called with the new order when an item is dropped somewhere else. */
  onValueChange?: (value: string[], move: SortableMove) => void;
  /** Keeps every item where it is. */
  disabled?: boolean;
  /** The words for handles and announcements, for translation. */
  labels?: Partial<SortableListLabels>;
}

export interface SortableItemProps extends Omit<ComponentProps<'li'>, 'value'> {
  /** Tells the item apart and names it in the order. */
  value: string;
  /**
   * What the handle and the announcements call the item.
   * @default the text of the item
   */
  label?: string;
  /** Cannot be picked up; other items still move past it. */
  disabled?: boolean;
}

interface Drag {
  value: string;
  from: number;
  to: number;
  /** By a pointer the item follows it; otherwise it goes from place to place. */
  mode: 'pointer' | 'keyboard';
  /** The order it began in. */
  order: string[];
  layout: Layout;
}

interface ListState {
  labels: SortableListLabels;
  disabled: boolean;
  instructions: string;
  first: string | undefined;
  last: string | undefined;
  lifted: string | undefined;
  onHandlePointerDown: (value: string, event: PointerEvent<HTMLButtonElement>) => void;
  onHandleClick: (value: string, event: MouseEvent<HTMLButtonElement>) => void;
  onHandleKeyDown: (value: string, event: KeyboardEvent<HTMLButtonElement>) => void;
  onHandleBlur: (value: string) => void;
}

const ListContext = createContext<ListState | null>(null);

/** How far a pointer goes before a press on a handle becomes a drag. */
const threshold = 4;
/** How near the edge of what scrolls the list the pointer makes it scroll. */
const edge = 48;

const rowsOf = (list: HTMLElement) =>
  new Map(
    Array.from(
      list.querySelectorAll<HTMLElement>(':scope > [data-sortable-value]:not([data-exiting])'),
      (row) => [row.dataset.sortableValue!, row],
    ),
  );

/** Where a row is drawn, which a transition or a drag moves off its place. */
function drawnTop(row: HTMLElement) {
  const [, y = ''] = (getComputedStyle(row).translate || '').split(' ');
  return row.offsetTop + (parseFloat(y) || 0);
}

function scrollerOf(element: HTMLElement): HTMLElement {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent);
    if (/auto|scroll/.test(overflowY) && parent.scrollHeight > parent.clientHeight) return parent;
  }
  const { scrollingElement, documentElement } = element.ownerDocument;
  return (scrollingElement as HTMLElement | null) ?? documentElement;
}

/** The part of the screen the scroller shows. */
function viewOf(scroller: HTMLElement) {
  const { scrollingElement, documentElement } = scroller.ownerDocument;
  if (scroller === scrollingElement || scroller === documentElement) {
    return { top: 0, bottom: window.innerHeight };
  }
  return scroller.getBoundingClientRect();
}

interface Press {
  value: string;
  pointerId: number;
  x: number;
  y: number;
  /** Where the pointer took hold, from the top of the list. */
  grab: number;
  pointerY: number;
  dragging: boolean;
  stop: () => void;
}

/**
 * A list whose items are put in order by dragging their handles, or by keyboard:
 * Space or Enter picks an item up, the arrows, Home and End move it, Space or
 * Enter drops it and Escape puts it back. A click on a handle picks up too, and
 * a click on another item then drops it there.
 *
 * Its children are `SortableItem`s, shown in the order of `value`. Name the list
 * with `aria-label` or `aria-labelledby`.
 */
export function SortableList({
  className,
  children,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  labels: given,
  ref,
  onClickCapture,
  onMouseDown,
  ...props
}: SortableListProps) {
  const labels = { ...defaultLabels, ...given };
  const instructions = useId();

  const items = Children.toArray(children).filter(
    (child): child is ReactElement<SortableItemProps> => isValidElement(child),
  );
  const [own, setOwn] = useState(defaultValue);
  const shown = reconcile(
    value ?? own ?? [],
    items.map((item) => item.props.value),
  );
  const order = shown.join('\n');
  const byValue = new Map(items.map((item) => [item.props.value, item]));
  // The same array until something changes: the list keeps what it last saw.
  const ordered = useMemo(
    () => shown.map((key) => cloneElement(byValue.get(key)!, { key })),
    [children, order],
  );

  const motion = useListMotion<HTMLUListElement>(ordered);
  const list = motion.ref;
  useImperativeHandle(ref, () => list.current!, []);

  const [drag, setDragState] = useState<Drag | null>(null);
  // Events can follow each other before React has rendered.
  const current = useRef<Drag | null>(null);
  const setDrag = (next: Drag | null) => {
    current.current = next;
    setDragState(next);
  };
  /** Dropped, and still dressed as lifted until it is where it lands. */
  const [landing, setLanding] = useState<string>();
  const [message, setMessage] = useState({ id: 0, text: '' });
  const announce = (text: string) => setMessage(({ id }) => ({ id: id + 1, text }));

  const press = useRef<Press | null>(null);
  const clickTaken = useRef(false);
  const settling = useRef<{ value: string; order: string[]; tops: Map<string, number> } | null>(
    null,
  );

  const nameOf = (key: string) => {
    const row = list.current && rowsOf(list.current).get(key);
    return (
      byValue.get(key)?.props.label ??
      row?.querySelector('[data-sortable-content]')?.textContent?.trim() ??
      key
    );
  };

  const begin = (key: string, mode: Drag['mode']) => {
    if (!list.current) return false;
    const rows = rowsOf(list.current);
    const from = shown.indexOf(key);
    if (from < 0 || rows.size !== shown.length) return false;
    const layout = {
      tops: shown.map((other) => rows.get(other)!.offsetTop),
      heights: shown.map((other) => rows.get(other)!.offsetHeight),
    };
    setLanding(undefined);
    setDrag({ value: key, from, to: from, mode, order: shown, layout });
    announce(labels.pickedUp(nameOf(key), from + 1, shown.length));
    return true;
  };

  const goTo = (to: number) => {
    const now = current.current;
    if (!now) return;
    const next = Math.max(0, Math.min(now.order.length - 1, to));
    if (next === now.to) return;
    setDrag({ ...now, to: next });
    announce(labels.moved(nameOf(now.value), next + 1, now.order.length));
  };

  /** Drops the item, or puts it back where it was. */
  const finish = (cancelled: boolean) => {
    press.current?.stop();
    const now = current.current;
    if (!now || !list.current) return;
    const { from, order } = now;
    const to = cancelled ? from : now.to;
    settling.current = {
      value: now.value,
      order,
      tops: new Map(Array.from(rowsOf(list.current), ([key, row]) => [key, drawnTop(row)])),
    };
    const name = nameOf(now.value);
    setDrag(null);
    setLanding(now.value);
    announce((cancelled ? labels.cancelled : labels.dropped)(name, to + 1, order.length));
    if (to === from) return;
    const next = move(order, from, to);
    if (value === undefined) setOwn(next);
    onValueChange?.(next, { value: now.value, from, to });
  };

  /** Puts the dragged row under the pointer and finds where it would land. */
  const follow = () => {
    const now = current.current;
    const held = press.current;
    if (!now || !held || !list.current) return;
    const row = rowsOf(list.current).get(now.value);
    if (!row) return;
    const { tops, heights } = now.layout;
    const last = tops.length - 1;
    const offset = Math.max(
      tops[0]! - tops[now.from]!,
      Math.min(
        tops[last]! + heights[last]! - heights[now.from]! - tops[now.from]!,
        held.pointerY - list.current.getBoundingClientRect().top - held.grab,
      ),
    );
    row.style.translate = `0px ${offset}px`;
    goTo(indexAt(now.layout, now.from, offset));
  };

  // The listeners of a drag outlive the render that added them.
  const latest = useRef({ begin, finish, follow });
  useLayoutEffect(() => {
    latest.current = { begin, finish, follow };
  });

  const onHandlePointerDown = (key: string, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || !event.isPrimary || !list.current) return;
    press.current?.stop();
    clickTaken.current = false;

    const held: Press = {
      value: key,
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      grab: event.clientY - list.current.getBoundingClientRect().top,
      pointerY: event.clientY,
      dragging: false,
      stop: () => {},
    };
    let frame = 0;

    const scroll = () => {
      frame = requestAnimationFrame(scroll);
      const element = list.current;
      if (!element) return;
      const scroller = scrollerOf(element);
      const view = viewOf(scroller);
      const box = element.getBoundingClientRect();
      // Only towards a part of the list that is out of sight.
      const up = box.top < view.top ? view.top + edge - held.pointerY : 0;
      const down = box.bottom > view.bottom ? held.pointerY - (view.bottom - edge) : 0;
      const by = up > 0 ? -Math.min(up / 3, 16) : down > 0 ? Math.min(down / 3, 16) : 0;
      if (!by) return;
      scroller.scrollTop += by;
      latest.current.follow();
    };

    const onMove = (moved: globalThis.PointerEvent) => {
      if (moved.pointerId !== held.pointerId) return;
      // The button came up where no pointerup reached the page, as under a
      // context menu: the item must not stay on the pointer.
      if (moved.buttons === 0) return onUp(moved);
      held.pointerY = moved.clientY;
      if (!held.dragging) {
        if (Math.hypot(moved.clientX - held.x, moved.clientY - held.y) < threshold) return;
        if (!latest.current.begin(held.value, 'pointer')) return held.stop();
        held.dragging = true;
        clickTaken.current = true;
        document.documentElement.style.cursor = 'grabbing';
        frame = requestAnimationFrame(scroll);
      }
      latest.current.follow();
    };
    const onUp = (up: globalThis.PointerEvent) => {
      if (up.pointerId !== held.pointerId) return;
      const { dragging } = held;
      held.stop();
      if (!dragging) return;
      latest.current.finish(up.type === 'pointercancel');
      // The click of this release comes right after it, if it comes at all.
      setTimeout(() => (clickTaken.current = false));
    };
    const onKey = (pressed: globalThis.KeyboardEvent) => {
      if (pressed.key !== 'Escape' || !held.dragging) return;
      // Not also the Escape of a dialog around the list.
      pressed.preventDefault();
      pressed.stopPropagation();
      latest.current.finish(true);
    };
    const onScroll = () => held.dragging && latest.current.follow();
    // A drag across the rows selects no text.
    const onSelect = (selection: Event) => selection.preventDefault();

    held.stop = () => {
      cancelAnimationFrame(frame);
      document.documentElement.style.cursor = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
      document.removeEventListener('selectstart', onSelect);
      press.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);
    document.addEventListener('selectstart', onSelect);
    press.current = held;
  };

  useEffect(() => () => press.current?.stop(), []);

  const onHandleClick = (key: string, event: MouseEvent<HTMLButtonElement>) => {
    const taken = clickTaken.current;
    clickTaken.current = false;
    // A key press (no detail) is never the click that ends a drag, which does
    // not come at all when Escape ended it and the button came up elsewhere.
    if (taken && event.detail > 0) return;
    // Not every browser focuses a button that is clicked, and the keys and the
    // blur of a pick-up need it.
    event.currentTarget.focus({ preventScroll: true });
    if (!current.current) begin(key, 'keyboard');
    else if (current.current.value === key) finish(false);
  };

  const onHandleKeyDown = (key: string, event: KeyboardEvent<HTMLButtonElement>) => {
    const now = current.current;
    if (now?.value !== key) return;
    const to = {
      ArrowUp: now.to - 1,
      ArrowDown: now.to + 1,
      Home: 0,
      End: now.order.length - 1,
    }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      goTo(to);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finish(true);
    } else if (event.key === 'Tab') {
      finish(false);
    }
  };

  // Focus that leaves by other means than Tab takes the pick-up back.
  const onHandleBlur = (key: string) => {
    if (current.current?.value === key && current.current.mode === 'keyboard') finish(true);
  };

  // Items that come, go or are reordered from outside end a drag.
  const stale =
    drag !== null &&
    (drag.order.join('\n') !== order || disabled || !!byValue.get(drag.value)?.props.disabled);
  useLayoutEffect(() => {
    if (!stale || !current.current || !list.current) return;
    press.current?.stop();
    for (const row of rowsOf(list.current).values()) row.style.translate = '';
    setDrag(null);
  }, [stale]);

  // The others make room, and an item moved by keys goes to its place.
  useLayoutEffect(() => {
    if (!drag || stale || !list.current) return;
    const rows = rowsOf(list.current);
    const { layout, from, to, mode } = drag;
    drag.order.forEach((key, index) => {
      const row = rows.get(key);
      if (!row) return;
      if (index !== from) {
        const by = shiftOf(layout, index, from, to);
        row.style.translate = by ? `0px ${by}px` : '';
        return;
      }
      if (mode !== 'keyboard') return;
      const by = slotOffset(layout, from, to);
      row.style.translate = by ? `0px ${by}px` : '';
      // Keeps the item in sight, by where it is going to be.
      const scroller = scrollerOf(list.current!);
      const view = viewOf(scroller);
      const top = list.current!.getBoundingClientRect().top + layout.tops[from]! + by;
      const bottom = top + layout.heights[from]!;
      if (top < view.top) scroller.scrollTop += top - view.top;
      else if (bottom > view.bottom) scroller.scrollTop += bottom - view.bottom;
    });
  }, [drag]);

  // After a drop. What changed places is animated by the list; what did not,
  // here.
  useLayoutEffect(() => {
    const drop = settling.current;
    if (!drop || !list.current) return;
    settling.current = null;
    const rows = rowsOf(list.current);
    const stayed = drop.order.join('\n') === order;
    for (const [key, row] of rows) {
      row.style.translate = '';
      const by = (drop.tops.get(key) ?? row.offsetTop) - row.offsetTop;
      if (!stayed || Math.abs(by) < 0.5 || prefersReducedMotion()) continue;
      row.animate?.(
        [{ translate: `0px ${by}px` }, { translate: '0px 0px' }],
        motionTiming(row, 'base', 'standard'),
      );
    }
    // Over the others while it is on its way.
    const dropped = rows.get(drop.value);
    if (!dropped) return;
    dropped.style.zIndex = '10';
    void Promise.allSettled(
      (dropped.getAnimations?.() ?? []).map((animation) => animation.finished),
    ).then(() => (dropped.style.zIndex = ''));
  });

  useLayoutEffect(() => {
    if (landing === undefined) return;
    const frame = requestAnimationFrame(() => setLanding(undefined));
    return () => cancelAnimationFrame(frame);
  }, [landing]);

  const projected = drag && !stale ? move(drag.order, drag.from, drag.to) : shown;
  const state: ListState = {
    labels,
    disabled,
    instructions,
    first: projected[0],
    last: projected.at(-1),
    lifted: drag?.value ?? landing,
    onHandlePointerDown,
    onHandleClick,
    onHandleKeyDown,
    onHandleBlur,
  };

  return (
    <ListContext.Provider value={state}>
      <ul
        {...props}
        ref={list}
        data-sorting={drag ? drag.mode : undefined}
        className={cn(
          'relative isolate flex flex-col gap-0.5',
          // The order changes as an item is dropped: the browser must not scroll
          // after the rows that move up, away from the item.
          (drag || landing !== undefined) && '[overflow-anchor:none]',
          className,
        )}
        onMouseDown={(event) => {
          onMouseDown?.(event);
          // Keeps focus on the handle of the item that is picked up.
          if (current.current) event.preventDefault();
        }}
        onClickCapture={(event) => {
          onClickCapture?.(event);
          const now = current.current;
          // A click, not a key: it drops the picked up item where it lands.
          if (now?.mode !== 'keyboard' || event.detail === 0 || !list.current) return;
          const hit = Array.from(rowsOf(list.current)).find(([, row]) =>
            row.contains(event.target as Node),
          )?.[0];
          if (hit === undefined || hit === now.value) return;
          event.preventDefault();
          event.stopPropagation();
          current.current = { ...now, to: now.order.indexOf(hit) };
          finish(false);
        }}
      >
        {motion.children}
      </ul>
      <span id={instructions} hidden>
        {labels.instructions}
      </span>
      <span role="status" aria-live="assertive" className="sr-only">
        <span key={message.id}>{message.text}</span>
      </span>
    </ListContext.Provider>
  );
}

/** One item of a `SortableList`: its handle and whatever it shows. */
export function SortableItem({
  className,
  children,
  value,
  label,
  disabled: own = false,
  ...props
}: SortableItemProps) {
  const list = useContext(ListContext);
  if (!list) throw new Error('SortableItem must be inside a SortableList.');
  const key = useListKey();
  const handle = useId();
  const content = useId();
  const disabled = own || list.disabled;
  const lifted = list.lifted === value;

  return (
    <li
      {...props}
      data-list-key={key}
      data-sortable-value={value}
      data-first={list.first === value ? '' : undefined}
      data-last={list.last === value ? '' : undefined}
      data-lifted={lifted ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      className={cn(
        'relative flex min-h-16 items-center gap-3 rounded-xs bg-row py-3 ps-3 pe-4 text-body-md-medium text-text sortable-item',
        'data-first:rounded-t-lg data-last:rounded-b-lg',
        // The ring is drawn inside, where a scrolling box around the list cannot cut it off.
        'data-lifted:z-10 data-lifted:rounded-lg data-lifted:bg-surface-raised data-lifted:shadow-float-label data-lifted:inset-ring-2 data-lifted:inset-ring-accent',
        // Forced colours drop the ring and the shadow.
        'forced-colors:data-lifted:outline-2 forced-colors:data-lifted:-outline-offset-2 forced-colors:data-lifted:outline-[Highlight] forced-colors:data-lifted:outline-solid',
        className,
      )}
    >
      <button
        type="button"
        id={handle}
        data-sortable-handle=""
        // A drawer around the list is not swiped away by a drag here.
        data-base-ui-swipe-ignore=""
        disabled={disabled}
        aria-label={label ? `${list.labels.handle} ${label}` : list.labels.handle}
        aria-labelledby={label ? undefined : `${handle} ${content}`}
        aria-describedby={list.instructions}
        onPointerDown={(event) => list.onHandlePointerDown(value, event)}
        onClick={(event) => list.onHandleClick(value, event)}
        onKeyDown={(event) => list.onHandleKeyDown(value, event)}
        onBlur={() => list.onHandleBlur(value)}
        className={cn(
          'relative grid size-10 shrink-0 cursor-grab touch-none place-items-center rounded-control text-text-muted outline-hidden select-none motion-state touch-target',
          'hover:bg-row-hover hover:text-text focus-visible:shadow-focus-accent active:cursor-grabbing',
          'disabled:cursor-default disabled:bg-transparent disabled:text-disabled-text forced-colors:disabled:text-[GrayText]',
        )}
      >
        <GripVertical aria-hidden className="size-4.5" />
      </button>
      <div
        id={content}
        data-sortable-content=""
        className="flex min-w-0 flex-1 items-center gap-3 wrap-anywhere"
      >
        {children}
      </div>
    </li>
  );
}
