'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { ChevronRight } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { TransitionList } from '../transition-list';

export type BreadcrumbsProps = ComponentProps<'nav'>;

/**
 * A trail of crumbs. Give each a `key` that stays with its page, so that only
 * the crumbs that come and go are animated.
 */
export function Breadcrumbs({ className, children, ...props }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" {...props} className={cn('w-max', className)}>
      <ol className="flex items-center gap-1 rounded-full bg-surface-inset p-1">
        <TransitionList itemClassName="group/crumb [--collapse-gap:0.25rem]">
          {children}
        </TransitionList>
      </ol>
    </nav>
  );
}

export interface BreadcrumbProps extends Omit<useRender.ComponentProps<'a'>, 'className'> {
  className?: string;
  /** A 16px icon before the label. */
  icon?: ReactNode;
  /** The page being shown, normally the last crumb. */
  current?: boolean;
}

/**
 * A link with `href`, a button with only `onClick`, otherwise text. `render`
 * swaps in a router link.
 */
export function Breadcrumb({
  className,
  render,
  ref,
  href,
  icon,
  current = false,
  children,
  ...props
}: BreadcrumbProps) {
  const tag = href !== undefined ? 'a' : props.onClick ? 'button' : 'span';
  const interactive = tag !== 'span' || Boolean(render);

  const pill = useRender({
    render,
    ref,
    defaultTagName: tag,
    props: mergeProps<'a'>(
      {
        href,
        ...(tag === 'button' && { type: 'button' }),
        'aria-current': current ? 'page' : undefined,
        className: cn(
          'flex h-8 items-center justify-center gap-2 rounded-full px-3 text-label-md whitespace-nowrap',
          'outline-hidden motion-state focus-visible:shadow-focus-accent',
          current ? 'bg-accent-soft text-accent' : 'text-text-muted',
          // surface-pressed, not surface-hover: the trail itself is surface-inset.
          !current && interactive && 'cursor-pointer hover:bg-surface-pressed hover:text-text',
          className,
        ),
        children: (
          <>
            {icon ? (
              <span
                aria-hidden
                className={cn(
                  'grid size-4 shrink-0 place-items-center motion-state [&_svg]:size-4',
                  current ? 'text-accent' : 'text-text-muted',
                )}
              >
                {icon}
              </span>
            ) : null}
            {children}
          </>
        ),
      },
      props,
    ),
  });

  return (
    <div className="flex items-center gap-1">
      {/* Before the pill, so it arrives and leaves with its crumb. */}
      <span
        aria-hidden
        className="grid h-8 w-4 shrink-0 place-items-center text-text-subtle group-first/crumb:hidden"
      >
        <ChevronRight className="size-4" />
      </span>
      {pill}
    </div>
  );
}
