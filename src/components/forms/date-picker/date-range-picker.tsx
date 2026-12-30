'use client';

import { useRef, useState, type Ref } from 'react';

import { cn } from '../../../lib/cn';
import { useLocale } from '../../../lib/use-locale';
import { useFormReset } from '../select/use-form-reset';
import { CalendarView } from './calendar-view';
import { DateField } from './date-field';
import { DatePresets } from './date-presets';
import { dayParts, fromDay, isoDay, monthOf, runsOver, toDay } from './dates';
import { dateFormat } from './format';
import { withDefaults } from './labels';
import type { DatePickerOptions } from './picker-options';
import type { DatePreset } from './presets';
import { RangeFooter } from './range-footer';
import type { DateRange } from './types';
import { useDateDraft } from './use-date-draft';
import { useShownMonth } from './use-shown-month';
import { useToday } from './use-today';

/**
 * Besides these, takes every prop of a `TextField` but those for its type and
 * icons, and they go on the input. Give it a `label`, or an `aria-label` where
 * there is no room for one.
 */
export interface DateRangePickerProps extends DatePickerOptions {
  value?: DateRange | null;
  /** The range at first, and after a form reset. @default null */
  defaultValue?: DateRange | null;
  /**
   * Called by Apply and with a range typed into the field, and with `null` when
   * the field is emptied or left with text that is no range.
   */
  onValueChange?: (value: DateRange | null) => void;
  /**
   * Ready ranges beside the calendar, such as `datePresets`. Those that reach a
   * day that cannot be picked are left out.
   */
  presets?: readonly DatePreset[];
  /**
   * Lets a range run over days that `isDateDisabled` refuses, such as a stay
   * across a weekend nobody can arrive on. Without it, a day picked beyond one
   * starts a new range, and such a range typed into the field is an error.
   * @default false
   */
  allowUnavailableInRange?: boolean;
  /** @default 'Select dates' */
  placeholder?: string;
  /** The input. */
  ref?: Ref<HTMLInputElement>;
}

type Days = [number, number] | null;

function daysOf(value: DateRange | null): Days {
  const start = toDay(value?.start);
  const end = toDay(value?.end);
  if (start === null || end === null) return null;
  return start > end ? [end, start] : [start, end];
}

const keyOf = (days: Days) => (days ? days.join('/') : 'none');

/**
 * A text field for a range of dates with a calendar in a popup. The calendar
 * changes the value only on Apply. A `name` submits two entries, the first and
 * the last day, as `2026-12-14`. A `Form` and the `validate` of a `Field` get
 * them as `{ start, end }`, or `''` for none.
 */
export function DateRangePicker({
  value,
  defaultValue = null,
  onValueChange,
  presets,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  month,
  defaultMonth,
  onMonthChange,
  min: minDate,
  max: maxDate,
  isDateDisabled,
  allowUnavailableInRange = false,
  weekStartsOn = 1,
  locale,
  labels: ownLabels,
  today: todayDate,
  formatOptions,
  popupClassName,
  placeholder = 'Select dates',
  ref,
  ...props
}: DateRangePickerProps) {
  const labels = withDefaults(ownLabels);
  const used = useLocale(locale);
  const format = dateFormat(used, formatOptions);
  const today = useToday(todayDate);
  const min = toDay(minDate);
  const max = toDay(maxDate);
  const isDisabledDay = isDateDisabled && ((day: number) => isDateDisabled(fromDay(day)));
  const available = (day: number) =>
    !(min !== null && day < min) && !(max !== null && day > max) && !isDisabledDay?.(day);
  /** Whether a range may not run from one day to the other. */
  const blocked = allowUnavailableInRange
    ? undefined
    : (from: number, to: number) => runsOver(from, to, isDisabledDay);
  const refusal = ([first, last]: [number, number]) =>
    !available(first) || !available(last)
      ? 'unavailable'
      : blocked?.(first, last)
        ? 'unavailableInRange'
        : null;

  const [own, setOwn] = useState(() => daysOf(defaultValue));
  const days = value === undefined ? own : daysOf(value);
  const key = keyOf(days);
  const draft = useDateDraft({
    valueKey: key,
    emptyKey: keyOf(null),
    formatted: days ? format.formatRange(...days) : '',
    parse: (text) => format.parseRange(text, today!),
    refusal,
    yearOf: (typed) => dayParts(typed[1]).year,
  });

  // What is typed is validated as what it will be once the field is left.
  const next = draft.next === undefined ? days : draft.next;

  // What the calendar has picked and Apply has not taken.
  const [picked, setPicked] = useState<{
    start: number;
    end: number | null;
    of: string;
  } | null>(null);
  if (picked && picked.of !== key) setPicked(null);
  const [start, end] = picked?.of === key ? [picked.start, picked.end] : (days ?? [null, null]);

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
    start,
    end,
    today,
    min,
    max,
  });
  // Each opening starts from the value, on its month.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setPicked(null);
      if (days) moveMonth(monthOf(days[0]));
    }
  }

  const change = (next: Days) => {
    if (keyOf(next) === key) return;
    setOwn(next);
    onValueChange?.(next && { start: fromDay(next[0]), end: fromDay(next[1]) });
  };

  const resetRef = useFormReset(ref, () => {
    draft.clear();
    setPicked(null);
    setOwn(daysOf(defaultValue));
    const initial = toDay(defaultMonth);
    moveMonth(initial === null ? null : monthOf(initial));
  });

  const panel = useRef<HTMLDivElement>(null);
  const offered =
    today === null
      ? presets
      : presets?.filter((preset) => {
          const found = daysOf(preset.range(fromDay(today)));
          return found && !refusal(found);
        });

  const wrong = draft.problem ?? (days ? refusal(days) : null);
  const message = (problem: NonNullable<typeof wrong>) =>
    problem === 'invalid'
      ? labels.invalidRange
      : problem === 'unavailable'
        ? labels.unavailableDate
        : labels.unavailableInRange;

  return (
    <DateField
      {...props}
      placeholder={placeholder}
      inputRef={resetRef}
      text={draft.text}
      onType={(text) => {
        const typed = draft.type(text);
        if (!typed) return;
        setPicked({ start: typed[0], end: typed[1], of: key });
        setMonth(monthOf(typed[0]));
      }}
      onCommit={() => {
        const committed = draft.commit();
        if (committed) change(committed.value);
      }}
      validity={wrong ? message(wrong) : ''}
      problem={draft.left && draft.problem ? message(draft.problem) : undefined}
      submitted={draft.problem || !days ? [''] : [isoDay(days[0]), isoDay(days[1])]}
      value={next ? { start: isoDay(next[0]), end: isoDay(next[1]) } : ''}
      committed={key}
      open={open}
      onOpenChange={changeOpen}
      triggerLabel={
        days ? `${labels.changeDates}, ${format.formatRange(...days)}` : labels.chooseDates
      }
      dialogLabel={labels.chooseDates}
      clearLabel={labels.clearDates}
      onClear={() => {
        draft.clear();
        setPicked(null);
        change(null);
      }}
      popupClassName={cn(
        'gap-0 rounded-xl p-0',
        // On a short screen the calendar scrolls under its footer, which stays
        // in sight; a day that takes focus is kept clear of it.
        '*:scroll-pb-20',
        offered?.length ? 'w-128' : 'w-78',
        popupClassName,
      )}
      popup={
        <div className="flex flex-wrap">
          {offered?.length ? (
            <DatePresets
              presets={offered}
              value={
                start === null
                  ? null
                  : { start: fromDay(start), end: end === null ? null : fromDay(end) }
              }
              customLabel={labels.customRange}
              aria-label={labels.presets}
              today={todayDate}
              // No surface of its own in the popup, nor the edge of one.
              className="w-auto flex-[1_1_12.5rem] rounded-none bg-transparent shadow-none outline-none"
              onValueChange={(range) => {
                const [first, last] = daysOf(range)!;
                draft.clear();
                setPicked({ start: first, end: last, of: key });
                setMonth(monthOf(last));
              }}
              onCustomRange={() =>
                panel.current
                  ?.querySelector<HTMLElement>("[data-state='current'] [tabindex='0']")
                  ?.focus()
              }
            />
          ) : null}
          <div ref={panel} className="flex min-w-0 flex-[1_1_19.5rem] flex-col gap-3 p-4">
            <CalendarView
              range
              start={start}
              end={end}
              onSelect={(day) => {
                draft.clear();
                setPicked(
                  start === null || end !== null || blocked?.(start, day)
                    ? { start: day, end: null, of: key }
                    : { start: Math.min(start, day), end: Math.max(start, day), of: key },
                );
                moveMonth(monthOf(day));
              }}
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
              disabled={false}
              readOnly={false}
            />
            <RangeFooter
              className="sticky bottom-0 z-10 -mt-3 -mb-4 bg-surface-raised pt-3 pb-4"
              start={start}
              end={end}
              labels={labels}
              disabled={false}
              blocked={start !== null && end !== null && Boolean(blocked?.(start, end))}
              onCancel={() => changeOpen(false)}
              onApply={() => {
                if (start === null || end === null) return;
                draft.clear();
                change([start, end]);
                changeOpen(false);
              }}
            />
          </div>
        </div>
      }
    />
  );
}
