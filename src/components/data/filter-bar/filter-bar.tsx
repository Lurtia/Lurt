'use client';

import { Menu as BaseMenu } from '@base-ui/react/menu';
import { useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Button } from '../../forms/button/button';
import { CheckboxBox } from '../../forms/checkbox/checkbox-box';
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '../../overlays/menu/menu';
import { TagGroup, type TagGroupProps } from '../tag/tag-group';
import { FilterChip } from './filter-chip';

export interface FilterOption {
  value: string;
  label: string;
  /** How many rows it would leave, shown after the label. */
  count?: number;
  disabled?: boolean;
}

export interface FilterField {
  /** The key of the field in the values. */
  id: string;
  /** "Status". */
  label: string;
  options: readonly FilterOption[];
  /** Whether several options can be set at once. @default true */
  multiple?: boolean;
}

/** The options set, by field. A field with none is left out. */
export type FilterValues = Record<string, string[]>;

export interface FilterBarProps extends Omit<TagGroupProps, 'children' | 'defaultValue' | 'role'> {
  fields: readonly FilterField[];
  /** The options that are set. */
  value?: FilterValues;
  /** The options set to begin with, when you do not control them. @default {} */
  defaultValue?: FilterValues;
  /**
   * Called with all the values when one changes. `field` is the one that did,
   * or nothing when all were cleared.
   */
  onValueChange?: (value: FilterValues, field?: string) => void;
  /** Keeps every filter as it is. */
  disabled?: boolean;
  /** The button that removes every filter. @default 'Clear all' */
  clearLabel?: ReactNode;
  /**
   * The name of the X of a chip, for translation.
   * @default (field) => `Remove ${field} filter`
   */
  removeLabel?: (field: string) => string;
  /**
   * What a chip says for the options set in it.
   * @default the first two labels and how many more: "Todo, Done +2"
   */
  formatValue?: (labels: string[], field: FilterField) => string;
}

const summary = (labels: string[]) =>
  labels.length > 2 ? `${labels.slice(0, 2).join(', ')} +${labels.length - 2}` : labels.join(', ');

const row =
  'group/option flex min-h-11 shrink-0 cursor-pointer select-none items-center gap-3 rounded-full ps-3 pe-3.5 py-2 text-body-md-medium text-text outline-hidden motion-state data-highlighted:not-data-disabled:bg-surface-hover data-disabled:cursor-not-allowed data-disabled:text-disabled-text forced-colors:data-disabled:text-[GrayText] forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2 forced-colors:data-highlighted:outline-[Highlight] forced-colors:data-highlighted:outline-solid';

const count = 'shrink-0 text-body-xs-medium text-text-muted';

function Filter({
  field,
  selected,
  onChange,
  disabled,
  removeLabel,
  formatValue,
}: {
  field: FilterField;
  selected: string[];
  onChange: (next: string[]) => void;
  disabled: boolean;
  removeLabel: (field: string) => string;
  formatValue: (labels: string[], field: FilterField) => string;
}) {
  const { label, options, multiple = true } = field;
  const known = new Set(options.map((option) => option.value));
  // In the order of the options, so it reads the same however it was picked.
  const labels = [
    ...options.filter((option) => selected.includes(option.value)).map((option) => option.label),
    ...selected.filter((value) => !known.has(value)),
  ];

  return (
    <Menu disabled={disabled}>
      <MenuTrigger
        render={
          <FilterChip
            label={label}
            value={labels.length > 0 ? formatValue(labels, field) : undefined}
            removeLabel={removeLabel(label)}
            onRemove={() => onChange([])}
          />
        }
        disabled={disabled}
      />
      <MenuContent className="w-70 rounded-xl p-3">
        <BaseMenu.Group className="flex shrink-0 flex-col gap-1">
          <BaseMenu.GroupLabel className="px-3 text-label-sm font-semibold text-text-muted">
            {label}
          </BaseMenu.GroupLabel>
          {multiple ? (
            options.map((option) => (
              <BaseMenu.CheckboxItem
                key={option.value}
                checked={selected.includes(option.value)}
                disabled={option.disabled}
                onCheckedChange={(checked) =>
                  onChange(
                    checked
                      ? [...selected, option.value]
                      : selected.filter((value) => value !== option.value),
                  )
                }
                label={option.label}
                className={row}
              >
                <CheckboxBox
                  size="md"
                  checked={selected.includes(option.value)}
                  disabled={option.disabled}
                />
                <span className="min-w-0 flex-1 wrap-anywhere">{option.label}</span>
                {option.count !== undefined && <span className={count}>{option.count}</span>}
              </BaseMenu.CheckboxItem>
            ))
          ) : (
            <MenuRadioGroup
              aria-label={label}
              value={selected[0] ?? null}
              onValueChange={(value) => onChange([value as string])}
            >
              {options.map((option) => (
                <MenuRadioItem
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  disabled={option.disabled}
                  shortcut={option.count}
                  closeOnClick
                  className="h-11 ps-3"
                >
                  {option.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          )}
        </BaseMenu.Group>
      </MenuContent>
    </Menu>
  );
}

/**
 * A row of filter chips, one for each field. A chip opens a menu of its options;
 * an active one says what is set and has an X. "Clear all" joins the row while
 * anything is set.
 */
export function FilterBar({
  className,
  fields,
  value,
  defaultValue = {},
  onValueChange,
  disabled = false,
  clearLabel = 'Clear all',
  removeLabel = (field) => `Remove ${field} filter`,
  formatValue = summary,
  ...props
}: FilterBarProps) {
  const [own, setOwn] = useState(defaultValue);
  const values = value ?? own;

  const commit = (next: FilterValues, field?: string) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next, field);
  };
  const set = (field: string, selected: string[]) => {
    const { [field]: _, ...rest } = values;
    commit(selected.length > 0 ? { ...rest, [field]: selected } : rest, field);
  };
  const any = fields.some((field) => values[field.id]?.length);

  return (
    <TagGroup aria-label="Filters" {...props} role="group" className={cn('gap-2', className)}>
      {fields.map((field) => (
        <Filter
          key={field.id}
          field={field}
          selected={values[field.id] ?? []}
          onChange={(selected) => set(field.id, selected)}
          disabled={disabled}
          removeLabel={removeLabel}
          formatValue={formatValue}
        />
      ))}
      {any && !disabled ? (
        <Button key="clear-all" variant="ghost" size="sm" onClick={() => commit({})}>
          {clearLabel}
        </Button>
      ) : null}
    </TagGroup>
  );
}
