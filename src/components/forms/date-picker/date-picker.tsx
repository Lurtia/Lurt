'use client';

import { useState, type Ref } from 'react';

import { cn } from '../../../lib/cn';
import { useLocale } from '../../../lib/use-locale';
import { useFormReset } from '../select/use-form-reset';
import { CalendarView } from './calendar-view';
import { DateField } from './date-field';
import { dayParts, fromDay, isoDay, monthOf, toDay } from './dates';
import { dateFormat } from './format';
import { withDefaults } from './labels';
import type { DatePickerOptions } from './picker-options';
import { useDateDraft } from './use-date-draft';
import { useShownMonth } from './use-shown-month';
import { useToday } from './use-today';

/**
 * Besides these, takes every prop of a `TextField` but those for its type and
 * icons, and they go on the input. Give it a `label`, or an `aria-label` where
 * there is no room for one.
 */
export interface DatePickerProps extends DatePickerOptions {
  value?: Date | null;
  /** The date at first, and after a form reset. @default null */
  defaultValue?: Date | null;
  /**
   * Called with the date picked in the calendar or typed, and `null` when the
   * field is emptied or left with text that is no date.
   */
  onValueChange?: (value: Date | null) => void;
  /** @default 'Select a date' */
  placeholder?: string;
  /** The input. */
  ref?: Ref<HTMLInputElement>;
}

/**
 * A text field for a date with a calendar in a popup. A `name` submits the date
 * as `2026-12-31`, which is also what a `Form` and the `validate` of a `Field`
 * get, or `''` for none; `required`, text that is no date and a date out of reach
 * all stop a form.
 */
export function DatePicker({
  value,
  defaultValue = null,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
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
  formatOptions,
  popupClassName,
  placeholder = 'Select a date',
  ref,
  ...props
}: DatePickerProps) {
  const labels = withDefaults(ownLabels);
  const used = useLocale(locale);
  const format = dateFormat(used, formatOptions);
  const today = useToday(todayDate);
  const min = toDay(minDate);
  const max = toDay(maxDate);
  const isDisabledDay = isDateDisabled && ((day: number) => isDateDisabled(fromDay(day)));
  const available = (day: number) =>
    !(min !== null && day < min) && !(max !== null && day > max) && !isDisabledDay?.(day);

  const [own, setOwn] = useState(() => toDay(defaultValue));
  const day = value === undefined ? own : toDay(value);
  const draft = useDateDraft({
    valueKey: String(day),
    emptyKey: String(null),
    formatted: day === null ? '' : format.format(day),
    parse: (text) => format.parse(text, today!),
    refusal: (typed) => (available(typed) ? null : 'unavailable'),
    yearOf: (typed) => dayParts(typed).year,
  });
  // What is typed is validated as what it will be once the field is left.
  const next = draft.next === undefined ? day : draft.next;
  // What the calendar marks: what is typed goes before the value.
  const marked = draft.shown ?? day;

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const changeOpen = (next: boolean) => {
    if (next === open) return;
    setOwnOpen(next);
    onOpenChange?.(next);
  };

  const [shownMonth, setMonth, moveMonth] = useShownMonth({
    month,
    defaultMonth,
    onMonthChange,
    start: marked,
    end: marked,
    today,
    min,
    max,
  });
  // It opens on the month of the date, wherever it was left.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open && marked !== null) moveMonth(monthOf(marked));
  }

  const change = (next: number | null) => {
    if (next === day) return;
    setOwn(next);
    onValueChange?.(next === null ? null : fromDay(next));
  };

  const resetRef = useFormReset(ref, () => {
    draft.clear();
    setOwn(toDay(defaultValue));
    const initial = toDay(defaultMonth);
    moveMonth(initial === null ? null : monthOf(initial));
  });

  // A value of the parent's may be out of reach too.
  const wrong = draft.problem ?? (day !== null && !available(day) ? 'unavailable' : null);
  const message = (problem: typeof wrong) =>
    problem === 'invalid' ? labels.invalidDate : labels.unavailableDate;

  return (
    <DateField
      {...props}
      placeholder={placeholder}
      inputRef={resetRef}
      text={draft.text}
      onType={(text) => {
        const typed = draft.type(text);
        if (typed !== null) setMonth(monthOf(typed));
      }}
      onCommit={() => {
        const committed = draft.commit();
        if (committed) change(committed.value);
      }}
      validity={wrong ? message(wrong) : ''}
      problem={draft.left && draft.problem ? message(draft.problem) : undefined}
      submitted={[draft.problem || day === null ? '' : isoDay(day)]}
      value={next === null ? '' : isoDay(next)}
      committed={day}
      open={open}
      onOpenChange={changeOpen}
      triggerLabel={
        day === null ? labels.chooseDate : `${labels.changeDate}, ${format.format(day)}`
      }
      dialogLabel={labels.chooseDate}
      clearLabel={labels.clearDate}
      onClear={() => {
        draft.clear();
        change(null);
      }}
      popupClassName={cn('w-78 gap-0 rounded-xl p-4', popupClassName)}
      popup={
        <CalendarView
          range={false}
          start={marked}
          end={marked}
          onSelect={(picked) => {
            draft.clear();
            change(picked);
            moveMonth(monthOf(picked));
            changeOpen(false);
          }}
          month={shownMonth}
          onMonthChange={setMonth}
          today={today}
          min={min}
          max={max}
          isDisabledDay={isDisabledDay}
          weekStartsOn={weekStartsOn}
          format={dateFormat(used)}
          labels={labels}
          disabled={false}
          readOnly={false}
        />
      }
    />
  );
}
