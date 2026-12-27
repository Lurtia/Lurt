'use client';

import { Search, TriangleAlert } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../lib/cn';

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
    <div role="row" {...props} className={cn('rounded-[20px] bg-row', className)}>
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
        <span data-table-message className="text-heading-h5 text-text">
          {title}
        </span>
        {description ? (
          <span data-table-message className="text-body-sm text-text-muted">
            {description}
          </span>
        ) : null}
        {action ? <div className="pt-3">{action}</div> : null}
      </div>
    </div>
  );
}
