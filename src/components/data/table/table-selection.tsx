'use client';

import { useCallback, useContext, useLayoutEffect, useState, type ReactNode } from 'react';

import { TableContext } from './table-context';
import { useControlledState } from './use-controlled-state';

/** What the table hands to `renderCheckbox`. */
export interface TableCheckboxProps {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
  'aria-label': string;
}

export interface TableSelection {
  selected: ReadonlySet<string>;
  setSelected: (keys: string[]) => void;
  /** The rows on screen, and whether each is disabled. */
  rows: ReadonlyMap<string, boolean>;
  register: (key: string, disabled: boolean) => () => void;
  renderCheckbox: ((props: TableCheckboxProps) => ReactNode) | undefined;
}

export interface TableSelectionProps {
  /**
   * Draws a checkbox. Passing it adds the check column, with "select all" in the
   * header. Rows join in by having a `value`.
   */
  renderCheckbox?: (props: TableCheckboxProps) => ReactNode;
  selectedKeys?: string[];
  defaultSelectedKeys?: string[];
  onSelectedKeysChange?: (keys: string[]) => void;
}

export function useTableSelection({
  renderCheckbox,
  selectedKeys,
  defaultSelectedKeys,
  onSelectedKeysChange,
}: TableSelectionProps): TableSelection {
  const [initial] = useState(() => defaultSelectedKeys ?? []);
  const [keys, setSelected] = useControlledState(selectedKeys, initial, onSelectedKeysChange);
  const [rows, setRows] = useState<ReadonlyMap<string, boolean>>(new Map());

  const register = useCallback((key: string, disabled: boolean) => {
    setRows((current) => new Map(current).set(key, disabled));
    return () =>
      setRows((current) => {
        const next = new Map(current);
        next.delete(key);
        return next;
      });
  }, []);

  return { selected: new Set(keys), setSelected, rows, register, renderCheckbox };
}

/** Puts a body row on the list "select all" works through. */
export function useSelectableRow(value: string | undefined, disabled: boolean) {
  const { selection } = useContext(TableContext);
  const register = selection?.register;
  useLayoutEffect(() => {
    if (value !== undefined) return register?.(value, disabled);
  }, [register, value, disabled]);
}

export function SelectAllCheckbox() {
  const { selection, status } = useContext(TableContext);
  if (!selection?.renderCheckbox) return null;
  const { selected, setSelected, rows, renderCheckbox } = selection;
  const enabled = [...rows].filter(([, disabled]) => !disabled).map(([key]) => key);
  const count = enabled.filter((key) => selected.has(key)).length;
  const checked = count > 0 && count === enabled.length;

  return renderCheckbox({
    checked,
    indeterminate: count > 0 && !checked,
    disabled: enabled.length === 0 || status !== 'rows',
    // Rows selected elsewhere, on another page, stay selected.
    onCheckedChange: (next) =>
      setSelected(
        next
          ? [...new Set([...selected, ...enabled])]
          : [...selected].filter((key) => !enabled.includes(key)),
      ),
    'aria-label': 'Select all rows',
  });
}

export function RowCheckbox({
  value,
  label,
  disabled,
}: {
  value: string;
  label: string;
  disabled: boolean;
}) {
  const { selection } = useContext(TableContext);
  if (!selection?.renderCheckbox) return null;
  const { selected, setSelected, renderCheckbox } = selection;

  return renderCheckbox({
    checked: selected.has(value),
    indeterminate: false,
    disabled,
    onCheckedChange: (next) =>
      setSelected(next ? [...selected, value] : [...selected].filter((key) => key !== value)),
    'aria-label': `Select ${label}`,
  });
}
