import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../lib/cn';

/** The card around a tiled table and its toolbar, selection bar and footer. */
export function TableContainer({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      {...props}
      className={cn(
        '@container flex w-full min-w-0 flex-col rounded-2xl bg-surface-raised p-3 shadow-soft-4',
        // The card's edge, where forced colours drop its shadow.
        'outline-hidden',
        className,
      )}
    />
  );
}

export interface TableToolbarProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** The heading over the table, an `h3`. */
  title: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
}

/** The title, with search and actions as children. They wrap under it when narrow. */
export function TableToolbar({
  title,
  description,
  className,
  children,
  ...props
}: TableToolbarProps) {
  return (
    <div
      {...props}
      className={cn(
        'flex flex-wrap items-center gap-3 pt-1 pb-4 ps-4 @max-md:px-1 @max-md:pb-3',
        className,
      )}
    >
      <div className="flex min-w-48 flex-1 flex-col gap-1 wrap-anywhere">
        <h3 className="text-heading-h4 text-text">{title}</h3>
        {description ? <p className="text-body-sm text-text-muted">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

export interface TableFooterProps extends ComponentProps<'div'> {
  /** "Showing 4 of 24 members". Screen readers hear it when it changes. */
  summary?: ReactNode;
}

/** Holds a summary and, as children, the pagination. */
export function TableFooter({ summary, className, children, ...props }: TableFooterProps) {
  return (
    <div
      {...props}
      className={cn('flex flex-wrap items-center justify-center gap-1 pt-3', className)}
    >
      {summary ? (
        <p role="status" className="flex-1 ps-4 text-body-sm wrap-anywhere text-text-muted">
          {summary}
        </p>
      ) : null}
      {children}
    </div>
  );
}
