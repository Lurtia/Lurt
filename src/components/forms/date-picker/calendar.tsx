'use client';

import { Field } from '@base-ui/react/field';
import {
  useCallback,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type InputHTMLAttributes,
  type KeyboardEvent,
} from 'react';

import { cn } from '../../../lib/cn';
import { useLocale } from '../../../lib/use-locale';
import { useFieldsetDisabled } from '../choice/use-fieldset-disabled';
import { FieldFrame } from '../field/field-frame';
import { InField } from '../field/in-field';
import { useFieldValue } from '../field/use-field-value';
import { useFormReset } from '../select/use-form-reset';
import { CalendarView } from './calendar-view';
import { fromDay, isoDay, monthOf, runsOver, toDay } from './dates';
import { dateFormat } from './format';
import { withDefaults } from './labels';
import { RangeFooter } from './range-footer';
import type { DatePickerLabels, DateRangeSelection, Weekday } from './types';
import { useShownMonth } from './use-shown-month';
import { useToday } from './use-today';

/** What the calendar of a single date and of a range share. */
export interface CalendarOptions {
  /** Any day of the month shown. */
  month?: Date;
  /** The month shown at first; without it, that of the value, or of today. */
  defaultMonth?: Date;
  /** Called with the first day of the month the calendar goes to. */
  onMonthChange?: (month: Date) => void;
  /** The first day that can be picked. */
  min?: Date;
  /** The last day that can be picked. */
  max?: Date;
  /**
   * Refuses single days, such as weekends. They stay readable and in reach of
   * the keys, and a range cannot run over one.
   */
  isDateDisabled?: (date: Date) => boolean;
  /** The first day of a week: 0 for Sunday to 6 for Saturday. @default 1 */
  weekStartsOn?: Weekday;
  /**
   * A BCP 47 tag, for names, digits and typed dates. A server does not know the
   * visitor's, so without one it writes `en-US` until the page has hydrated.
   * @default the visitor's
   */
  locale?: string;
  /** Replaces the built-in words, for translation. */
  labels?: Partial<DatePickerLabels>;
  /**
   * The day ringed as today. A server does not know it, so without it the ring
   * comes after hydration, and so does the month if nothing else tells it.
   * @default the current date
   */
  today?: Date;
}

/** Besides these, takes every prop of a `<div>`, which is the panel. */
export interface CalendarBaseProps
  extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'children'>, CalendarOptions {
  /** Picks nothing. */
  disabled?: boolean;
  /** Shows the value and lets the months be looked through, but picks nothing. */
  readOnly?: boolean;
  /** Submits the value with a form, as `2026-12-31`; a range as two entries. */
  name?: string;
  /** The id of the form, where the calendar is not inside it. */
  form?: string;
}

export interface SingleCalendarProps extends CalendarBaseProps {
  /** @default 'single' */
  mode?: 'single';
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (value: Date) => void;
  confirm?: never;
  onCancel?: never;
  allowUnavailableInRange?: never;
}

export interface RangeCalendarProps extends CalendarBaseProps {
  mode: 'range';
  value?: DateRangeSelection | null;
  defaultValue?: DateRangeSelection | null;
  /**
   * Called with the first day, `end` still `null`, and again with both, and with
   * `null` when Escape drops the first day. With `confirm` it is called only by
   * Apply, with both.
   */
  onValueChange?: (value: DateRangeSelection | null) => void;
  /** Adds the footer: the count of days, Cancel and Apply. @default false */
  confirm?: boolean;
  /** Called by Cancel, after the calendar has gone back to the value. */
  onCancel?: () => void;
  /**
   * Lets a range run over days that `isDateDisabled` refuses, such as a stay
   * across a weekend nobody can arrive on. Without it, a day picked beyond one
   * starts a new range there.
   * @default false
   */
  allowUnavailableInRange?: boolean;
}

export type CalendarProps = SingleCalendarProps | RangeCalendarProps;

interface Days {
  start: number | null;
  end: number | null;
}

const nothing: Days = { start: null, end: null };

function daysOf(value: Date | DateRangeSelection | null | undefined, range: boolean): Days {
  if (!value) return nothing;
  if (!range) {
    const day = toDay(value as Date);
    return { start: day, end: day };
  }
  const { start, end } = value as DateRangeSelection;
  const first = toDay(start);
  const last = toDay(end);
  if (first === null) return nothing;
  return last !== null && last < first ? { start: last, end: first } : { start: first, end: last };
}

/**
 * A month to pick a date or a range of dates from, following the grid of the
 * APG date picker: arrows move by day and week, Home and End to the ends of the
 * week, Page Up and Down by month and with Shift by year, Enter or Space picks.
 * A `name` submits the date as `2026-12-31`, or two of them for a range, which a
 * `Form` and the `validate` of a `Field` get as `{ start, end }`; `''` for none.
 */
export function Calendar({
  className,
  mode = 'single',
  value,
  defaultValue,
  onValueChange,
  confirm = false,
  onCancel,
  allowUnavailableInRange = false,
  month,
  defaultMonth,
  onMonthChange,
  min: minDate,
  max: maxDate,
  isDateDisabled,
  weekStartsOn = 1,
  locale,
  labels: ownLabels,
  today: todayDate,
  disabled: disabledProp = false,
  readOnly = false,
  name,
  form,
  onKeyDown,
  ...props
}: CalendarProps) {
  const field = useContext(InField);
  const panel = useRef<HTMLDivElement | null>(null);
  // The days are no form controls, which a <fieldset> would disable by itself.
  const inFieldset = useFieldsetDisabled(panel);
  const disabled = disabledProp || inFieldset || (field?.disabled ?? false);
  const range = mode === 'range';
  const labels = withDefaults(ownLabels);
  const used = useLocale(locale);
  const today = useToday(todayDate);
  const min = toDay(minDate);
  const max = toDay(maxDate);
  const isDisabledDay = isDateDisabled && ((day: number) => isDateDisabled(fromDay(day)));
  /** Whether a range may not run from one day to the other. */
  const blocked =
    range && !allowUnavailableInRange
      ? (from: number, to: number) => runsOver(from, to, isDisabledDay)
      : undefined;

  const [own, setOwn] = useState(() => daysOf(defaultValue, range));
  const committed = value === undefined ? own : daysOf(value, range);
  // A range on its way: a first day alone, or what Apply has not taken yet.
  const [draft, setDraft] = useState<(Days & { of: string }) | null>(null);
  const key = `${committed.start}/${committed.end}`;
  if (draft && draft.of !== key) setDraft(null);
  const shown = draft?.of === key ? draft : committed;

  const [shownMonth, setMonth, moveMonth] = useShownMonth({
    month,
    defaultMonth,
    onMonthChange,
    start: shown.start,
    end: shown.end,
    today,
    min,
    max,
  });

  const emit = (next: Days) => {
    setOwn(next);
    if (!range) (onValueChange as ((value: Date) => void) | undefined)?.(fromDay(next.start!));
    else {
      (onValueChange as ((value: DateRangeSelection | null) => void) | undefined)?.(
        next.start === null
          ? null
          : { start: fromDay(next.start), end: next.end === null ? null : fromDay(next.end) },
      );
    }
  };

  const select = (day: number) => {
    // It stays on the month it was picked from.
    moveMonth(monthOf(day));
    if (!range) return emit({ start: day, end: day });
    const next =
      shown.start === null || shown.end !== null || blocked?.(shown.start, day)
        ? { start: day, end: null }
        : { start: Math.min(shown.start, day), end: Math.max(shown.start, day) };
    if (confirm) return setDraft({ ...next, of: key });
    // The first day alone is emitted too, and is the value until the second.
    emit(next);
  };
  /** The input a Field marks invalid. */
  const judged = useRef<HTMLInputElement>(null);
  const resetRef = useFormReset(judged, () => {
    setOwn(daysOf(defaultValue, range));
    setDraft(null);
    const day = toDay(defaultMonth);
    moveMonth(day === null ? null : monthOf(day));
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    // Escape drops the first day of a range; a dialog around stays open.
    if (event.defaultPrevented || event.key !== 'Escape') return;
    if (!range || shown.start === null || (!draft && shown.end !== null)) return;
    // With `confirm` only Apply speaks: a lone first day that came as the value stays.
    if (!draft && confirm) return;
    event.preventDefault();
    event.stopPropagation();
    if (draft) setDraft(null);
    else emit(nothing);
  };

  // What Apply has not taken is not submitted.
  const { start, end } = committed;
  const submitted =
    start === null || end === null ? [''] : range ? [isoDay(start), isoDay(end)] : [isoDay(start)];
  const entry = useRef<HTMLInputElement>(null);
  useFieldValue(
    start === null || end === null
      ? ''
      : range
        ? { start: isoDay(start), end: isoDay(end) }
        : isoDay(start),
    () => (entry.current?.matches(':disabled') ? undefined : entry.current?.name),
    { control: judged },
  );
  const forwarded = props.ref;
  const setPanel = useCallback(
    (element: HTMLDivElement | null) => {
      panel.current = element;
      if (typeof forwarded === 'function') return forwarded(element);
      if (forwarded) forwarded.current = element;
    },
    [forwarded],
  );

  return (
    <div
      {...props}
      ref={setPanel}
      className={cn(
        'flex w-78 max-w-full flex-col gap-3 rounded-xl bg-surface-raised p-4 text-text',
        // A transparent outline: the edge of the panel in forced colours.
        'shadow-soft-5 outline-hidden',
        className,
      )}
      onKeyDown={handleKeyDown}
    >
      <CalendarView
        range={range}
        start={shown.start}
        end={range ? shown.end : shown.start}
        onSelect={select}
        month={shownMonth}
        onMonthChange={setMonth}
        today={today}
        min={min}
        max={max}
        isDisabledDay={isDisabledDay}
        blocked={blocked}
        weekStartsOn={weekStartsOn}
        format={dateFormat(used)}
        labels={labels}
        disabled={disabled}
        readOnly={readOnly}
      />
      {range && confirm ? (
        <RangeFooter
          start={shown.start}
          end={shown.end}
          labels={labels}
          disabled={disabled || readOnly}
          blocked={
            shown.start !== null &&
            shown.end !== null &&
            Boolean(blocked?.(shown.start, shown.end))
          }
          onCancel={() => {
            setDraft(null);
            onCancel?.();
          }}
          onApply={() => {
            emit(shown);
            setDraft(null);
          }}
        />
      ) : null}
      {/* What a form and a Field see. Its own field is for where there is none:
          it says what a Form reports. It takes no room of its own. */}
      {name || field ? (
        <FieldFrame className="-mt-3" disabled={disabled}>
          <Field.Control
            ref={resetRef}
            name={name}
            form={form}
            disabled={disabled}
            // One text for both days, so that a change of either is one.
            value={submitted.join('/')}
            onChange={() => {}}
            tabIndex={-1}
            aria-hidden
            autoComplete="off"
            className="pointer-events-none absolute size-px opacity-0"
            // Where the label of a Field or a Form sends focus.
            onFocus={() =>
              panel.current
                ?.querySelector<HTMLElement>("[data-state='current'] [tabindex='0']")
                ?.focus()
            }
            // Under the name Base UI gives, which may be that of a Field.
            render={(given) => {
              const { name: fieldName, ...rest } = given as InputHTMLAttributes<HTMLInputElement>;
              return (
                <>
                  <input {...rest} />
                  {fieldName
                    ? submitted.map((text, index) => (
                        <input
                          key={index}
                          ref={index === 0 ? entry : undefined}
                          type="hidden"
                          name={fieldName}
                          form={form}
                          disabled={rest.disabled}
                          value={text}
                        />
                      ))
                    : null}
                </>
              );
            }}
          />
        </FieldFrame>
      ) : null}
    </div>
  );
}
