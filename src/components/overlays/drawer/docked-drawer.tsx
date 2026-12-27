'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { createContext, useContext, type ComponentPropsWithRef, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';

/** The Figma "Mode" property. "Rail hover" is what hovering a rail item does. */
export type DockedDrawerMode = 'expanded' | 'rail';

const DockedDrawerContext = createContext<DockedDrawerMode>('expanded');

/** Text that fades and closes its width when the drawer turns into a rail. */
function Reveal({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn('grid min-w-0 motion-rail-reveal', className)}>
      <span className="min-w-0 overflow-hidden text-left whitespace-nowrap">{children}</span>
    </span>
  );
}

export interface DockedDrawerProps extends Omit<ComponentPropsWithRef<'nav'>, 'children'> {
  /** @default 'expanded' */
  mode?: DockedDrawerMode;
  brand?: {
    /** A letter or a logo in the accent circle. */
    mark: ReactNode;
    name: ReactNode;
  };
  /** At the bottom; the rail keeps the avatar only. */
  account?: { avatar: ReactNode; name: ReactNode; description?: ReactNode };
  /** DockedDrawerItem elements. */
  children: ReactNode;
}

export function DockedDrawer({
  className,
  mode = 'expanded',
  brand,
  account,
  children,
  ...props
}: DockedDrawerProps) {
  const rail = mode === 'rail';
  const hidden = rail ? 'grid-cols-[0fr] opacity-0' : 'grid-cols-[1fr] opacity-100';

  return (
    <DockedDrawerContext value={mode}>
      <nav
        {...props}
        data-mode={mode}
        className={cn(
          // Above the page, which the hovered item of a rail reaches into.
          'relative z-sticky flex h-full shrink-0 flex-col gap-4 rounded-2xl bg-surface-raised p-3',
          'text-text shadow-soft-4 motion-rail-width',
          rail ? 'w-17' : 'w-60',
          className,
        )}
      >
        {brand ? (
          <div className="flex h-10 shrink-0 items-center">
            <span
              aria-hidden
              className={cn(
                'grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent',
                'text-[17px] font-semibold motion-state',
                rail && 'translate-x-0.5',
              )}
            >
              {brand.mark}
            </span>
            <Reveal className={hidden}>
              <span className="block pl-2.5 text-[17px] leading-[normal] font-semibold">
                {brand.name}
              </span>
            </Reveal>
          </div>
        ) : null}
        <ul className="flex flex-col gap-1">{children}</ul>
        <div className="min-h-0 flex-1" />
        {account ? (
          <div className="flex h-10 shrink-0 items-center">
            <span className={cn('flex shrink-0 motion-state', rail && 'translate-x-0.5')}>
              {account.avatar}
            </span>
            <Reveal className={hidden}>
              <span className="flex flex-col gap-0.5 pl-2.5">
                <span className="text-body-sm-semibold leading-[normal]">{account.name}</span>
                {account.description ? (
                  <span className="text-body-xs leading-[normal] text-text-muted">
                    {account.description}
                  </span>
                ) : null}
              </span>
            </Reveal>
          </div>
        ) : null}
      </nav>
    </DockedDrawerContext>
  );
}

export interface DockedDrawerItemProps extends Omit<useRender.ComponentProps<'button'>, 'children'> {
  /** A 20px icon; all that shows of an item in the rail. */
  icon: ReactNode;
  /** The label. */
  children: ReactNode;
  /** The current page. */
  active?: boolean;
}

/** A navigation item. Render a link with `render={<a href="…" />}`. */
export function DockedDrawerItem({
  className,
  icon,
  children,
  active = false,
  disabled,
  render,
  ref,
  ...props
}: DockedDrawerItemProps) {
  const rail = useContext(DockedDrawerContext) === 'rail';
  // Expanded, the padding is 16px, 4 more than in the rail; moving the content
  // keeps the pill's own box still.
  const nudge = !rail && 'translate-x-1';

  const element = useRender({
    defaultTagName: 'button',
    render,
    ref,
    props: mergeProps<'button'>(
      {
        ...(!render && { type: 'button' as const }),
        disabled,
        'aria-current': active ? 'page' : undefined,
        className: cn(
          'group/rail-item absolute top-0 left-0 flex h-11 cursor-pointer select-none items-center',
          'rounded-full px-3 text-body-md-medium outline-hidden motion-state',
          'focus-visible:shadow-focus-accent disabled:cursor-not-allowed',
          rail
            ? [
                // Grows past the rail to the width of its label, on its own.
                'w-max min-w-full hover:z-10 focus-visible:z-10',
                'not-disabled:hover:not-focus-visible:shadow-float-label',
              ]
            : 'w-full',
          active
            ? 'bg-accent text-on-accent'
            : [
                'text-text-muted not-disabled:hover:bg-surface-hover not-disabled:hover:text-text',
                rail && 'focus-visible:bg-surface-hover focus-visible:text-text',
                'disabled:text-disabled-text',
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
                  ? [
                      'grid-cols-[0fr] opacity-0',
                      'group-enabled/rail-item:group-hover/rail-item:grid-cols-[1fr]',
                      'group-enabled/rail-item:group-hover/rail-item:opacity-100',
                      'group-focus-visible/rail-item:grid-cols-[1fr]',
                      'group-focus-visible/rail-item:opacity-100',
                    ].join(' ')
                  : 'grid-cols-[1fr] opacity-100'
              }
            >
              <span className={cn('block pr-1 pl-3 motion-state', nudge)}>{children}</span>
            </Reveal>
          </>
        ),
      },
      props,
    ),
  });

  return <li className="relative h-11 shrink-0">{element}</li>;
}
