'use client';

import { Button } from '@base-ui/react/button';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useContext, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { TableContext, type TableSort } from './table-context';

/** None, ascending, descending, none again. */
function nextSort(sort: TableSort | null, column: string): TableSort | null {
  if (sort?.column !== column) return { column, direction: 'ascending' };
  return sort.direction === 'ascending' ? { column, direction: 'descending' } : null;
}

export function SortButton({ column, children }: { column: string; children: ReactNode }) {
  const { sort, setSort } = useContext(TableContext);
  const direction = sort?.column === column ? sort.direction : 'none';
  return (
    <Button
      className={cn(
        'flex h-10 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-[8px] px-4 text-left outline-hidden motion-state',
        'hover:bg-row-hover focus-visible:not-hover:bg-surface focus-visible:shadow-focus-accent',
        direction === 'none' ? 'text-text-muted' : 'text-text',
      )}
      onClick={() => setSort(nextSort(sort, column))}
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
