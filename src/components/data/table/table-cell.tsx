'use client';

import { useContext, type ComponentProps, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { TableContext } from './table-context';
import { SortButton } from './table-sort';

export interface TableCellProps extends ComponentProps<'div'> {
  /** `'end'` for row actions and numbers. @default 'start' */
  align?: 'start' | 'end';
}

// Long words break rather than run into the next column.
const cell = 'flex min-w-0 items-center gap-3 px-4 wrap-anywhere';

export function TableCell({ align = 'start', className, ...props }: TableCellProps) {
  const { variant } = useContext(TableContext);
  return (
    <div
      role="cell"
      {...props}
      className={cn(
        cell,
        'text-body-md',
        variant === 'simple' ? 'text-text' : 'text-text-muted',
        align === 'end' && 'justify-end',
        className,
      )}
    />
  );
}

export interface TableHeadProps extends TableCellProps {
  /** Makes the header a sort button for this column. */
  column?: string;
}

/**
 * A column header. One with nothing to see, such as over the row actions, still
 * needs words: `<span className="sr-only">Actions</span>`.
 */
export function TableHead({
  align = 'start',
  column,
  className,
  children,
  ...props
}: TableHeadProps) {
  const { sort } = useContext(TableContext);
  return (
    <div
      role="columnheader"
      aria-sort={column && sort?.column === column ? sort.direction : undefined}
      {...props}
      className={cn(
        cell,
        'text-body-xs-semibold text-text-muted',
        align === 'end' && 'justify-end',
        // The button brings its own padding and covers the cell.
        column && 'px-0',
        className,
      )}
    >
      {column ? (
        <SortButton column={column} align={align}>
          {children}
        </SortButton>
      ) : (
        children
      )}
    </div>
  );
}

export interface TablePersonProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** An `<Avatar size="lg" />`. */
  avatar?: ReactNode;
  /** Cut off with an ellipsis where it does not fit. */
  name: ReactNode;
  /** The second line: an email, a handle. */
  description?: ReactNode;
}

/** The content of a person cell: avatar, name and a second line. */
export function TablePerson({ avatar, name, description, className, ...props }: TablePersonProps) {
  return (
    <span {...props} className={cn('flex min-w-0 items-center gap-3', className)}>
      {avatar}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-body-md-semibold text-text">{name}</span>
        {description ? (
          <span className="truncate text-body-xs text-text-muted">{description}</span>
        ) : null}
      </span>
    </span>
  );
}
