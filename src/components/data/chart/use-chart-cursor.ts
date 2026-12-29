'use client';

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';

import { useControlledState } from '../table/use-controlled-state';
import type { ChartBaseProps } from './types';

export interface CursorOptions extends Pick<
  ChartBaseProps,
  'activeIndex' | 'defaultActiveIndex' | 'onActiveIndexChange'
> {
  count: number;
  /** The point that keyboard focus starts from. */
  start: number;
  /** The point under the pointer, given where it is in the plot, in px from its left. */
  locate: (x: number, y: number, box: DOMRect, rtl: boolean) => number | null;
  /** The points run downwards, so Down is the next one. */
  vertical?: boolean;
  /** `target` is what was clicked; a key has none. */
  onSelect?: ((index: number, target: Element | null) => void) | undefined;
  /**
   * The points have parts, and the arrows across the points step through those
   * of the point at `index`: Up and Down, or Left and Right for points that run
   * downwards.
   */
  onCross?: ((step: 1 | -1, index: number) => void) | undefined;
  /** The pointer is over `target`. */
  onPoint?: ((target: Element) => void) | undefined;
  /** No point shows any more. */
  onClear?: (() => void) | undefined;
}

const isRtl = (element: Element) => getComputedStyle(element).direction === 'rtl';

/**
 * Which point of a chart is picked, by pointer, touch and keys, and the props
 * that make the plot a slider over the points.
 */
export function useChartCursor({
  activeIndex,
  defaultActiveIndex = null,
  onActiveIndexChange,
  count,
  start,
  locate,
  vertical = false,
  onSelect,
  onCross,
  onPoint,
  onClear,
}: CursorOptions) {
  const [raw, setRaw] = useControlledState<number | null>(
    activeIndex,
    defaultActiveIndex,
    onActiveIndexChange,
  );
  const clamp = (index: number) => Math.max(0, Math.min(count - 1, index));
  const active = raw === null || count === 0 ? null : clamp(raw);
  // Where the keys carry on from once nothing shows any more.
  const [last, setLast] = useState<number | null>(active);
  if (active !== null && active !== last) setLast(active);
  const current = active ?? clamp(last ?? start);

  const pick = (index: number | null) => {
    if (index === null) onClear?.();
    if (index !== active) setRaw(index);
  };
  const dismiss = useRef(() => {});
  dismiss.current = () => pick(null);

  const plot = useRef<HTMLDivElement>(null);
  const shown = active !== null;
  // Hover and touch show it with the focus elsewhere: Escape and a tap outside
  // still have to close it, and Escape only it, not a dialog around the chart.
  useEffect(() => {
    const element = plot.current;
    if (!shown || !element) return;
    const document = element.ownerDocument;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return;
      if (element.contains(event.target as Node) || !element.matches(':hover')) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss.current();
    };
    const onPointerDown = (event: globalThis.PointerEvent) => {
      if (!element.contains(event.target as Node)) dismiss.current();
    };
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [shown]);

  const under = (event: { clientX: number; clientY: number; currentTarget: Element }) => {
    if (count === 0) return null;
    const element = event.currentTarget;
    const box = element.getBoundingClientRect();
    const index = locate(event.clientX - box.left, event.clientY - box.top, box, isRtl(element));
    return index === null ? null : clamp(index);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // With a modifier the keys are the browser's: back, forward.
    if (event.metaKey || event.ctrlKey || event.altKey || count === 0) return;
    if (event.key === 'Escape') {
      if (active === null) return;
      event.preventDefault();
      event.stopPropagation();
      pick(null);
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && onSelect) {
      event.preventDefault();
      onSelect(current, null);
      return;
    }
    const forward = isRtl(event.currentTarget) ? 'ArrowLeft' : 'ArrowRight';
    const back = forward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
    const [up, down] = vertical ? [forward, back] : ['ArrowUp', 'ArrowDown'];
    if (onCross && (event.key === up || event.key === down)) {
      event.preventDefault();
      pick(current);
      onCross(event.key === up ? 1 : -1, current);
      return;
    }
    const page = Math.max(1, Math.round(count / 10));
    const next = {
      [forward]: current + 1,
      [back]: current - 1,
      ArrowUp: current + (vertical ? -1 : 1),
      ArrowDown: current + (vertical ? 1 : -1),
      PageUp: current + (vertical ? -page : page),
      PageDown: current + (vertical ? page : -page),
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    // The first press shows the point the keys start from.
    pick(active === null && event.key.startsWith('Arrow') ? current : clamp(next));
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const index = under(event);
    if (index === null) return;
    pick(index);
    onPoint?.(event.target as Element);
  };

  const props = {
    ref: plot,
    role: 'slider',
    tabIndex: 0,
    'aria-valuemin': 0,
    'aria-valuemax': Math.max(0, count - 1),
    'aria-valuenow': current,
    onKeyDown,
    onPointerMove: move,
    onPointerDown: move,
    onPointerLeave: (event: PointerEvent<HTMLDivElement>) => {
      // A finger leaves when it lifts: what it picked stays.
      if (event.pointerType !== 'touch') pick(null);
    },
    onClick: (event) => {
      const index = under(event);
      if (index !== null) onSelect?.(index, event.target as Element);
    },
    onFocus: (event) => {
      if (active === null && count > 0 && event.currentTarget.matches(':focus-visible')) {
        pick(current);
      }
    },
    onBlur: () => pick(null),
  } satisfies ComponentProps<'div'>;

  return { active, current, props };
}

export type ChartCursor = ReturnType<typeof useChartCursor>;
