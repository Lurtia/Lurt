'use client';

import {
  useContext,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../internal/cross-fade';
import { useListKey } from '../internal/list-motion';
import { StackedRowContext, TableContext, TableSectionContext } from './table-context';
import { RowCheckbox, SelectAllCheckbox, useSelectableRow } from './table-selection';

// Clicks on these are theirs, not the row's.
const controls = 'a, button, input, label, select, textarea, [role="checkbox"], [role="menuitem"]';

export interface TableRowProps extends ComponentProps<'div'> {
  /** The row's key in `selectedKeys`. */
  value?: string;
  /** Names the row in its checkbox: "Select Anna Kowalska". @default value */
  label?: string;
  /** What to put in the check column instead of the checkbox. */
  check?: ReactNode;
  /** Set it yourself for a selection without the table's checkboxes. */
  selected?: boolean;
  disabled?: boolean;
}

/** A row with `onClick` can be focused and pressed with Enter or Space. */
export function TableRow({
  className,
  value,
  label,
  check,
  selected: selectedProp,
  disabled = false,
  onClick,
  onKeyDown,
  style,
  children,
  ...props
}: TableRowProps) {
  const { variant, columns, selection } = useContext(TableContext);
  const section = useContext(TableSectionContext);
  const listKey = useListKey();
  const interactive = Boolean(onClick) && !disabled && section === 'body';
  useSelectableRow(section === 'body' ? value : undefined, disabled);
  const selected =
    selectedProp ?? (value !== undefined && Boolean(selection?.selected.has(value)));
  const stacked = useContext(StackedRowContext);
  const checkColumn = !stacked && Boolean(selection?.renderCheckbox);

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
      style={{
        gridTemplateColumns: checkColumn ? `3.5rem ${columns ?? ''}`.trim() : columns,
        ...style,
      }}
      className={cn(
        'relative grid auto-cols-[minmax(0,1fr)] grid-flow-col',
        section === 'header' ? headerRow[variant] : [bodyRow, bodyRowVariant[variant]],
        interactive && 'cursor-pointer',
        className,
      )}
    >
      {checkColumn ? (
        <div role={section === 'header' ? 'columnheader' : 'cell'} className="flex items-center px-4">
          {section === 'header' ? (
            // A skeleton given as `check` while loading fades in and out.
            <CrossFade inline id={check === undefined ? 'checkbox' : 'check'}>
              {check === undefined ? <SelectAllCheckbox /> : check}
            </CrossFade>
          ) : check !== undefined ? (
            check
          ) : value !== undefined ? (
            <RowCheckbox value={value} label={label ?? value} disabled={disabled} />
          ) : null}
        </div>
      ) : null}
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
  // Muted text is too faint on the darker blue of a selected row under the pointer.
  'table-row-contrast',
  'data-disabled:opacity-45',
  // Above its neighbours, or their background covers the ring.
  'focus-visible:z-10 focus-visible:shadow-focus-accent',
];

const bodyRowVariant = {
  tiled: 'min-h-17 bg-row first:rounded-t-[20px] last:rounded-b-[20px]',
  simple: [
    'min-h-12',
    // A line between rows, 2px away from each.
    'not-first:before:absolute not-first:before:inset-x-0 not-first:before:-top-[3px] not-first:before:h-px not-first:before:bg-table-line',
    // The lines above and below the hovered row fade out. Every `before:` here
    // needs `not-first:`, or the first row gets an empty box in its grid.
    'not-first:before:motion-tile not-first:not-data-disabled:hover:before:opacity-0',
    '[@media(hover:hover)]:[[data-slot=table-row]:not([data-disabled]):hover+&]:before:opacity-0',
  ],
};
