'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { Crossfade } from '../../feedback/shared/crossfade';
import { Presence } from '../../../lib/presence';
import { Destinations, destinationToFocus } from './destinations';
import { usePill } from './use-pill';

export type BottomNavigationVariant = 'tiles' | 'dock' | 'line';
export type BottomNavigationShape = 'rounded' | 'full';

interface BottomNavigationContextValue {
  variant: BottomNavigationVariant;
  shape: BottomNavigationShape;
  value: string | undefined;
  select: (value: string) => void;
  /** There is no pill yet, so the current destination paints itself. */
  unmeasured: boolean;
}

const BottomNavigationContext = createContext<BottomNavigationContextValue>({
  variant: 'tiles',
  shape: 'rounded',
  value: undefined,
  select: () => {},
  unmeasured: false,
});

/**
 * A navigation landmark for three to five destinations. It is named "Main":
 * give `aria-label` to translate that. Destinations may be added and removed:
 * give each a `key`.
 */
export interface BottomNavigationProps extends Omit<ComponentProps<'nav'>, 'defaultValue'> {
  /**
   * A row of tiles, a compact dock of icons, or a quiet line. The line is made
   * for the bottom edge of the screen and keeps clear of the safe area there
   * (with `viewport-fit=cover`); the other two float, and you place them.
   * @default 'tiles'
   */
  variant?: BottomNavigationVariant;
  /** The outer corners of the tile bar and its action. @default 'rounded' */
  shape?: BottomNavigationShape;
  /** The `value` of the current item, when controlled. `''` when none is. */
  value?: string;
  /** The `value` of the item that is current at first, when uncontrolled. */
  defaultValue?: string;
  /** Called with the `value` of a newly chosen item. */
  onValueChange?: (value: string) => void;
  /** A `BottomNavigationAction` beside the bar. */
  action?: ReactNode;
}

const bar: Record<BottomNavigationVariant, string> = {
  tiles: 'shadow-soft-5',
  dock: 'rounded-control bg-surface-raised p-1.5 shadow-soft-5',
  // It lies on the bottom edge, so its padding covers the safe area there, and
  // it grows by what that takes over the 8px of the design.
  line: cn(
    'flex w-full items-center bg-surface-raised px-2 shadow-soft-5',
    '[--line-bottom:max(--spacing(2),env(safe-area-inset-bottom,0px))]',
    'min-h-[calc(--spacing(18)+var(--line-bottom))] pb-(--line-bottom)',
  ),
};

const list: Record<BottomNavigationVariant, string> = {
  tiles: 'flex gap-0.5 [--item-gap:0.125rem]',
  dock: 'flex gap-1 [--item-gap:0.25rem]',
  // While one joins or leaves, its margins place them: see motion-destination.
  line: 'flex w-full justify-between motion-safe:has-data-moving:justify-start',
};

// Half the 60px height when full; never 999px next to the 6px inner corners.
const outer: Record<BottomNavigationShape, string> = {
  rounded: 'rounded-lg',
  full: 'rounded-[min(var(--lurt-radius-control,9999px),1.875rem)]',
};

export function BottomNavigation({
  variant = 'tiles',
  shape = 'rounded',
  value: valueProp,
  defaultValue,
  onValueChange,
  action,
  className,
  children,
  ...props
}: BottomNavigationProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const { barRef, pillRef, shown } = usePill<HTMLDivElement>(
    variant === 'line' ? '[aria-current] [data-marker]' : '[aria-current]',
  );

  // True from the second frame on. A server renders no pill, and one that first
  // shows later than that fades in.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  // An action that leaves with focus on it hands it to the current destination,
  // not to <body>.
  const actionRef = useRef<HTMLDivElement>(null);
  const hasAction = Boolean(action);
  useLayoutEffect(() => {
    if (hasAction || !actionRef.current?.contains(document.activeElement)) return;
    destinationToFocus(barRef.current)?.focus();
  }, [hasAction, barRef]);

  const context: BottomNavigationContextValue = {
    variant,
    shape,
    value,
    unmeasured: !ready,
    select: (next) => {
      if (next === value) return;
      if (valueProp === undefined) setUncontrolled(next);
      onValueChange?.(next);
    },
  };

  // Without a current destination the pill fades out, and on the next one it
  // fades in where that is, not sliding from where it was. Where nothing may
  // move, and in forced colours, each destination paints itself instead.
  const indicator =
    shown === undefined ? null : (
      <Presence present={shown} appear={ready}>
        <span
          ref={pillRef}
          aria-hidden
          data-indicator
          className={cn(
            'motion-bottom-pill -z-10 bg-accent data-ending-style:opacity-0 data-starting-style:opacity-0',
            'motion-reduce:hidden forced-colors:hidden',
            variant === 'tiles' ? 'rounded-xs' : 'rounded-control',
          )}
        />
      </Presence>
    );

  return (
    <BottomNavigationContext.Provider value={context}>
      <nav
        aria-label="Main"
        {...props}
        className={cn(
          'flex items-center gap-2',
          variant === 'line' ? 'w-full' : 'w-max max-w-full',
          className,
        )}
      >
        <div
          ref={barRef}
          className={cn(
            'relative isolate min-w-0',
            // Shadows are dropped there.
            'forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]',
            bar[variant],
            variant === 'tiles' && outer[shape],
          )}
        >
          {variant === 'tiles' ? (
            // Clips the sliding tile to the outer corners, so it takes the
            // shape of whichever end it reaches.
            <span
              aria-hidden
              className={cn(
                'pointer-events-none absolute inset-0 -z-10 overflow-hidden',
                outer[shape],
              )}
            >
              {indicator}
            </span>
          ) : (
            indicator
          )}
          <Destinations className={list[variant]} spread={variant === 'line'}>
            {children}
          </Destinations>
        </div>
        <Presence present={Boolean(action)}>
          <div
            ref={actionRef}
            className="motion-item shrink-0 [--collapse-bleed:-4rem] [--collapse-gap:0.5rem]"
          >
            <div className="flex">{action}</div>
          </div>
        </Presence>
      </nav>
    </BottomNavigationContext.Provider>
  );
}

const item: Record<BottomNavigationVariant, string> = {
  tiles: cn(
    // Tiles of one height, filled from the top, keep the icons in a line where a
    // label takes two. With one line this centres it in the 60px of the design.
    'min-h-15 w-20 self-stretch rounded-xs pt-[11.5px] pb-1 text-label-2xs',
    // The tile fill sits below the sliding accent tile, the content above it.
    'before:absolute before:inset-0 before:-z-20 before:rounded-[inherit] before:bg-surface-raised before:motion-state',
  ),
  dock: cn(
    'size-12 justify-center rounded-control',
    'before:absolute before:inset-0 before:-z-20 before:rounded-control before:motion-state',
  ),
  line: 'w-20 rounded-md text-label-2xs',
};

const corners: Record<BottomNavigationShape, string> = {
  rounded: 'group-data-first/item:rounded-s-lg group-data-last/item:rounded-e-lg',
  full: 'group-data-first/item:rounded-s-[min(var(--lurt-radius-control,9999px),1.875rem)] group-data-last/item:rounded-e-[min(var(--lurt-radius-control,9999px),1.875rem)]',
};

const idle: Record<BottomNavigationVariant, string> = {
  tiles:
    'text-text-muted hover:text-text hover:before:bg-surface-hover active:before:bg-surface-pressed',
  dock: 'text-text-muted hover:text-text hover:before:bg-surface-hover active:before:bg-surface-pressed',
  // Not text-text: that is what marks the active item, with the marker above it.
  line: 'text-text-subtle hover:text-text-muted',
};

// The accent on the destination itself, which fades where the pill would snap.
const filled =
  'text-on-accent motion-reduce:before:bg-accent forced-colors:text-[HighlightText] forced-colors:before:bg-[Highlight]';

const current: Record<BottomNavigationVariant, string> = {
  tiles: filled,
  dock: filled,
  line: 'text-text',
};

export interface BottomNavigationItemProps extends Omit<
  useRender.ComponentProps<'a'>,
  'className' | 'ref'
> {
  /** The `<a>` or `<button>`. */
  ref?: Ref<HTMLElement>;
  /** Added to the link or button. */
  className?: string;
  /** 20px in tiles, 22px in the dock and the line. */
  icon: ReactNode;
  /** The label, which is also the accessible name. */
  children?: ReactNode;
  /** Matches the bar's `value`. @default `href`, else the label */
  value?: string;
}

/**
 * A destination: a link with `href`, otherwise a button. `render` swaps in a
 * router link. The label names it even in the dock, where it is not shown.
 */
export function BottomNavigationItem({
  className,
  render,
  ref,
  href,
  icon,
  value,
  children,
  ...props
}: BottomNavigationItemProps) {
  const {
    variant,
    shape,
    value: selected,
    select,
    unmeasured,
  } = useContext(BottomNavigationContext);
  const id = useId();
  const key = value ?? href ?? (typeof children === 'string' ? children : id);
  const active = selected === key;
  const tag = href !== undefined ? 'a' : 'button';
  const filledByItself = active && variant !== 'line';
  // Forced colours would draw a plate behind the icon and label on the highlight.
  const bare = filledByItself && 'forced-colors:forced-color-adjust-none';

  const element = useRender({
    render,
    ref,
    defaultTagName: tag,
    props: mergeProps<'a'>(
      {
        ...(tag === 'a' ? { href } : { type: 'button' }),
        'aria-current': active ? 'page' : undefined,
        onClick: (event: MouseEvent<HTMLAnchorElement>) => {
          const { currentTarget: element, metaKey, ctrlKey, shiftKey, altKey } = event;
          // A link opened in another tab or window leaves this page where it is.
          const elsewhere = metaKey || ctrlKey || shiftKey || altKey || element.target === '_blank';
          if (element.tagName === 'A' && elsewhere) return;
          select(key);
        },
        className: cn(
          'relative flex min-w-0 cursor-pointer flex-col items-center gap-1 select-none',
          rowFocusRing,
          variant === 'tiles' ? 'motion-bottom-tile' : 'motion-indicated',
          '[--indicator-duration:var(--lurt-duration-slow)]',
          'motion-reduce:[--indicator-duration:var(--lurt-duration-quick)]',
          item[variant],
          variant === 'tiles' && corners[shape],
          active ? current[variant] : idle[variant],
          filledByItself && unmeasured && 'before:bg-accent',
          className,
        ),
        children: (
          // Fades as the destination joins or leaves.
          <span data-content className="flex w-full flex-col items-center gap-1">
            {variant === 'line' ? (
              <>
                <span
                  aria-hidden
                  data-marker
                  className={cn(
                    'h-1 w-5 shrink-0 rounded-full motion-state',
                    active && 'motion-reduce:bg-accent forced-colors:bg-[Highlight]',
                    active && unmeasured && 'bg-accent',
                  )}
                />
                <span aria-hidden className="size-1 shrink-0" />
              </>
            ) : null}
            <span
              aria-hidden
              className={cn(
                'grid shrink-0 place-items-center',
                variant === 'tiles' ? 'size-5 [&_svg]:size-5' : 'size-5.5 [&_svg]:size-5.5',
                bare,
              )}
            >
              {icon}
            </span>
            <span
              className={
                variant === 'dock'
                  ? 'sr-only'
                  : cn(
                      'max-w-full px-0.5 text-center leading-[13px] wrap-anywhere motion-weight',
                      active && 'font-semibold',
                      bare,
                    )
              }
            >
              {children}
            </span>
          </span>
        ),
      },
      props,
    ),
  });

  return element;
}

/** A Base UI button. It shows an icon only, so it needs a name. */
export type BottomNavigationActionProps = Omit<BaseButton.Props, 'className'> & {
  /** Added to the button. */
  className?: string;
} & ({ 'aria-label': string } | { 'aria-labelledby': string });

/**
 * The one main action beside the bar, with a 24px icon. When its name changes,
 * as from one screen to the next, the old icon fades into the new one.
 */
export function BottomNavigationAction({
  className,
  children,
  ...props
}: BottomNavigationActionProps) {
  const { shape } = useContext(BottomNavigationContext);
  return (
    <BaseButton
      {...props}
      className={cn(
        'grid shrink-0 cursor-pointer place-items-center bg-text text-bg shadow-soft-5 outline-hidden',
        'motion-state not-data-disabled:hover:bg-text-muted focus-visible:shadow-focus-accent [&_svg]:size-6',
        'data-disabled:cursor-not-allowed data-disabled:bg-disabled-bg data-disabled:text-disabled-text',
        'data-disabled:shadow-none data-disabled:focus-visible:shadow-focus-accent',
        'forced-colors:data-disabled:text-[GrayText]',
        shape === 'full' ? 'size-15 rounded-control' : 'h-15 w-19 rounded-lg',
        className,
      )}
    >
      <Crossfade swapKey={props['aria-label'] ?? props['aria-labelledby'] ?? ''}>
        {children}
      </Crossfade>
    </BaseButton>
  );
}
