'use client';

import { useContext, type ComponentProps, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { TableContext } from './table-context';

export interface TableCellProps extends ComponentProps<'div'> {
  /** `'end'` for row actions and numbers. @default 'start' */
  align?: 'start' | 'end';
}

const cell = 'flex min-w-0 items-center gap-3 px-4';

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

/** A column header. */
export function TableHead({ align = 'start', className, ...props }: TableCellProps) {
  return (
    <div
      role="columnheader"
      {...props}
      className={cn(
        cell,
        'text-body-xs-semibold text-text-muted',
        align === 'end' && 'justify-end',
        className,
      )}
    />
  );
}

export interface TablePersonProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** An `<Avatar size="lg" />`. */
  avatar?: ReactNode;
  name: ReactNode;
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
