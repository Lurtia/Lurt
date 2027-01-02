'use client';

import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { activeElementOf } from '../../../lib/has-focus';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { useListEntries } from '../../data/internal/list-motion';
import { ToggleGroupContext } from './toggle-group-context';
import type { ToggleSize } from './toggle-variants';

/** `joined` sets the toggles in one tinted pill; `separate` keeps them apart. */
export type ToggleGroupVariant = 'joined' | 'separate';
/** The height of a joined group: 32, 40 or 48px. Its toggles are one size down. */
export type ToggleGroupSize = 'sm' | 'md' | 'lg';

const toggleSizes: Record<ToggleGroupSize, ToggleSize> = { sm: 'xs', md: 'sm', lg: 'md' };

// Half the height of one row, so a pill that stays a shape when the toggles
// wrap, and concentric with the toggles 4px inside it.
const trackRadius: Record<ToggleGroupSize, string> = {
  sm: 'rounded-control-sm',
  md: 'rounded-control-md',
  lg: 'rounded-control-lg',
};

/**
 * Besides these, takes every prop of a `<div>` and of Base UI's `ToggleGroup`,
 * such as `value`, `defaultValue`, `onValueChange`, `multiple`, `disabled` and
 * `loopFocus`.
 */
export interface ToggleGroupProps extends Omit<BaseToggleGroup.Props<string>, 'className' | 'ref'> {
  /** The element of the group. */
  ref?: Ref<HTMLDivElement>;
  /** Added to the group's classes. */
  className?: string;
  /** @default 'joined' */
  variant?: ToggleGroupVariant;
  /** @default 'sm' */
  size?: ToggleGroupSize;
  /** A vertical group is at least 140px wide when its toggles have labels. @default 'horizontal' */
  orientation?: 'horizontal' | 'vertical';
}

/**
 * Several `Toggle`s, each with a `value`. One stays pressed at a time, or any
 * number with `multiple`. Name it with `aria-label` or `aria-labelledby`. Arrows,
 * Home and End move between the toggles; right to left, wrap the app in Base UI's
 * `DirectionProvider` so that the arrows follow.
 */
export function ToggleGroup({
  ref: forwardedRef,
  className,
  variant = 'joined',
  size = 'sm',
  orientation = 'horizontal',
  children,
  ...props
}: ToggleGroupProps) {
  const joined = variant === 'joined';
  const vertical = orientation === 'vertical';
  const look = useMemo(
    () => ({
      variant: joined ? ('ghost' as const) : ('outline' as const),
      size: toggleSizes[size],
      joined,
    }),
    [joined, size],
  );
  const { ref, children: items } = useItemMotion(children, joined ? 2 : 8, vertical);
  useImperativeHandle(forwardedRef, () => ref.current!, [ref]);

  return (
    <ToggleGroupContext.Provider value={look}>
      <BaseToggleGroup
        {...props}
        ref={ref}
        orientation={orientation}
        className={cn(
          'flex w-max max-w-full empty:hidden',
          vertical ? 'flex-col has-[>[data-label]]:min-w-35' : 'flex-wrap',
          joined
            ? [
                'gap-0.5 bg-row p-1',
                trackRadius[size],
                // The pill goes with its last toggle rather than after it.
                'motion-fade not-has-[>:not([data-exiting])]:opacity-0',
                'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
              ]
            : 'gap-2',
          className,
        )}
      >
        {items}
      </BaseToggleGroup>
    </ToggleGroupContext.Provider>
  );
}

interface Item {
  element: HTMLElement;
  /** Unfolding, or folding away: only one of the two runs. */
  open?: Animation | undefined;
  exit?: Animation | undefined;
}

/** The toggle folded away along the row or column, and as it is drawn right now. */
function folded(element: HTMLElement, gap: number, vertical: boolean): [Keyframe, Keyframe] {
  const style = getComputedStyle(element);
  const opacity = style.opacity || '1';
  if (prefersReducedMotion()) return [{ opacity: 0 }, { opacity }];
  const sides = vertical ? (['Top', 'Bottom'] as const) : (['Left', 'Right'] as const);
  const size = vertical ? 'height' : 'width';
  const minSize = vertical ? 'minHeight' : 'minWidth';
  const margin = vertical ? 'marginBottom' : 'marginInlineEnd';
  // A border is not animated: Chromium draws any part of one as a whole pixel,
  // so it goes on taking room. The margin takes that room back with the gap.
  const borders = sides.reduce(
    (sum, side) => sum + (parseFloat(style[`border${side}Width`]) || 0),
    0,
  );
  // A label must not wrap, and grow taller, while its room closes.
  const held = { overflow: 'clip', ...(vertical ? {} : { whiteSpace: 'nowrap' }) };
  const closed: Keyframe = {
    ...held,
    [size]: '0px',
    [minSize]: '0px',
    [margin]: `${-gap - borders}px`,
    opacity: 0,
  };
  const open: Keyframe = {
    ...held,
    [size]: style[size],
    [minSize]: '0px',
    [margin]: '0px',
    opacity,
  };
  for (const side of sides) {
    closed[`padding${side}`] = '0px';
    open[`padding${side}`] = style[`padding${side}`] || '0px';
  }
  return [closed, open];
}

/** Where focus goes when its toggle is removed: the next one, else the one before. */
function focusNeighbour(element: HTMLElement, all: HTMLElement[]) {
  if (!element.contains(activeElementOf(element))) return;
  const index = all.indexOf(element);
  const usable = (other: HTMLElement) => !other.matches('[data-exiting], :disabled');
  (all.slice(index + 1).find(usable) ?? all.slice(0, index).reverse().find(usable))?.focus();
}

/** The children of fragments among the children, each with a key of its own. */
function flatten(children: ReactNode, prefix = ''): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return [child];
    const key = `${prefix}${child.key}`;
    return child.type === Fragment
      ? flatten((child as ReactElement<{ children?: ReactNode }>).props.children, key)
      : [cloneElement(child, { key })];
  });
}

/** Unfolds a toggle that joins the group and folds away one that leaves. */
function useItemMotion(children: ReactNode, gap: number, vertical: boolean) {
  // Flattened again only when they change: new ones make the list render twice.
  const flat = useMemo(() => flatten(children), [children]);
  const { entries, remove, children: items } = useListEntries(flat);
  const ref = useRef<HTMLDivElement>(null);
  const known = useRef<Map<string, Item> | null>(null);

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;
    const elements = Array.from(
      container.querySelectorAll<HTMLElement>(':scope > [data-list-key]'),
    );
    const previous = known.current;
    const next = new Map<string, Item>();
    for (const element of elements) {
      const key = element.dataset.listKey as string;
      next.set(key, { ...previous?.get(key), element });
    }
    known.current = next;

    // Marked first, so that focus never moves on to another one that is leaving.
    for (const entry of entries) {
      next.get(entry.key)?.element.toggleAttribute('data-exiting', entry.exiting);
    }

    for (const entry of entries) {
      const item = next.get(entry.key);
      if (!item) {
        // Not a toggle of this group: nothing to animate.
        if (entry.exiting) remove(entry.key);
        continue;
      }
      const { element } = item;
      const canAnimate = typeof element.animate === 'function';

      if (entry.exiting) {
        if (item.exit) continue;
        // Before it turns inert, which would drop focus on the page.
        focusNeighbour(element, elements);
        element.inert = true;
        element.setAttribute('aria-hidden', 'true');
        if (!canAnimate) {
          remove(entry.key);
          continue;
        }
        // Read before it stops unfolding, so that it folds from there.
        const [closed, open] = folded(element, gap, vertical);
        item.open?.cancel();
        item.open = undefined;
        const exit = element.animate([open, closed], {
          ...motionTiming(element, 'quick', 'exit'),
          fill: 'forwards',
        });
        item.exit = exit;
        exit.finished.then(
          () => remove(entry.key),
          () => {},
        );
      } else if (item.exit) {
        // Back again before it had left: unfold from where it got to.
        const [, from] = folded(element, gap, vertical);
        item.exit.cancel();
        item.exit = undefined;
        element.inert = false;
        element.removeAttribute('aria-hidden');
        const [, open] = folded(element, gap, vertical);
        item.open = element.animate([from, open], motionTiming(element, 'base', 'standard'));
      } else if (previous && !previous.has(entry.key) && canAnimate) {
        item.open = element.animate(
          folded(element, gap, vertical),
          motionTiming(element, 'base', 'standard'),
        );
      }
    }
  });

  return { ref, children: items };
}
