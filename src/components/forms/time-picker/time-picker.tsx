'use client';

import { Field } from '@base-ui/react/field';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../../lib/cn';
import { FieldFrame } from '../field/field-frame';
import { fieldLabel } from '../field/field-styles';
import { useFieldValue } from '../field/use-field-value';
import { useFormReset } from '../select/use-form-reset';
import { defaultLabels, type TimeLabels } from './labels';
import { fromMinutes, outOfRange, toMinutes, type TimeLimits } from './time';
import { TimePanel, type TimeOptions } from './time-panel';
import { useTimeFormat, type TimeFormat } from './time-format';
import { useControlled } from './use-controlled';

/** What is wrong with a time, or an empty string. */
export function timeProblem(
  minutes: number | null,
  limits: TimeLimits,
  format: TimeFormat,
  labels: TimeLabels,
): string {
  if (minutes === null) return '';
  const side = outOfRange(minutes, limits);
  const low = toMinutes(limits.min);
  const high = toMinutes(limits.max);
  if (side) {
    if (low !== null && high !== null && low > high) {
      return labels.outside(format.time(low), format.time(high));
    }
    return side === 'under'
      ? labels.tooEarly(format.time(low!))
      : labels.tooLate(format.time(high!));
  }
  return limits.isTimeDisabled?.(fromMinutes(minutes)) ? labels.unavailable : '';
}

/**
 * Besides these, takes every prop of a `<div>`, and they go on the panel. Name
 * it with `label`, `aria-label` or `aria-labelledby`.
 */
export interface TimePickerProps
  extends
    Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'children' | 'className'>,
    TimeOptions {
  /** The time as "HH:mm" on a 24-hour clock, or `null` for none. */
  value?: string | null;
  /** The time it starts with, and goes back to when its form is reset. */
  defaultValue?: string | null;
  /** Called with the time picked, or `null` once it is cleared. */
  onValueChange?: (value: string | null) => void;
  /** Merged with the panel's classes. */
  className?: string;
  /**
   * `card` is the panel of the design; `plain` has no surface and fills its
   * place, for a card or a sheet of your own.
   * @default 'card'
   */
  variant?: 'card' | 'plain';
  /** Text above the panel, which also names it. */
  label?: ReactNode;
  /** Text below the panel. */
  helper?: ReactNode;
  /** Marks the panel invalid, as on a field. */
  error?: ReactNode;
  /** The name the time is submitted under, as "HH:mm". */
  name?: string;
  /** The id of a form elsewhere on the page. */
  form?: string;
  /** A time must be picked before the form is submitted. @default false */
  required?: boolean;
  /** Nothing can be picked, and no value is submitted. @default false */
  disabled?: boolean;
  /** The time is shown and can be read, not changed. @default false */
  readOnly?: boolean;
  /** The hidden input that takes part in the form. */
  inputRef?: Ref<HTMLInputElement>;
  /** `TimeSlot`s of your own, for type `slots`, in place of `slots`. */
  children?: ReactNode;
}

/**
 * A panel to pick a time of day on: drums to roll, boxes to type into, or slots.
 * For a field that opens it, use `TimeField`.
 */
export function TimePicker({
  value: controlled,
  defaultValue = null,
  onValueChange,
  className,
  variant = 'card',
  label,
  helper,
  error,
  name,
  form,
  required,
  disabled,
  inputRef,
  'aria-labelledby': labelledBy,
  ...props
}: TimePickerProps) {
  const [value, setValue, setOwn] = useControlled(controlled, defaultValue, onValueChange);
  const minutes = toMinutes(value);
  const [initial] = useState(defaultValue);
  const resetRef = useFormReset(inputRef, () => setOwn(initial));
  const input = useRef<HTMLInputElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const labelId = useId();

  const format = useTimeFormat(props.locale, props.hourCycle ?? 'h23');
  const problem = timeProblem(minutes, props, format, { ...defaultLabels, ...props.labels });
  useLayoutEffect(() => {
    input.current?.setCustomValidity(problem);
  }, [problem]);

  // Its input holds the value, but a pick on the panel is no blur of it: a Field
  // has to be told. After the validity, which it reads.
  useFieldValue(
    minutes === null ? '' : fromMinutes(minutes),
    () => (input.current?.matches(':disabled') ? undefined : input.current?.name),
    { control: input },
  );

  return (
    <FieldFrame
      className={cn(variant === 'card' ? 'w-fit max-w-full' : 'min-w-0')}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      {label ? (
        <Field.Label
          id={labelId}
          aria-disabled={disabled || undefined}
          className={cn(fieldLabel, disabled && 'text-disabled-text')}
        >
          {label}
        </Field.Label>
      ) : null}
      <TimePanel
        {...props}
        ref={(element) => {
          panel.current = element;
          const { ref } = props;
          if (typeof ref === 'function') return ref(element);
          if (ref) ref.current = element;
        }}
        aria-labelledby={labelledBy ?? (label ? labelId : undefined)}
        value={minutes}
        onChange={(next) => setValue(next === null ? null : fromMinutes(next))}
        disabled={disabled}
        variant={variant}
        className={cn(variant === 'plain' && 'w-full', className)}
      />
      {/* What the form sees. It is not for reading or for reaching. */}
      <Field.Control
        ref={(element: HTMLInputElement | null) => {
          input.current = element;
          resetRef(element);
        }}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        value={minutes === null ? '' : fromMinutes(minutes)}
        onChange={() => {}}
        tabIndex={-1}
        aria-hidden
        autoComplete="off"
        data-time-input=""
        className="pointer-events-none absolute size-px opacity-0"
        // Where the browser or a Form sends focus for a time that is missing.
        onFocus={() => {
          // The Tab stop of the panel; the hidden buttons of a wheel come before it.
          const stop = panel.current?.querySelector<HTMLElement>('[tabindex="0"]');
          (stop ?? panel.current?.querySelector<HTMLElement>('input, button'))?.focus();
        }}
      />
    </FieldFrame>
  );
}
