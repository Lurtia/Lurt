'use client';

import {
  Children,
  useContext,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../internal/cross-fade';
import { useListExiting, useListKey } from '../internal/list-motion';
import { StackedRowContext, TableContext, TableSectionContext } from './table-context';
import { RowCheckbox, SelectAllCheckbox, useSelectableRow } from './table-selection';

// Clicks on these are theirs, not the row's.
const controls = [
  'a, button, input, label, select, textarea, summary, [contenteditable="true"]',
  '[role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"]',
  '[role="combobox"], [role="slider"], [role="tab"], [role^="menuitem"]',
].join(', ');

export interface TableRowProps extends ComponentProps<'div'> {
  /** The row's key in `selectedKeys`. */
  value?: string;
  /** Names the row in its checkbox: "Select Anna Kowalska". @default value */
  label?: string;
  /** What to put in the check column instead of the checkbox. */
  check?: ReactNode;
  /** Set it yourself for a selection without the table's checkboxes. */
  selected?: boolean;
  /** Fades the row, disables its checkbox and ignores `onClick`. @default false */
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
  const { variant, density, columns, selection, selectionColumnLabel } =
    useContext(TableContext);
  const section = useContext(TableSectionContext);
  const listKey = useListKey();
  const interactive = Boolean(onClick) && !disabled && section === 'body';
  // A row on its way out is no longer one "select all" works through.
  const exiting = useListExiting();
  useSelectableRow(section === 'body' && !exiting ? value : undefined, disabled);
  const selected =
    selectedProp ?? (value !== undefined && Boolean(selection?.selected.has(value)));
  const stacked = useContext(StackedRowContext);
  const checkColumn = !stacked && Boolean(selection?.renderCheckbox);
  // Columns are not squeezed until words come apart: past this the table scrolls.
  const cells = Children.toArray(children).length;
  const minWidth =
    cells > 1 ? `calc(${cells} * ${columnFloor} + var(--table-check-width, 0px))` : undefined;

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (disabled) return;
    const row = event.currentTarget;
    const target = event.target as Element;
    // Portalled menus bubble through React but are not inside the row.
    if (!row.contains(target)) return;
    const control = target.closest(controls);
    if (control && control !== row && row.contains(control)) return;
    onClick?.(event);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(event);
    if (!interactive || event.defaultPrevented || event.target !== event.currentTarget) return;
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
      aria-selected={selected || props['aria-selected']}
      aria-disabled={disabled || props['aria-disabled']}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={{
        gridTemplateColumns: checkColumn
          ? `var(--table-check-width) ${columns ?? ''}`.trim()
          : columns,
        minWidth,
        ...style,
      }}
      className={cn(
        'relative grid auto-cols-[minmax(0,1fr)] grid-flow-col',
        section === 'header'
          ? headerRow[variant]
          : [bodyRow, bodyRowVariant[variant], bodyRowHeight[variant][density]],
        interactive && 'cursor-pointer',
        className,
      )}
    >
      {checkColumn ? (
        <div
          role={section === 'header' ? 'columnheader' : 'cell'}
          data-table-check
          // Cut off at its sides while the column opens and closes.
          className="flex min-w-0 items-center [clip-path:inset(-6px_0)]"
        >
          <div className="w-14 shrink-0 px-4 opacity-(--table-check-opacity)">
          {/* The checkbox names its column; what stands in for it does not. */}
          {section === 'header' && check !== undefined ? (
            <span className="sr-only">{selectionColumnLabel}</span>
          ) : null}
          {/* A spinner or a skeleton given as `check` fades in and out. */}
          <CrossFade inline id={check === undefined ? 'checkbox' : 'check'}>
            {check !== undefined ? (
              check
            ) : section === 'header' ? (
              <SelectAllCheckbox />
            ) : value !== undefined ? (
              <RowCheckbox value={value} label={label ?? value} disabled={disabled} />
            ) : null}
          </CrossFade>
          </div>
        </div>
      ) : null}
      {children}
    </div>
  );
}

/** The least a column gets, on average: enough for a word or a badge. */
const columnFloor = '8rem';

const headerRow = {
  tiled: 'min-h-11',
  simple: 'min-h-10 rounded-[16px] bg-table-header',
};

const bodyRowHeight = {
  tiled: { default: 'min-h-17', compact: 'min-h-12' },
  simple: { default: 'min-h-12', compact: 'min-h-10' },
};

const bodyRow = [
  'rounded-[6px] outline-hidden motion-row',
  'not-data-disabled:hover:bg-row-hover',
  'data-selected:bg-row-selected data-selected:not-data-disabled:hover:bg-row-selected-hover',
  // Muted text is too faint on the darker blue of a selected row under the pointer.
  'table-row-contrast',
  'data-disabled:opacity-45',
  // Above its neighbours, or their background covers the ring.
  'focus-visible:z-10 focus-visible:shadow-focus-accent',
  // Forced colours drop fills and shadows: selection is a ring inside the row,
  // which fades as the fill does, and focus a ring around it.
  // The ring is out of the flow in any colours: in it, it takes a column.
  'after:pointer-events-none after:absolute after:inset-[3px]',
  'forced-colors:after:rounded-[inherit] forced-colors:after:border-2 forced-colors:after:border-[Highlight]',
  'after:motion-tile forced-colors:after:opacity-0 forced-colors:data-selected:after:opacity-100',
  'forced-colors:focus-visible:[outline:2px_solid_Highlight] forced-colors:focus-visible:[outline-offset:0px]',
];

const bodyRowVariant = {
  tiled: [
    'bg-row first:rounded-t-[20px] last:rounded-b-[20px]',
    // The tile's edge, where its fill is dropped.
    'forced-colors:[outline:1px_solid_CanvasText] forced-colors:[outline-offset:-1px]',
  ],
  simple: [
    'forced-colors:[outline:none]',
    // A line between rows, 2px away from each. The first row has one too, out of
    // sight, so that a row becoming first fades its line.
    'before:absolute before:inset-x-0 before:-top-[3px] before:h-px before:bg-table-line first:before:opacity-0',
    'forced-colors:before:bg-[CanvasText]',
    // The lines above and below the hovered row fade out.
    'before:motion-tile not-data-disabled:hover:before:opacity-0',
    '[@media(hover:hover)]:[[data-slot=table-row]:not([data-disabled]):hover+&]:before:opacity-0',
    // So does the line under a first row that is leaving.
    '[[data-slot=table-row][data-exiting]:first-child+&]:before:opacity-0',
  ],
};
