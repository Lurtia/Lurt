'use client';

import { Search, TriangleAlert } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../internal/cross-fade';
import { contentKey } from './content-key';

export interface TableEmptyProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** `'danger'` for a load that failed. @default 'neutral' */
  tone?: 'neutral' | 'danger';
  /** A magnifier, or a warning triangle for `'danger'`. */
  icon?: ReactNode;
  /** What happened. Screen readers hear it, with `description`, when it appears. */
  title: ReactNode;
  /** What to do about it. */
  description?: ReactNode;
  /** A button: "Clear search", "Try again". */
  action?: ReactNode;
}

/** The tile that stands in for the rows. Pass it to `TableBody` as `empty` or `error`. */
export function TableEmpty({
  tone = 'neutral',
  icon,
  title,
  description,
  action,
  className,
  ...props
}: TableEmptyProps) {
  return (
    <div role="row" {...props} className={cn(
        'rounded-lg bg-row shadow-[inset_0_0_0_1px_var(--lurt-row-edge)]',
        className,
      )}>
      <div
        role="cell"
        className="flex min-w-0 flex-col items-center gap-2 px-4 py-10 text-center wrap-anywhere"
      >
        <span
          aria-hidden
          className={cn(
            'grid size-12 place-items-center rounded-full bg-surface-raised [&_svg]:size-5',
            tone === 'danger' ? 'text-danger' : 'text-text-muted',
          )}
        >
          {icon ?? (tone === 'danger' ? <TriangleAlert /> : <Search />)}
        </span>
        {/* What changes while the tile is up fades, and the tile eases to its
            new height. The space between is inside, so what is missing takes none. */}
        <div className="w-full">
          <CrossFade id={contentKey(title)}>
            <span data-table-message className="block text-heading-h5 text-text">
              {title}
            </span>
          </CrossFade>
          <CrossFade id={contentKey(description)}>
            {description ? (
              <span data-table-message className="block pt-2 text-body-sm text-text-muted">
                {description}
              </span>
            ) : null}
          </CrossFade>
          {/* The action itself is never remounted for a change in it: it keeps focus. */}
          <CrossFade id={action ? 'action' : ''}>
            {action ? <div className="flex justify-center pt-5">{action}</div> : null}
          </CrossFade>
        </div>
      </div>
    </div>
  );
}
