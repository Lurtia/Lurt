'use client';

import {
  useCallback,
  useContext,
  useLayoutEffect,
  useReducer,
  useState,
  type ReactNode,
} from 'react';

import { TableContext } from './table-context';
import { useControlledState } from './use-controlled-state';

/** What the table hands to `renderCheckbox`. Spread it on a `Checkbox`. */
export interface TableCheckboxProps {
  checked: boolean;
  /** "Select all" when only some rows are selected. */
  indeterminate: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** The checkbox's name: `selectAllLabel` or `selectRowLabel`. */
  'aria-label': string;
}

export interface TableSelection {
  selected: ReadonlySet<string>;
  setSelected: (keys: string[]) => void;
  /** What "select all" works through. */
  selectable: readonly string[];
  register: (key: string, disabled: boolean) => () => void;
  renderCheckbox: ((props: TableCheckboxProps) => ReactNode) | undefined;
  selectAllLabel: string;
  selectRowLabel: (label: string) => string;
}

export interface TableSelectionProps {
  /**
   * Draws a checkbox. Passing it adds the check column, with "select all" in the
   * header. Rows join in by having a `value`.
   */
  renderCheckbox?: (props: TableCheckboxProps) => ReactNode;
  /** The selected rows, by their `value`. */
  selectedKeys?: string[];
  /** The rows selected at first, when `selectedKeys` is not given. @default [] */
  defaultSelectedKeys?: string[];
  /**
   * The `value` of every row "select all" works through, for a table that does
   * not draw all of its rows, as in a `VirtualList`. Leave out the disabled
   * ones. Without it, "select all" works through the rows that are drawn.
   */
  allKeys?: readonly string[];
  /** A checkbox changed. Keys of rows that are not on screen are kept. */
  onSelectedKeysChange?: (keys: string[]) => void;
  /** Names the checkbox in the header. @default 'Select all rows' */
  selectAllLabel?: string;
  /** Names a row's checkbox, given the row's `label`. @default "Select Anna Kowalska" */
  selectRowLabel?: (label: string) => string;
}

export function useTableSelection({
  renderCheckbox,
  selectedKeys,
  defaultSelectedKeys,
  allKeys,
  onSelectedKeysChange,
  selectAllLabel = 'Select all rows',
  selectRowLabel = (label) => `Select ${label}`,
}: TableSelectionProps): TableSelection {
  const [initial] = useState(() => defaultSelectedKeys ?? []);
  const [keys, setSelected] = useControlledState(selectedKeys, initial, onSelectedKeysChange);
  // Changed in place, and rendered once for all the rows of a commit: a new map
  // for each of them would take the square of their number.
  const [rows] = useState(() => new Map<string, boolean>());
  const [, rowsChanged] = useReducer((count: number) => count + 1, 0);

  const register = useCallback(
    (key: string, disabled: boolean) => {
      rows.set(key, disabled);
      rowsChanged();
      return () => {
        rows.delete(key);
        rowsChanged();
      };
    },
    [rows],
  );

  return {
    selected: new Set(keys),
    setSelected,
    selectable: allKeys ?? [...rows].filter(([, disabled]) => !disabled).map(([key]) => key),
    register,
    renderCheckbox,
    selectAllLabel,
    selectRowLabel,
  };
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
  const { selected, setSelected, selectable, renderCheckbox } = selection;
  const count = selectable.filter((key) => selected.has(key)).length;
  const checked = count > 0 && count === selectable.length;

  return renderCheckbox({
    checked,
    indeterminate: count > 0 && !checked,
    disabled: selectable.length === 0 || status !== 'rows',
    // Rows selected elsewhere, on another page, stay selected.
    onCheckedChange: (next) => {
      const all = new Set(selectable);
      setSelected(
        next ? [...new Set([...selected, ...all])] : [...selected].filter((key) => !all.has(key)),
      );
    },
    'aria-label': selection.selectAllLabel,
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
    'aria-label': selection.selectRowLabel(label),
  });
}
