'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';

import { cn } from '../../../lib/cn';

/** The edge of the panel a ResizeHandle lies on, in reading direction. */
export type ResizeHandleSide = 'start' | 'end' | 'top' | 'bottom';

/** Besides these, takes every prop of a `<div>`. */
export interface ResizeHandleProps extends Omit<
  ComponentProps<'div'>,
  'children' | 'defaultValue'
> {
  /** The size of the panel in pixels, when controlled. */
  value?: number;
  /** The size it starts with, when uncontrolled. @default `min` */
  defaultValue?: number;
  /** Called with every new size, also all along a drag. Size the panel with it. */
  onValueChange?: (value: number) => void;
  /** Called with the size a drag, a key or a reset ends on. Store it here. */
  onValueCommitted?: (value: number) => void;
  /** The smallest size in pixels. */
  min: number;
  /** The largest size in pixels. */
  max: number;
  /** How far an arrow key moves the edge. @default 8 */
  step?: number;
  /** How far PageUp and PageDown move it. @default 40 */
  largeStep?: number;
  /** The edge of the panel it lies on; `start` and `end` mirror right to left. @default 'end' */
  side?: ResizeHandleSide;
  /** The size a double click or Enter goes back to. @default `defaultValue` */
  resetValue?: number;
  /** @default false */
  disabled?: boolean;
  /** Called when a drag starts and when it ends. */
  onResizingChange?: (resizing: boolean) => void;
}

interface Drag {
  pointer: number;
  /** Where the pointer was, and the size, when the drag began. */
  from: number;
  start: number;
  /** The last size asked for. */
  last: number;
  /** +1 when moving down or rightwards grows the panel. */
  sign: number;
}

/**
 * The drags under way on the page, as two fingers make on two handles, and what
 * the page had before the first, to give it back after the last.
 */
const page = { drags: 0, userSelect: '' };

/**
 * The edge of a panel, to drag or to move with the keyboard. Put it inside the
 * panel, which has to be positioned and must not clip it, and give the panel the
 * size it reports. The panel eases to a size given by a key, a double click or
 * the caller, and follows a drag at once.
 *
 * Arrows move the edge the way they point, PageUp and PageDown grow and shrink
 * the panel by more, Home and End take it to `min` and `max`, Enter and a double
 * click to `resetValue`, and Escape gives up a drag.
 */
export function ResizeHandle({
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommitted,
  min,
  max,
  step = 8,
  largeStep = 40,
  side = 'end',
  resetValue = defaultValue,
  disabled = false,
  onResizingChange,
  className,
  ...props
}: ResizeHandleProps) {
  const clamp = (size: number) => Math.min(max, Math.max(min, Math.round(size)));
  const [uncontrolled, setUncontrolled] = useState(defaultValue ?? min);
  const value = clamp(valueProp ?? uncontrolled);
  const horizontal = side === 'start' || side === 'end';

  const drag = useRef<Drag | null>(null);
  const [resizing, setResizing] = useState(false);

  const change = (next: number) => {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };
  const commit = (next: number) => {
    if (next === value) return;
    change(next);
    onValueCommitted?.(next);
  };

  /** Which way along the screen the panel grows. */
  const growth = (element: Element) => {
    if (side === 'top') return -1;
    if (side === 'bottom') return 1;
    const rtl = getComputedStyle(element).direction === 'rtl';
    return (side === 'end') === rtl ? -1 : 1;
  };

  const finish = (keep: boolean) => {
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    if (--page.drags === 0) {
      document.documentElement.style.userSelect = page.userSelect;
      document.documentElement.style.webkitUserSelect = page.userSelect;
    }
    setResizing(false);
    onResizingChange?.(false);
    if (current.last === current.start) return;
    if (keep) onValueCommitted?.(current.last);
    else change(current.start);
  };

  // Gone or disabled in the middle of a drag, it says that the drag is over.
  const over = useRef(() => {});
  useEffect(() => {
    over.current = () => finish(true);
  });
  useEffect(() => {
    if (disabled) over.current();
  }, [disabled]);
  useEffect(() => () => over.current(), []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && drag.current) {
      event.preventDefault();
      event.stopPropagation();
      finish(false);
      return;
    }
    if (disabled || drag.current || event.altKey || event.ctrlKey || event.metaKey) return;
    const [back, forth] = horizontal ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
    let next: number | undefined;
    if (event.key === forth) next = value + step * growth(event.currentTarget);
    else if (event.key === back) next = value - step * growth(event.currentTarget);
    else if (event.key === 'PageUp') next = value + largeStep;
    else if (event.key === 'PageDown') next = value - largeStep;
    else if (event.key === 'Home') next = min;
    else if (event.key === 'End') next = max;
    else if (event.key === 'Enter') next = resetValue;
    else return;
    event.preventDefault();
    if (next !== undefined) commit(clamp(next));
  };

  const at = (event: PointerEvent) => (horizontal ? event.clientX : event.clientY);

  return (
    <div
      {...mergeProps<'div'>(
        {
          onKeyDown,
          onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
            if (disabled || event.button !== 0 || drag.current) return;
            // The browser focuses it by itself, with no ring.
            const element = event.currentTarget;
            element.setPointerCapture?.(event.pointerId);
            drag.current = {
              pointer: event.pointerId,
              from: at(event),
              start: value,
              last: value,
              sign: growth(element),
            };
            if (page.drags++ === 0) page.userSelect = document.documentElement.style.userSelect;
            // Or the drag would select the text it passes over, as WebKit does
            // even when it starts on what cannot be selected.
            document.documentElement.style.userSelect = 'none';
            document.documentElement.style.webkitUserSelect = 'none';
            setResizing(true);
            onResizingChange?.(true);
          },
          onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
            const current = drag.current;
            if (!current || event.pointerId !== current.pointer) return;
            const next = clamp(current.start + (at(event) - current.from) * current.sign);
            if (next === current.last) return;
            current.last = next;
            change(next);
          },
          onPointerUp: (event: PointerEvent<HTMLDivElement>) => {
            if (event.pointerId === drag.current?.pointer) finish(true);
          },
          onPointerCancel: (event: PointerEvent<HTMLDivElement>) => {
            if (event.pointerId === drag.current?.pointer) finish(true);
          },
          onLostPointerCapture: (event: PointerEvent<HTMLDivElement>) => {
            if (event.pointerId === drag.current?.pointer) finish(true);
          },
          onDoubleClick: (event: MouseEvent<HTMLDivElement>) => {
            event.preventDefault();
            if (!disabled && resetValue !== undefined) commit(clamp(resetValue));
          },
        },
        props,
      )}
      role="separator"
      tabIndex={disabled ? -1 : 0}
      aria-label={props['aria-label'] ?? (props['aria-labelledby'] ? undefined : 'Resize panel')}
      aria-orientation={horizontal ? 'vertical' : 'horizontal'}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-disabled={disabled || undefined}
      data-resize-handle={horizontal ? 'width' : 'height'}
      data-resizing={resizing ? '' : undefined}
      className={cn(
        'group/resize-handle absolute z-10 flex touch-none items-center justify-center rounded-full outline-none select-none',
        // The ring is on the grip; forced colours drop it, and get one here. Not
        // outline-hidden, which would draw it at rest too.
        'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]',
        // 24px to aim at, half of it over each side of the edge.
        // 44px for a finger.
        horizontal ? 'inset-y-0 w-6 pointer-coarse:w-11' : 'inset-x-0 h-6 pointer-coarse:h-11',
        side === 'start' && '-start-3 pointer-coarse:-start-5.5',
        side === 'end' && '-end-3 pointer-coarse:-end-5.5',
        side === 'top' && '-top-3 pointer-coarse:-top-5.5',
        side === 'bottom' && '-bottom-3 pointer-coarse:-bottom-5.5',
        !disabled && (horizontal ? 'cursor-col-resize' : 'cursor-row-resize'),
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'shrink-0 rounded-full motion-resize-grip',
          'forced-colors:bg-[ButtonText] forced-colors:forced-color-adjust-none',
          horizontal ? 'h-8 w-1' : 'h-1 w-8',
          disabled
            ? 'bg-neutral-soft forced-colors:bg-[GrayText]'
            : [
                'bg-line-input group-hover/resize-handle:bg-accent group-focus-visible/resize-handle:bg-accent',
                'group-data-resizing/resize-handle:bg-accent group-focus-visible/resize-handle:shadow-focus-accent',
                'forced-colors:group-hover/resize-handle:bg-[Highlight] forced-colors:group-focus-visible/resize-handle:bg-[Highlight]',
                'forced-colors:group-data-resizing/resize-handle:bg-[Highlight]',
                // It grows where something may move; the colour says it anywhere.
                horizontal
                  ? 'motion-safe:group-hover/resize-handle:h-12 motion-safe:group-focus-visible/resize-handle:h-12 motion-safe:group-data-resizing/resize-handle:h-16'
                  : 'motion-safe:group-hover/resize-handle:w-12 motion-safe:group-focus-visible/resize-handle:w-12 motion-safe:group-data-resizing/resize-handle:w-16',
              ],
        )}
      />
    </div>
  );
}
