'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import {
  createContext,
  useContext,
  useEffect,
  type ComponentPropsWithRef,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { Presence } from '../../../lib/presence';
import { DockedEntries, DockedEntryContext } from './docked-entries';

/** The Figma "Mode" property. "Rail hover" is what hovering a rail item does. */
export type DockedDrawerMode = 'expanded' | 'rail';

const DockedDrawerContext = createContext<DockedDrawerMode>('expanded');

/** Text that fades and closes its width when the drawer turns into a rail. */
function Reveal({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn('grid min-w-0 motion-rail-reveal', className)}>
      <span className="min-w-0 overflow-hidden text-start whitespace-nowrap">{children}</span>
    </span>
  );
}

/**
 * Puts away the label a hovered or focused rail item shows, so that it can be
 * dismissed without moving the pointer or the focus (WCAG 1.4.13).
 */
function useDismissableLabels(rail: boolean) {
  useEffect(() => {
    if (!rail) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      document
        .querySelectorAll('[data-mode="rail"] [data-rail-item]:is(:hover, :focus-visible)')
        .forEach((item) => item.setAttribute('data-dismissed', ''));
    };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [rail]);
}

export interface DockedDrawerProps extends Omit<ComponentPropsWithRef<'nav'>, 'children'> {
  /** @default 'expanded' */
  mode?: DockedDrawerMode;
  /** The product, at the top; the rail keeps the mark only. */
  brand?: {
    /** A letter or a logo in the accent circle. */
    mark: ReactNode;
    name: ReactNode;
  };
  /** The person signed in, at the bottom; the rail keeps the avatar only. */
  account?: { avatar: ReactNode; name: ReactNode; description?: ReactNode };
  /** DockedDrawerItem elements. */
  children: ReactNode;
}

/**
 * A navigation that stays beside the page, full or as an icon rail. It takes
 * the height of its parent, and grows beyond it rather than cut items off.
 * Name it with `aria-label` when a page has more than one navigation.
 */
export function DockedDrawer({
  className,
  mode = 'expanded',
  brand,
  account,
  children,
  ...props
}: DockedDrawerProps) {
  const rail = mode === 'rail';
  const hidden = rail ? 'rail-collapsed' : 'rail-open';
  useDismissableLabels(rail);

  return (
    <DockedDrawerContext value={mode}>
      <nav
        {...props}
        data-mode={mode}
        className={cn(
          // Above the page, which the hovered item of a rail reaches into.
          'relative z-sticky flex h-max min-h-full shrink-0 flex-col gap-4 rounded-xl',
          'bg-surface-raised p-3 text-text shadow-soft-4 motion-rail-width',
          // The shadow is its only edge, and forced colours drop it.
          'forced-colors:outline forced-colors:outline-1 forced-colors:-outline-offset-1',
          rail ? 'w-17' : 'w-60',
          className,
        )}
      >
        {brand ? (
          <div className="flex h-10 shrink-0 items-center">
            <span
              aria-hidden
              className={cn(
                'grid size-10 shrink-0 place-items-center rounded-control bg-accent text-on-accent',
                'text-[17px] font-semibold motion-state',
                rail && 'translate-x-0.5 rtl:-translate-x-0.5',
              )}
            >
              {brand.mark}
            </span>
            <Reveal className={hidden}>
              <span className="block ps-2.5 text-[17px] leading-[normal] font-semibold">
                {brand.name}
              </span>
            </Reveal>
          </div>
        ) : null}
        <ul className="flex flex-col gap-1">
          <DockedEntries>{children}</DockedEntries>
        </ul>
        <div className="min-h-0 flex-1" />
        {/* The person often arrives after the page. */}
        <Presence present={Boolean(account)}>
          <div className="flex h-10 shrink-0 items-center motion-fade">
            <span
              className={cn(
                'flex shrink-0 motion-state',
                rail && 'translate-x-0.5 rtl:-translate-x-0.5',
              )}
            >
              {account?.avatar}
            </span>
            <Reveal className={hidden}>
              <span className="flex flex-col gap-0.5 ps-2.5">
                <span className="text-body-sm-semibold leading-[normal]">{account?.name}</span>
                {account?.description ? (
                  <span className="text-body-xs leading-[normal] text-text-muted">
                    {account.description}
                  </span>
                ) : null}
              </span>
            </Reveal>
          </div>
        </Presence>
      </nav>
    </DockedDrawerContext>
  );
}

export interface DockedDrawerItemProps extends Omit<useRender.ComponentProps<'button'>, 'children'> {
  /** A 20px icon; all that shows of an item in the rail. */
  icon: ReactNode;
  /** The label, and the accessible name of the item. */
  children: ReactNode;
  /** The current page. @default false */
  current?: boolean;
}

/** A navigation item. Render a link with `render={<a href="…" />}`. */
export function DockedDrawerItem({
  className,
  icon,
  children,
  current = false,
  disabled,
  render,
  ref,
  onClick,
  onPointerLeave,
  onBlur,
  ...props
}: DockedDrawerItemProps) {
  const rail = useContext(DockedDrawerContext) === 'rail';
  const entry = useContext(DockedEntryContext);
  // Expanded, the padding is 16px, 4 more than in the rail; moving the content
  // keeps the pill's own box still.
  const nudge = !rail && 'translate-x-1 rtl:-translate-x-1';

  const element = useRender({
    defaultTagName: 'button',
    render,
    ref,
    props: mergeProps<'button'>(
      {
        ...(!render && { type: 'button' as const }),
        disabled,
        // A link has no disabled state of its own.
        ...(render && disabled && { 'aria-disabled': true }),
        'aria-current': current ? 'page' : undefined,
        className: cn(
          'group/rail-item absolute top-0 start-0 flex h-11 select-none items-center',
          'rounded-control px-3 text-body-md-medium motion-state',
          rowFocusRing,
          disabled ? 'cursor-not-allowed' : 'cursor-pointer',
          rail
            ? [
                // Grows past the rail to the width of its label, on its own.
                'z-0 w-max min-w-full max-w-60 focus-visible:z-10',
                // It stays on top until it has closed, or the neighbours would
                // cut into its shadow.
                '[transition-property:color,background-color,box-shadow,z-index]',
                // Leaving, the pill fades as slowly as its label closes, or the
                // text would lie bare on the page beside the rail.
                'not-hover:not-focus-visible:duration-(--lurt-duration-base)',
                !disabled && [
                  // The focus ring over either shadow. Not with
                  // not-focus-visible:, which Storybook's pseudo states widen
                  // to match a focused item as well.
                  'hover:z-10 hover:shadow-float-label hover:focus-visible:shadow-focus-accent',
                  'data-dismissed:shadow-none! data-dismissed:focus-visible:shadow-focus-accent!',
                ],
              ]
            : 'w-full',
          current
            ? [
                'bg-accent text-on-accent forced-color-adjust-none',
                'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]',
              ]
            : [
                'text-text-muted',
                !disabled && 'hover:bg-surface-hover hover:text-text',
                rail && 'focus-visible:bg-surface-hover focus-visible:text-text',
                // The nav's own colour, so the pill still hides the page while
                // it closes. Without motion it closes at once, and must not.
                rail && 'motion-safe:not-hover:not-focus-visible:bg-surface-raised',
                disabled && 'text-disabled-text forced-colors:text-[GrayText]',
              ],
          className,
        ),
        children: (
          <>
            <span
              aria-hidden
              className={cn('grid size-5 shrink-0 place-items-center motion-state [&_svg]:size-5', nudge)}
            >
              {icon}
            </span>
            <Reveal
              className={
                rail
                  ? cn(
                      'rail-collapsed group-focus-visible/rail-item:rail-open',
                      !disabled && 'group-hover/rail-item:rail-open',
                      'group-data-dismissed/rail-item:rail-collapsed!',
                    )
                  : 'rail-open'
              }
            >
              <span className={cn('block pe-1 ps-3 motion-state', nudge)}>{children}</span>
            </Reveal>
          </>
        ),
      },
      {
        ...props,
        onClick:
          render && disabled
            ? (event: MouseEvent<HTMLButtonElement>) => event.preventDefault()
            : onClick,
        onPointerLeave: (event: PointerEvent<HTMLButtonElement>) => {
          event.currentTarget.removeAttribute('data-dismissed');
          onPointerLeave?.(event);
        },
        onBlur: (event: FocusEvent<HTMLButtonElement>) => {
          event.currentTarget.removeAttribute('data-dismissed');
          onBlur?.(event);
        },
        'data-rail-item': '',
      } as useRender.ElementProps<'button'>,
    ),
  });

  return (
    <li
      ref={entry?.ref as Ref<HTMLLIElement> | undefined}
      data-starting-style={entry?.status === 'starting' ? '' : undefined}
      data-ending-style={entry?.status === 'ending' ? '' : undefined}
      className={cn(
        'relative h-11 shrink-0 transition-[height,margin,opacity] ease-(--lurt-ease-standard)',
        'duration-(--lurt-duration-base) motion-reduce:transition-[opacity]',
        // Joining or leaving, it takes its gap along.
        'data-starting-style:-mb-1 data-starting-style:h-0 data-starting-style:overflow-y-clip',
        'data-ending-style:-mb-1 data-ending-style:h-0 data-ending-style:overflow-y-clip',
        'data-starting-style:opacity-0 data-ending-style:opacity-0',
        // Without motion it only fades.
        'motion-reduce:data-starting-style:mb-0 motion-reduce:data-starting-style:h-11',
        'motion-reduce:data-ending-style:mb-0 motion-reduce:data-ending-style:h-11',
      )}
    >
      {element}
    </li>
  );
}
