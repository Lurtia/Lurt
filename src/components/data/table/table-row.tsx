'use client';

import { useContext, type ComponentProps, type KeyboardEvent, type MouseEvent } from 'react';

import { cn } from '../../../lib/cn';
import { useListKey } from '../internal/list-motion';
import { TableContext, TableSectionContext } from './table-context';

// Clicks on these are theirs, not the row's.
const controls = 'a, button, input, label, select, textarea, [role="checkbox"], [role="menuitem"]';

export interface TableRowProps extends ComponentProps<'div'> {
  selected?: boolean;
  disabled?: boolean;
}

/** A row with `onClick` can be focused and pressed with Enter or Space. */
export function TableRow({
  className,
  selected = false,
  disabled = false,
  onClick,
  onKeyDown,
  style,
  children,
  ...props
}: TableRowProps) {
  const { variant, columns } = useContext(TableContext);
  const section = useContext(TableSectionContext);
  const listKey = useListKey();
  const interactive = Boolean(onClick) && !disabled && section === 'body';

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (disabled) return;
    const target = event.target as Element;
    // Portalled menus bubble through React but are not inside the row.
    if (!event.currentTarget.contains(target) || target.closest(controls)) return;
    onClick?.(event);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (!interactive || event.target !== event.currentTarget) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.currentTarget.click();
  }

  return (
    <div
      role="row"
      tabIndex={interactive ? 0 : undefined}
      {...props}
      data-slot="table-row"
      data-list-key={listKey}
      data-selected={selected ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      aria-selected={selected || undefined}
      aria-disabled={disabled || undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={{ gridTemplateColumns: columns, ...style }}
      className={cn(
        'relative grid auto-cols-[minmax(0,1fr)] grid-flow-col',
        section === 'header' ? headerRow[variant] : [bodyRow, bodyRowVariant[variant]],
        interactive && 'cursor-pointer',
        className,
      )}
    >
      {children}
    </div>
  );
}

const headerRow = {
  tiled: 'min-h-11',
  simple: 'min-h-10 rounded-[16px] bg-table-header',
};

const bodyRow = [
  'rounded-[6px] outline-hidden motion-tile',
  'not-data-disabled:hover:bg-row-hover',
  'data-selected:bg-row-selected data-selected:not-data-disabled:hover:bg-row-selected-hover',
  'data-disabled:opacity-45',
  // Above its neighbours, or their background covers the ring.
  'focus-visible:z-10 focus-visible:shadow-focus-accent',
];

const bodyRowVariant = {
  tiled: 'min-h-17 bg-row first:rounded-t-[20px] last:rounded-b-[20px]',
  // A line between rows, 2px away from each.
  simple:
    'min-h-12 not-first:before:absolute not-first:before:inset-x-0 not-first:before:-top-[3px] not-first:before:h-px not-first:before:bg-table-line',
};
