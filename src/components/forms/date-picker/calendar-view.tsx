'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../../feedback/shared/crossfade';
import { IconButton } from '../button/icon-button';
import {
  addMonths,
  dayParts,
  daysInMonth,
  firstOfMonth,
  monthOf,
  startOfWeek,
  weeksOf,
} from './dates';
import { DayCell } from './day-cell';
import type { DateFormat } from './format';
import { MonthPager } from './month-pager';
import { RangeBand, type Band } from './range-band';
import type { DatePickerLabels, Weekday } from './types';

export interface CalendarViewProps {
  range: boolean;
  /** The days picked: for a single date `start`, for a range both once it is complete. */
  start: number | null;
  end: number | null;
  onSelect: (day: number) => void;
  /** `null` while it is not known, which is on a server without a date to go by. */
  month: number | null;
  onMonthChange: (month: number) => void;
  today: number | null;
  min: number | null;
  max: number | null;
  /** Whether a day cannot be picked, `min` and `max` aside. */
  isDisabledDay: ((day: number) => boolean) | undefined;
  /** Whether a range may not run from one day to the other. */
  blocked?: ((from: number, to: number) => boolean) | undefined;
  weekStartsOn: Weekday;
  format: DateFormat;
  labels: DatePickerLabels;
  disabled: boolean;
  readOnly: boolean;
}

/** The header, the days of the week and the weeks of a calendar (31). */
export function CalendarView({
  range,
  start,
  end,
  onSelect,
  month,
  onMonthChange,
  today,
  min,
  max,
  isDisabledDay,
  blocked,
  weekStartsOn,
  format,
  labels,
  disabled,
  readOnly,
}: CalendarViewProps) {
  const titleId = useId();
  const grid = useRef<HTMLDivElement>(null);
  /** The day the keys are on. */
  const [focus, setFocus] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [within, setWithin] = useState(false);
  /** The day to focus once its month is here. */
  const pending = useRef<number | null>(null);

  const clamp = (day: number) =>
    min !== null && day < min ? min : max !== null && day > max ? max : day;
  const unavailable = (day: number) =>
    (min !== null && day < min) || (max !== null && day > max) || Boolean(isDisabledDay?.(day));

  // The one day of the grid that Tab reaches.
  let roving: number | null = null;
  if (month !== null) {
    const here = (day: number | null) => day !== null && monthOf(day) === month;
    const first = firstOfMonth(month);
    if (here(focus)) roving = focus;
    else if (focus !== null) {
      roving = first + Math.min(dayParts(focus).date, daysInMonth(month)) - 1;
    } else if (here(start)) roving = start;
    else if (here(end)) roving = end;
    else if (here(today)) roving = today;
    else {
      const days = Array.from({ length: daysInMonth(month) }, (_, index) => first + index);
      roving = days.find((day) => !unavailable(day)) ?? first;
    }
    const clamped = clamp(roving!);
    if (here(clamped)) roving = clamped;
  }

  const picking = range && start !== null && end === null && !readOnly && !disabled;
  const wanted = picking ? (hover ?? (within ? roving : null)) : null;
  // No band to a day that would not end the range that was begun.
  const preview = wanted !== null && blocked?.(start!, wanted) ? null : wanted;
  const other = end ?? preview ?? start;
  const low = start === null ? null : Math.min(start, other!);
  const high = start === null ? null : Math.max(start, other!);

  useLayoutEffect(() => {
    const day = pending.current;
    if (day === null || month === null || monthOf(day) !== month) return;
    pending.current = null;
    grid.current
      ?.querySelector<HTMLElement>(`[data-state='current'] [data-day='${day}']`)
      ?.focus({ preventScroll: false });
  });

  const moveTo = (day: number) => {
    const next = clamp(day);
    pending.current = next;
    setFocus(next);
    setHover(null);
    if (monthOf(next) !== month) onMonthChange(monthOf(next));
  };

  const select = (day: number) => {
    if (disabled || readOnly || unavailable(day)) return;
    // A day of another month takes the calendar there.
    if (monthOf(day) !== month) moveTo(day);
    onSelect(day);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = (event.target as HTMLElement).dataset.day;
    if (target === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    const day = Number(target);
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    let next: number;
    switch (event.key) {
      case 'ArrowLeft':
        next = day + (rtl ? 1 : -1);
        break;
      case 'ArrowRight':
        next = day + (rtl ? -1 : 1);
        break;
      case 'ArrowUp':
        next = day - 7;
        break;
      case 'ArrowDown':
        next = day + 7;
        break;
      case 'Home':
        next = startOfWeek(day, weekStartsOn);
        break;
      case 'End':
        next = startOfWeek(day, weekStartsOn) + 6;
        break;
      case 'PageUp':
        next = addMonths(day, event.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        next = addMonths(day, event.shiftKey ? 12 : 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!event.repeat) select(day);
        return;
      default:
        return;
    }
    event.preventDefault();
    moveTo(next);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setWithin(false);
  };

  const step = (by: number) => {
    if (month === null) return;
    setHover(null);
    onMonthChange(month + by);
  };

  const title = month === null ? '' : format.title(firstOfMonth(month));
  const first = month !== null && min !== null && month <= monthOf(min);
  const last = month !== null && max !== null && month >= monthOf(max);

  const weekBand = (week: number[], inMonth: (day: number) => boolean) => {
    if (low === null || high === null || low === high) return { band: null, rest: 0 };
    const days = week.filter((day) => inMonth(day) && day >= low && day <= high);
    if (days.length === 0) return { band: null, rest: week[6]! < low ? 7 : 0 };
    const from = week.indexOf(days[0]!);
    const to = week.indexOf(days.at(-1)!);
    const opens = days[0] === low;
    const closes = days.at(-1) === high;
    const band: Band = {
      // Under the circle of an end, only the half that leads into the range.
      from: opens ? from + 0.5 : from,
      to: closes ? to + 0.5 : to + 1,
      capStart: !opens,
      capEnd: !closes,
    };
    return { band: band.to > band.from ? band : null, rest: opens ? from + 0.5 : from };
  };

  const renderDay = (day: number, inMonth: boolean, current: boolean) => {
    const out = disabled || unavailable(day);
    // A day of the next or last month shows no selection: it has its own place.
    const isStart = inMonth && day === start;
    const isEnd = inMonth && range && end !== null && day === end;
    const inside = inMonth && range && low !== null && day > low && day < high!;
    const picked = isStart || isEnd;
    const selected = picked || (end !== null && inside);
    const previewed = inMonth && preview !== null && day === preview && day !== start;
    let label = format.full(day);
    if (range && isStart && end !== null) label += `, ${labels.rangeStart}`;
    if (isEnd) label += `, ${labels.rangeEnd}`;

    return (
      <DayCell
        key={day}
        role="gridcell"
        data-day={day}
        today={day === today && inMonth}
        picked={picked}
        inside={inside}
        previewed={previewed}
        outside={!inMonth}
        out={out}
        tabIndex={current && day === roving && !disabled ? 0 : -1}
        aria-label={label}
        aria-selected={range ? selected : selected || undefined}
        aria-current={day === today && inMonth ? 'date' : undefined}
        aria-disabled={out || undefined}
        onClick={() => select(day)}
        onFocus={() => setFocus(day)}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch' && !out) setHover(day);
        }}
      >
        {format.number(dayParts(day).date)}
      </DayCell>
    );
  };

  const renderMonth = (shown: number, current: boolean) => {
    const inMonth = (day: number) => monthOf(day) === shown;
    return weeksOf(shown, weekStartsOn).map((week) => (
      <div key={week[0]} role="row" className="relative grid grid-cols-7">
        {range ? <RangeBand {...weekBand(week, inMonth)} /> : null}
        {week.map((day) => renderDay(day, inMonth(day), current))}
      </div>
    ));
  };

  return (
    <div data-calendar="" className="flex w-full flex-col gap-3">
      <div className="flex items-center gap-2">
        <IconButton
          variant="ghost"
          size="sm"
          className="shrink-0"
          aria-label={labels.previousMonth}
          disabled={disabled || first || month === null}
          focusableWhenDisabled={!disabled}
          onClick={() => step(-1)}
        >
          <ChevronLeft className="rtl:rotate-180" />
        </IconButton>
        <div
          aria-hidden
          data-calendar-title=""
          className={cn(
            'min-w-0 flex-1 text-center text-label-lg font-semibold motion-state',
            disabled ? 'text-disabled-text forced-colors:text-[GrayText]' : 'text-text',
          )}
        >
          <Crossfade swapKey={title} as="div">
            {/* A space holds the line while there is no month yet. */}
            {title || '\u00a0'}
          </Crossfade>
        </div>
        {/* What a screen reader hears, once, and what names the grid. */}
        <span id={titleId} aria-live="polite" className="sr-only">
          {title}
        </span>
        <IconButton
          variant="ghost"
          size="sm"
          className="shrink-0"
          aria-label={labels.nextMonth}
          disabled={disabled || last || month === null}
          focusableWhenDisabled={!disabled}
          onClick={() => step(1)}
        >
          <ChevronRight className="rtl:rotate-180" />
        </IconButton>
      </div>
      <div
        ref={grid}
        role="grid"
        aria-labelledby={titleId}
        aria-multiselectable={range || undefined}
        aria-readonly={readOnly || undefined}
        aria-disabled={disabled || undefined}
        className="mx-auto flex w-full max-w-70 flex-col gap-1"
        onKeyDown={handleKeyDown}
        onFocus={() => setWithin(true)}
        onBlur={handleBlur}
        onPointerLeave={() => setHover(null)}
      >
        <div role="row" className="grid h-7 grid-cols-7 items-center">
          {format.weekdays(weekStartsOn).map((day) => (
            <span
              key={day.long}
              role="columnheader"
              aria-label={day.long}
              className="text-center text-label-xs text-text-muted"
            >
              {day.short}
            </span>
          ))}
        </div>
        {month === null ? (
          // As high as a usual month.
          <div role="none" className="flex flex-col gap-1">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} role="none" className="grid grid-cols-7">
                <span className="aspect-square w-full max-w-10" />
              </div>
            ))}
          </div>
        ) : (
          <MonthPager month={month} render={renderMonth} />
        )}
      </div>
    </div>
  );
}
