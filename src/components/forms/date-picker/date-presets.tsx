'use client';

import { Field } from '@base-ui/react/field';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { useCallback, useContext, useRef, useState, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';
import { rowFocusRing } from '../../../lib/focus-ring';
import { useFieldsetDisabled } from '../choice/use-fieldset-disabled';
import { InField } from '../field/in-field';
import { fromDay, toDay } from './dates';
import { withDefaults } from './labels';
import { datePresets, type DatePreset } from './presets';
import type { DateRange, DateRangeSelection } from './types';
import { useToday } from './use-today';

/** Besides these, takes every prop of a `<div>`, which is the panel. */
export interface DatePresetsProps extends Omit<
  ComponentProps<'div'>,
  'defaultValue' | 'onChange' | 'children'
> {
  /** @default datePresets */
  presets?: readonly DatePreset[];
  /**
   * The range picked: the preset that stands for it is marked, and any other
   * range marks "Custom range".
   */
  value?: DateRange | DateRangeSelection | null;
  defaultValue?: DateRange | null;
  /** Called with the range of the preset that was picked, and its `id`. */
  onValueChange?: (value: DateRange, id: string) => void;
  /** Called when "Custom range" is picked, which changes no value. */
  onCustomRange?: () => void;
  /**
   * The last row, for a range of one's own. An empty string leaves it out.
   * @default 'Custom range'
   */
  customLabel?: string;
  /** The day the presets count from. @default the current date */
  today?: Date;
  disabled?: boolean;
  readOnly?: boolean;
}

// No preset can have it as an id.
const custom = '\u0000custom';

const row = [
  'relative flex min-h-10 w-full cursor-pointer items-center rounded-[20px] px-3.5 py-2 text-start touch-target',
  'text-body-md text-text select-none motion-state',
  ...rowFocusRing,
  'not-data-checked:not-data-disabled:hover:bg-surface-hover',
  'data-checked:bg-accent data-checked:text-body-md-medium data-checked:text-on-accent',
  'data-checked:not-data-disabled:hover:bg-accent-hover',
  'data-disabled:cursor-default data-disabled:text-disabled-text',
  'data-checked:data-disabled:bg-disabled-bg',
  'forced-colors:data-checked:forced-color-adjust-none forced-colors:data-checked:bg-[Highlight]',
  'forced-colors:data-checked:text-[HighlightText] forced-colors:data-disabled:text-[GrayText]',
];

/** The list of ready ranges next to a calendar (31): one of them is picked. */
export function DatePresets({
  className,
  presets = datePresets,
  value,
  defaultValue = null,
  onValueChange,
  onCustomRange,
  customLabel = withDefaults(undefined).customRange,
  today: todayDate,
  disabled: disabledProp = false,
  readOnly = false,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  ref,
  ...props
}: DatePresetsProps) {
  const inField = useContext(InField) !== null;
  const today = useToday(todayDate);
  const group = useRef<HTMLDivElement | null>(null);
  const setGroup = useCallback(
    (element: HTMLDivElement | null) => {
      group.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
    },
    [ref],
  );
  // The rows are no form controls, which a <fieldset> would disable by itself.
  const disabled = useFieldsetDisabled(group) || disabledProp;
  const [own, setOwn] = useState<DateRange | DateRangeSelection | null>(defaultValue);
  const range = value === undefined ? own : value;
  const start = toDay(range?.start);
  const end = toDay(range?.end);
  const key = `${start}/${end}`;
  // "Custom range" was asked for by name, until the range changes.
  const [asked, setAsked] = useState<string | null>(null);
  if (asked !== null && asked !== key) setAsked(null);

  const rangeOf = (preset: DatePreset) => preset.range(fromDay(today!));
  const matching =
    today === null || start === null || end === null
      ? undefined
      : presets.find((preset) => {
          const found = rangeOf(preset);
          return toDay(found.start) === start && toDay(found.end) === end;
        });
  const picked = asked === key ? custom : (matching?.id ?? (start === null ? null : custom));

  return (
    <RadioGroup
      {...props}
      ref={setGroup}
      aria-label={labelledBy ? ariaLabel : (ariaLabel ?? withDefaults(undefined).presets)}
      aria-labelledby={labelledBy}
      value={picked}
      onValueChange={(next) => {
        if (next === custom) {
          setAsked(key);
          onCustomRange?.();
          return;
        }
        const preset = presets.find((other) => other.id === next);
        if (!preset || today === null) return;
        const found = rangeOf(preset);
        setAsked(null);
        setOwn(found);
        onValueChange?.(found, preset.id);
      }}
      disabled={disabled}
      readOnly={readOnly}
      className={cn(
        'flex w-50 max-w-full flex-col gap-1 rounded-[28px] bg-surface-raised p-2',
        // A transparent outline: the edge of the panel in forced colours.
        'shadow-soft-5 outline-hidden',
        className,
      )}
    >
      {[...presets, ...(customLabel ? [{ id: custom, label: customLabel }] : [])].map((preset) => {
        const radio = (
          <Radio.Root key={preset.id} value={preset.id} className={cn(row)}>
            {preset.label}
          </Radio.Root>
        );
        // In a Field each row needs a name of its own, or all of them would be
        // the one the field's label names.
        return inField ? (
          <Field.Item key={preset.id} className="contents">
            {radio}
          </Field.Item>
        ) : (
          radio
        );
      })}
    </RadioGroup>
  );
}
