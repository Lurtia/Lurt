'use client';

import { useContext, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';
import { useListMotion } from '../internal/list-motion';
import { TableContext, TableSectionContext, type TableVariant } from './table-context';

export interface TableProps extends ComponentProps<'div'> {
  /** Rows are tiles, or plain with lines and no card around them. @default 'tiled' */
  variant?: TableVariant;
  /**
   * The column widths, as CSS `grid-template-columns`: `'300px 160px 1fr'`.
   * Equal columns without it. Use lengths and fractions, not `auto`: every row
   * lays itself out on its own.
   */
  columns?: string;
}

/** Name it with `aria-label` or `aria-labelledby`. */
export function Table({ variant = 'tiled', columns, className, ...props }: TableProps) {
  return (
    <TableContext.Provider value={{ variant, columns }}>
      <div
        role="table"
        {...props}
        data-slot="table"
        data-variant={variant}
        className={cn('flex w-full flex-col', className)}
      />
    </TableContext.Provider>
  );
}

export function TableHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <TableSectionContext.Provider value="header">
      <div role="rowgroup" {...props} className={cn('pb-0.5', className)} />
    </TableSectionContext.Provider>
  );
}

/** Give the rows a `key`: they are animated as they are added, removed and sorted. */
export function TableBody({ className, children, ...props }: ComponentProps<'div'>) {
  const { variant } = useContext(TableContext);
  // In the simple table the gap holds the line and 2px either side of it.
  const gap = variant === 'simple' ? 5 : 2;
  const list = useListMotion<HTMLDivElement>(children, { gap });
  return (
    <div
      role="rowgroup"
      {...props}
      ref={list.ref}
      className={cn(
        'relative flex flex-col',
        variant === 'simple' ? 'gap-[5px]' : 'gap-0.5',
        className,
      )}
    >
      {list.children}
    </div>
  );
}
