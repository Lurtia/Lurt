'use client';

import { Button } from '@base-ui/react/button';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useContext, type MouseEvent, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { TableContext, type TableSort } from './table-context';

/** None, ascending, descending, none again. */
function nextSort(sort: TableSort | null, column: string): TableSort | null {
  if (sort?.column !== column) return { column, direction: 'ascending' };
  return sort.direction === 'ascending' ? { column, direction: 'descending' } : null;
}

export function SortButton({
  column,
  align,
  children,
}: {
  column: string;
  align: 'start' | 'end';
  children: ReactNode;
}) {
  const { sort, setSort } = useContext(TableContext);
  return (
    <SortHeaderButton
      direction={sort?.column === column ? sort.direction : 'none'}
      align={align}
      onClick={() => setSort(nextSort(sort, column))}
    >
      {children}
    </SortHeaderButton>
  );
}

/** The look of a sort header, without the table's own sorting. */
export function SortHeaderButton({
  direction,
  align,
  onClick,
  children,
}: {
  direction: TableSort['direction'] | 'none';
  align: 'start' | 'end';
  onClick: (event: MouseEvent<HTMLElement>) => void;
  children: ReactNode;
}) {
  return (
    <Button
      className={cn(
        'relative flex h-10 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-[8px] px-4 text-start motion-state',
        'touch-target',
        'hover:bg-row-hover focus-visible:not-hover:bg-surface focus-visible:shadow-focus-accent',
        // Only on focus: forced colours would draw a hidden outline around every header.
        'focus-visible:outline-hidden forced-colors:focus-visible:[outline:2px_solid_Highlight] forced-colors:focus-visible:[outline-offset:-2px]',
        direction === 'none' ? 'text-text-muted' : 'text-text',
        align === 'end' && 'justify-end',
      )}
      onClick={onClick}
    >
      <span className="truncate">{children}</span>
      {/* The three icons share a spot and cross-fade. */}
      <span
        aria-hidden
        className="grid size-3.5 shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-3.5"
      >
        <span className="motion-swap" data-inactive={direction !== 'none' || undefined}>
          <ChevronsUpDown />
        </span>
        <span className="motion-swap" data-inactive={direction !== 'ascending' || undefined}>
          <ArrowUp />
        </span>
        <span className="motion-swap" data-inactive={direction !== 'descending' || undefined}>
          <ArrowDown />
        </span>
      </span>
    </Button>
  );
}
