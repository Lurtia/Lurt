'use client';

import { Collapsible } from '@base-ui/react/collapsible';
import {
  Children,
  useContext,
  useLayoutEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../internal/cross-fade';
import { useListMotion } from '../internal/list-motion';
import {
  TableContext,
  TableSectionContext,
  type TableSort,
  type TableStatus,
  type TableVariant,
} from './table-context';
import { useTableSelection, type TableSelectionProps } from './table-selection';
import { useControlledState } from './use-controlled-state';

export interface TableProps extends ComponentProps<'div'>, TableSelectionProps {
  /** Rows are tiles, or plain with lines and no card around them. @default 'tiled' */
  variant?: TableVariant;
  /**
   * The column widths, as CSS `grid-template-columns`: `'300px 160px 1fr'`.
   * Equal columns without it. Use lengths and fractions, not `auto`: every row
   * lays itself out on its own.
   */
  columns?: string;
  /** The sorted column, for `<TableHead column>`. Sorting the rows is up to you. */
  sort?: TableSort | null;
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort | null) => void;
}

/** Name it with `aria-label` or `aria-labelledby`. */
export function Table({
  variant = 'tiled',
  columns,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  renderCheckbox,
  selectedKeys,
  defaultSelectedKeys,
  onSelectedKeysChange,
  className,
  ...props
}: TableProps) {
  const [sort, setSort] = useControlledState(sortProp, defaultSort, onSortChange);
  const selection = useTableSelection({
    renderCheckbox,
    selectedKeys,
    defaultSelectedKeys,
    onSelectedKeysChange,
  });
  const [status, setStatus] = useState<TableStatus>('rows');
  return (
    <TableContext.Provider
      value={{ variant, columns, sort, setSort, selection, status, setStatus }}
    >
      <div
        role="table"
        {...props}
        data-slot="table"
        aria-busy={status === 'loading' || undefined}
        data-variant={variant}
        className={cn('flex w-full flex-col', className)}
      />
    </TableContext.Provider>
  );
}

/** Folds away while the body shows an error. */
export function TableHeader({ className, children, ...props }: ComponentProps<'div'>) {
  const { status } = useContext(TableContext);
  return (
    <TableSectionContext.Provider value="header">
      <Collapsible.Root open={status !== 'error'}>
        <Collapsible.Panel
          render={<div role="rowgroup" {...props} />}
          // Clipped while it folds, with room left for the focus ring.
          className={cn('motion-collapse [overflow-clip-margin:4px] [overflow:clip]!', className)}
        >
          <div className="pb-0.5">{children}</div>
        </Collapsible.Panel>
      </Collapsible.Root>
    </TableSectionContext.Provider>
  );
}

function Rows({ children }: { children: ReactNode }) {
  const { variant } = useContext(TableContext);
  // In the simple table the gap holds the line and 2px either side of it.
  const list = useListMotion<HTMLDivElement>(children, { gap: variant === 'simple' ? 5 : 2 });
  return (
    <div
      ref={list.ref}
      className={cn('relative flex flex-col', variant === 'simple' ? 'gap-[5px]' : 'gap-0.5')}
    >
      {list.children}
    </div>
  );
}

export interface TableBodyProps extends ComponentProps<'div'> {
  /** Shows `skeleton` in place of the rows. */
  loading?: boolean;
  /** Placeholder rows: `TableRow`s holding your skeletons. */
  skeleton?: ReactNode;
  /** Shown when there are no rows, usually a `TableEmpty`. */
  empty?: ReactNode;
  /** Shown instead of the rows, usually a `TableEmpty tone="danger"`. */
  error?: ReactNode;
}

/** Give the rows a `key`: they are animated as they are added, removed and sorted. */
export function TableBody({
  loading = false,
  skeleton,
  empty,
  error,
  children,
  ...props
}: TableBodyProps) {
  const { setStatus } = useContext(TableContext);
  const status: TableStatus = loading
    ? 'loading'
    : error
      ? 'error'
      : Children.toArray(children).length === 0
        ? 'empty'
        : 'rows';
  useLayoutEffect(() => setStatus(status), [status, setStatus]);

  return (
    <div role="rowgroup" {...props}>
      <CrossFade id={status}>
        {status === 'rows' ? <Rows>{children}</Rows> : null}
        {status === 'loading' ? <Rows>{skeleton}</Rows> : null}
        {status === 'error' ? error : null}
        {status === 'empty' ? empty : null}
      </CrossFade>
    </div>
  );
}
