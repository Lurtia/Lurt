'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { useLocale } from '../../../lib/use-locale';
import { Spinner } from '../../feedback/spinner';
import { Button } from '../../forms/button/button';
import { IconButton } from '../../forms/button/icon-button';
import {
  addMonths,
  firstOfMonth,
  fromDay,
  instantOf,
  isoDay,
  monthOf,
  startOfWeek,
  toDay,
  weeksOf,
} from '../../forms/date-picker/dates';
import type { Weekday } from '../../forms/date-picker/types';
import { useToday } from '../../forms/date-picker/use-today';
import { Segment, SegmentedControl } from '../../navigation/segmented-control';
import { CrossFade } from '../internal/cross-fade';
import { useControlledState } from '../table/use-controlled-state';
import { endOf, eventsByDay, placeEvents, type CalendarEvent } from './event-calendar-model';

export type EventCalendarView = 'month' | 'week';

/** The words of an `EventCalendar`, for translation. */
export interface EventCalendarLabels {
  month: string;
  week: string;
  view: string;
  today: string;
  previousMonth: string;
  nextMonth: string;
  previousWeek: string;
  nextWeek: string;
  allDay: string;
  noEvents: string;
  loading: string;
  events: (count: number) => string;
  more: (count: number) => string;
}

const words: EventCalendarLabels = {
  month: 'Month',
  week: 'Week',
  view: 'View',
  today: 'Today',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousWeek: 'Previous week',
  nextWeek: 'Next week',
  allDay: 'All day',
  noEvents: 'No events',
  loading: 'Loading events',
  events: (count) => (count === 1 ? '1 event' : `${count} events`),
  more: (count) => `+${count} more`,
};

export interface EventCalendarProps extends Omit<ComponentProps<'div'>, 'children'> {
  events: readonly CalendarEvent[];
  view?: EventCalendarView;
  /** @default 'month' */
  defaultView?: EventCalendarView;
  onViewChange?: (view: EventCalendarView) => void;
  /** The selected day. The month or week shown is the one it is in. */
  date?: Date;
  /** @default today */
  defaultDate?: Date;
  onDateChange?: (date: Date) => void;
  /** An event was pressed. */
  onEventClick?: (event: CalendarEvent) => void;
  /** The first day of a week: 0 for Sunday to 6 for Saturday. @default 1 */
  weekStartsOn?: Weekday;
  /**
   * The first hour of the week view. An earlier event moves it back.
   * @default 8
   */
  startHour?: number;
  /** The hour the week view ends at. A later event moves it on. @default 18 */
  endHour?: number;
  /** A BCP 47 tag, for names and times. @default the visitor's */
  locale?: string;
  /** The day ringed as today. @default the current date */
  today?: Date;
  /** Shows that events are on their way. @default false */
  loading?: boolean;
  labels?: Partial<EventCalendarLabels>;
}

const colors = {
  blue: 'bg-avatar-blue-bg text-avatar-blue-fg',
  violet: 'bg-avatar-violet-bg text-avatar-violet-fg',
  pink: 'bg-avatar-pink-bg text-avatar-pink-fg',
  green: 'bg-avatar-green-bg text-avatar-green-fg',
  amber: 'bg-avatar-amber-bg text-avatar-amber-fg',
  cyan: 'bg-avatar-cyan-bg text-avatar-cyan-fg',
};
// Dots take the stronger colour of each pair: the pale one does not show at their size.
const dots = {
  blue: 'bg-avatar-blue-fg',
  violet: 'bg-avatar-violet-fg',
  pink: 'bg-avatar-pink-fg',
  green: 'bg-avatar-green-fg',
  amber: 'bg-avatar-amber-fg',
  cyan: 'bg-avatar-cyan-fg',
};
const dotOf = (event: CalendarEvent) => dots[event.color ?? 'blue'];
const colorOf = (event: CalendarEvent) => colors[event.color ?? 'blue'];
// The edge of a fill, where forced colours drop it.
const outlined = 'forced-colors:border forced-colors:border-[CanvasText]';

const hourHeight = 3;

/** How the dates and times of one locale are written. */
function formats(locale: string | undefined) {
  const day = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    return (at: number) => format.format(instantOf(at));
  };
  const time = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
  const range = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const hour = new Intl.DateTimeFormat(locale, { hour: 'numeric' });
  return {
    month: day({ month: 'long', year: 'numeric' }),
    week: (from: number) => range.formatRange(instantOf(from), instantOf(from + 6)),
    full: day({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    weekday: day({ weekday: 'short' }),
    longWeekday: day({ weekday: 'long' }),
    date: day({ day: 'numeric' }),
    time: (date: Date) => time.format(date),
    hour: (at: number) => hour.format(new Date(2000, 0, 1, at)),
  };
}

type Formats = ReturnType<typeof formats>;

const timeOf = (event: CalendarEvent, format: Formats, labels: EventCalendarLabels) =>
  event.allDay ? labels.allDay : `${format.time(event.start)} – ${format.time(endOf(event))}`;

interface ViewProps {
  days: number[][];
  selected: number;
  today: number | null;
  month: number;
  byDay: Map<number, CalendarEvent[]>;
  format: Formats;
  labels: EventCalendarLabels;
  onSelect: (day: number) => void;
  onEventClick: ((event: CalendarEvent) => void) | undefined;
}

/** One event as a row: its colour, its title and when it is. */
function EventItem({
  event,
  format,
  labels,
  onEventClick,
}: {
  event: CalendarEvent;
  format: Formats;
  labels: EventCalendarLabels;
  onEventClick: ViewProps['onEventClick'];
}) {
  return (
    <li>
      <button
        type="button"
        data-event={event.id}
        onClick={() => onEventClick?.(event)}
        className={cn(
          'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md bg-row px-3 py-2 text-start motion-state',
          'hover:bg-row-hover focus-visible:shadow-focus-accent focus-visible:outline-hidden',
          'forced-colors:border forced-colors:border-[CanvasText]',
        )}
      >
        <span aria-hidden className={cn('size-3 shrink-0 rounded-full', dotOf(event), outlined)} />
        <span className="flex min-w-0 flex-1 flex-col wrap-anywhere">
          <span className="text-body-sm-semibold text-text">{event.title}</span>
          <span className="text-body-xs text-text-muted">{timeOf(event, format, labels)}</span>
        </span>
      </button>
    </li>
  );
}

const ring = 'focus-visible:shadow-focus-accent focus-visible:outline-hidden';

/** The round date of a day: filled where it is selected, ringed where it is today. */
function DayNumber({
  day,
  selected,
  today,
  muted = false,
  format,
}: {
  day: number;
  selected: boolean;
  today: boolean;
  muted?: boolean;
  format: Formats;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-full text-body-sm-semibold motion-state',
        selected ? 'bg-accent text-on-accent' : today && 'text-text ring-2 ring-accent ring-inset',
        muted && !selected && 'text-text-muted',
        // Forced colours drop the fill.
        selected && 'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]',
        today && 'forced-colors:border-2 forced-colors:border-[CanvasText]',
      )}
    >
      {format.date(day)}
    </span>
  );
}

/** How many events a cell of the month shows before "+2 more". */
const shownInCell = 2;

function Month({
  days,
  selected,
  today,
  month,
  byDay,
  format,
  labels,
  onSelect,
  onEventClick,
}: ViewProps) {
  return (
    <div
      role="grid"
      aria-label={format.month(firstOfMonth(month))}
      className="flex flex-col gap-0.5"
    >
      <div role="row" className="grid grid-cols-7 gap-0.5">
        {days[0]!.map((day) => (
          <div
            key={day}
            role="columnheader"
            aria-label={format.longWeekday(day)}
            className="truncate py-1 text-center text-body-xs-semibold text-text-muted"
          >
            {format.weekday(day)}
          </div>
        ))}
      </div>
      {days.map((week) => (
        <div key={week[0]} role="row" className="grid grid-cols-7 gap-0.5">
          {week.map((day) => {
            const events = byDay.get(day) ?? [];
            const outside = monthOf(day) !== month;
            return (
              <div
                key={day}
                role="gridcell"
                data-day={day}
                tabIndex={day === selected ? 0 : -1}
                aria-selected={day === selected}
                aria-current={day === today ? 'date' : undefined}
                onClick={() => onSelect(day)}
                className={cn(
                  'flex min-h-13 min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xs bg-row p-1 motion-state',
                  '@lg:min-h-26 @lg:items-stretch hover:bg-row-hover',
                  'aria-selected:bg-row-selected aria-selected:hover:bg-row-selected-hover',
                  'relative focus-visible:z-10',
                  ring,
                  'forced-colors:border forced-colors:border-[CanvasText]',
                )}
              >
                <span className="sr-only">
                  {`${format.full(day)}, ${events.length ? labels.events(events.length) : labels.noEvents}`}
                </span>
                <span className={'flex justify-center @lg:justify-start'}>
                  <DayNumber
                    day={day}
                    selected={day === selected}
                    today={day === today}
                    muted={outside}
                    format={format}
                  />
                </span>
                {/* Dots where there is no room for titles. The list below has them all. */}
                <span aria-hidden className="flex gap-0.5 @lg:hidden">
                  {events.slice(0, 3).map((event) => (
                    <span
                      key={event.id}
                      className={cn('size-1.5 rounded-full', dotOf(event), outlined)}
                    />
                  ))}
                </span>
                <span aria-hidden className="hidden min-w-0 flex-col gap-0.5 @lg:flex">
                  {events.slice(0, shownInCell).map((event) => (
                    <span
                      key={event.id}
                      data-chip={event.id}
                      onClick={(click) => {
                        click.stopPropagation();
                        onSelect(day);
                        onEventClick?.(event);
                      }}
                      className={cn(
                        'truncate rounded-xs px-1.5 py-0.5 text-body-xs motion-state hover:brightness-95',
                        colorOf(event),
                        outlined,
                      )}
                    >
                      {event.title}
                    </span>
                  ))}
                  {events.length > shownInCell ? (
                    <span className="px-1.5 text-body-xs text-text-muted">
                      {labels.more(events.length - shownInCell)}
                    </span>
                  ) : null}
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Week({
  days,
  selected,
  today,
  byDay,
  format,
  labels,
  onSelect,
  onEventClick,
  startHour,
  endHour,
}: ViewProps & { startHour: number; endHour: number }) {
  const week = days[0]!;
  const placed = week.map((day) => placeEvents(byDay.get(day) ?? [], day));
  const from = Math.min(startHour, ...placed.flat().map((item) => Math.floor(item.from / 60)));
  const to = Math.max(endHour, ...placed.flat().map((item) => Math.ceil(item.to / 60)));
  const hours = Array.from({ length: to - from }, (_, index) => from + index);
  const allDay = week.map((day) => (byDay.get(day) ?? []).filter((event) => event.allDay));
  const columns = 'grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] gap-x-0.5';

  const block = cn(
    'w-full min-w-0 cursor-pointer overflow-hidden rounded-xs px-1.5 py-0.5 text-start text-body-xs',
    'motion-state hover:brightness-95',
    ring,
    'focus-visible:z-10',
    outlined,
  );

  const header = (day: number) => (
    <button
      type="button"
      data-day={day}
      tabIndex={day === selected ? 0 : -1}
      aria-pressed={day === selected}
      aria-current={day === today ? 'date' : undefined}
      onClick={() => onSelect(day)}
      className={cn(
        'flex min-h-13 w-full cursor-pointer flex-col items-center gap-0.5 rounded-md py-1 motion-state',
        'hover:bg-row-hover',
        ring,
      )}
    >
      <span className="sr-only">{format.full(day)}</span>
      <span aria-hidden className="text-body-xs-semibold text-text-muted">
        {format.weekday(day)}
      </span>
      <DayNumber day={day} selected={day === selected} today={day === today} format={format} />
    </button>
  );

  return (
    <>
      {/* Wide: hours down the side and a column a day. */}
      <div className="hidden flex-col gap-1 @xl:flex">
        <div className={columns}>
          <span />
          {week.map((day) => (
            <div key={day}>{header(day)}</div>
          ))}
        </div>
        {allDay.some((events) => events.length) ? (
          <div className={columns}>
            <span className="self-center text-body-xs text-text-muted">{labels.allDay}</span>
            {week.map((day, at) => (
              <ul
                key={day}
                aria-label={`${format.full(day)}, ${labels.allDay}`}
                className="flex min-w-0 flex-col gap-0.5"
              >
                {allDay[at]!.map((event) => (
                  <li key={event.id}>
                    <button
                      type="button"
                      data-event={event.id}
                      onClick={() => onEventClick?.(event)}
                      className={cn(block, 'truncate', colorOf(event))}
                    >
                      {event.title}
                      <span className="sr-only">, {labels.allDay}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ) : null}
        <div className={columns}>
          <div aria-hidden className="flex flex-col text-body-xs text-text-muted">
            {hours.map((hour) => (
              <span key={hour} style={{ height: `${hourHeight}rem` }}>
                {format.hour(hour)}
              </span>
            ))}
          </div>
          {week.map((day, at) => (
            <ul
              key={day}
              aria-label={format.full(day)}
              className="relative min-w-0 rounded-xs bg-row"
              style={{
                height: `${hours.length * hourHeight}rem`,
                // A faint line at every hour.
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 calc(${hourHeight}rem - 1px), var(--lurt-table-line) 0 ${hourHeight}rem)`,
              }}
            >
              {placed[at]!.map(({ event, from: begins, to: ends, lane, lanes }) => (
                <li
                  key={event.id}
                  className="absolute flex p-px"
                  style={
                    {
                      top: `${(begins / 60 - from) * hourHeight}rem`,
                      height: `${((ends - begins) / 60) * hourHeight}rem`,
                      insetInlineStart: `${(lane / lanes) * 100}%`,
                      width: `${100 / lanes}%`,
                    } as CSSProperties
                  }
                >
                  <button
                    type="button"
                    data-event={event.id}
                    onClick={() => onEventClick?.(event)}
                    // Under 45 minutes there is room for one line.
                    className={cn(
                      block,
                      'flex',
                      ends - begins < 45 ? 'items-center gap-1 py-0' : 'flex-col',
                      colorOf(event),
                    )}
                  >
                    <span className="truncate font-semibold">{event.title}</span>
                    <span className="truncate">
                      {format.time(event.start)}
                      <span className="sr-only"> – {format.time(endOf(event))}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      {/* Narrow: the days one under another. */}
      <ul className="flex flex-col gap-3 @xl:hidden">
        {week.map((day) => {
          const events = byDay.get(day) ?? [];
          return (
            <li key={day} className="flex items-start gap-2">
              <div className="w-14 shrink-0">{header(day)}</div>
              {events.length ? (
                <ul aria-label={format.full(day)} className="flex min-w-0 flex-1 flex-col gap-0.5">
                  {events.map((event) => (
                    <EventItem
                      key={event.id}
                      event={event}
                      format={format}
                      labels={labels}
                      onEventClick={onEventClick}
                    />
                  ))}
                </ul>
              ) : (
                <p className="self-center text-body-sm text-text-muted">{labels.noEvents}</p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/**
 * A month or a week of events. The selected day is one Tab stop: arrows move by
 * day and week, Home and End to the ends of the week, Page Up and Down by month,
 * or by week in the week view. The month lists the events of the selected day
 * under its grid. Where it is narrow, the month shows dots and the week a list.
 */
export function EventCalendar({
  events,
  view: viewProp,
  defaultView = 'month',
  onViewChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  onEventClick,
  weekStartsOn = 1,
  startHour = 8,
  endHour = 18,
  locale,
  today: todayProp,
  loading = false,
  labels: ownLabels,
  className,
  onKeyDown,
  ref,
  ...props
}: EventCalendarProps) {
  const labels = { ...words, ...ownLabels };
  // Nothing is known to be empty before the events are here. The space keeps its line.
  if (loading) labels.noEvents = '\u00a0';
  const format = formats(useLocale(locale));
  const today = useToday(todayProp);
  const [view, setView] = useControlledState(viewProp, defaultView, onViewChange);
  const [own, setOwn] = useState(() => toDay(defaultDate));
  // A server without a date to go by writes the calendar empty.
  const selected = toDay(dateProp) ?? own ?? today;
  const root = useRef<HTMLDivElement | null>(null);
  /** The day to focus once it is on the page. */
  const pending = useRef<number | null>(null);

  useLayoutEffect(() => {
    const day = pending.current;
    if (day === null || day !== selected) return;
    pending.current = null;
    // Not one of a month that is fading out, nor of the layout that is hidden.
    const cells = root.current?.querySelectorAll<HTMLElement>(`[data-day='${day}']`) ?? [];
    Array.from(cells)
      .find((cell) => !cell.closest('[inert]') && (cell.checkVisibility?.() ?? true))
      ?.focus();
  });

  const select = (day: number) => {
    if (day === selected) return;
    setOwn(day);
    onDateChange?.(fromDay(day));
  };

  const step = (by: number) => {
    if (selected === null) return;
    select(view === 'month' ? addMonths(selected, by) : selected + by * 7);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    const attribute = (event.target as HTMLElement).dataset.day;
    if (event.defaultPrevented || attribute === undefined) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const day = Number(attribute);
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const first = startOfWeek(day, weekStartsOn);
    const next = (
      {
        ArrowLeft: () => day + (rtl ? 1 : -1),
        ArrowRight: () => day + (rtl ? -1 : 1),
        ArrowUp: () => day - 7,
        ArrowDown: () => day + 7,
        Home: () => first,
        End: () => first + 6,
        PageUp: () => (view === 'month' ? addMonths(day, -1) : day - 7),
        PageDown: () => (view === 'month' ? addMonths(day, 1) : day + 7),
        Enter: () => day,
        ' ': () => day,
      } as Record<string, () => number>
    )[event.key]?.();
    if (next === undefined) return;
    // The buttons of the week do Enter and Space themselves.
    if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) {
      return;
    }
    event.preventDefault();
    if (next === day) return select(day);
    pending.current = next;
    select(next);
  };

  const month = selected === null ? null : monthOf(selected);
  const days =
    selected === null
      ? null
      : view === 'month'
        ? weeksOf(month!, weekStartsOn)
        : [Array.from({ length: 7 }, (_, at) => startOfWeek(selected, weekStartsOn) + at)];
  const byDay = days
    ? eventsByDay(events, days[0]![0]!, days[days.length - 1]![6]!)
    : new Map<number, CalendarEvent[]>();
  const title = days
    ? view === 'month'
      ? format.month(firstOfMonth(month!))
      : format.week(days[0]![0]!)
    : '';
  const period = days ? `${view}-${isoDay(days[0]![0]!)}` : 'none';
  const chosen = selected === null ? [] : (byDay.get(selected) ?? []);

  const shared = days && {
    days,
    selected: selected!,
    today,
    month: month!,
    byDay,
    format,
    labels,
    onSelect: select,
    onEventClick,
  };

  return (
    <div
      {...props}
      ref={(element) => {
        root.current = element;
        if (typeof ref === 'function') return ref(element);
        if (ref) ref.current = element;
      }}
      aria-busy={loading || props['aria-busy']}
      onKeyDown={handleKeyDown}
      className={cn(
        '@container flex w-full min-w-0 flex-col gap-3 rounded-xl bg-surface-raised p-surface shadow-soft-4',
        'outline-hidden',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2 pt-1 ps-2">
        <h3 aria-live="polite" className="min-w-40 flex-1 text-heading-h4 text-text">
          <CrossFade id={title}>{title}</CrossFade>
        </h3>
        <span role="status" className="sr-only">
          {loading ? labels.loading : ''}
        </span>
        <Presence present={loading}>
          <Spinner className="motion-fade" label={null} />
        </Presence>
        <div className="flex items-center gap-1">
          <IconButton
            variant="ghost"
            aria-label={view === 'month' ? labels.previousMonth : labels.previousWeek}
            onClick={() => step(-1)}
          >
            <ChevronLeft className="rtl:-scale-x-100" />
          </IconButton>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (today !== null) select(today);
            }}
          >
            {labels.today}
          </Button>
          <IconButton
            variant="ghost"
            aria-label={view === 'month' ? labels.nextMonth : labels.nextWeek}
            onClick={() => step(1)}
          >
            <ChevronRight className="rtl:-scale-x-100" />
          </IconButton>
        </div>
        <SegmentedControl
          size="sm"
          aria-label={labels.view}
          value={view}
          onValueChange={(next) => setView(next as EventCalendarView)}
        >
          <Segment value="month">{labels.month}</Segment>
          <Segment value="week">{labels.week}</Segment>
        </SegmentedControl>
      </div>
      {/* The outer one eases the height between the views, the inner ones within one. */}
      <CrossFade id={view}>
        <div className="flex flex-col gap-3">
          <CrossFade id={period}>
            {shared ? (
              // The padding keeps focus rings from being cut off while the box eases.
              <div className="p-1">
                {view === 'month' ? (
                  <Month {...shared} />
                ) : (
                  <Week {...shared} startHour={startHour} endHour={endHour} />
                )}
              </div>
            ) : null}
          </CrossFade>
          {view === 'month' && selected !== null ? (
            <CrossFade id={String(selected)}>
              <section aria-label={format.full(selected)} className="flex flex-col gap-2 p-1">
                <h4 className="px-2 text-body-sm-semibold text-text-muted">
                  {format.full(selected)}
                </h4>
                {chosen.length ? (
                  <ul className="flex flex-col gap-0.5">
                    {chosen.map((event) => (
                      <EventItem
                        key={event.id}
                        event={event}
                        format={format}
                        labels={labels}
                        onEventClick={onEventClick}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="px-2 pb-2 text-body-sm text-text-muted">{labels.noEvents}</p>
                )}
              </section>
            </CrossFade>
          ) : null}
        </div>
      </CrossFade>
    </div>
  );
}
