'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

import { cn } from '../../../lib/cn';
import type { PanelProps } from './panel-context';
import { isAllowed, minuteList, nearestAllowed, startTime } from './time';
import { typeDigit } from './type-digit';
import { rowClass, rowColor, rowStyle, WheelColumn, type WheelItem } from './wheel-column';

type Part = 'hour' | 'minute' | 'period';

/** After this long, the next digit starts a new number. */
const typingPause = 1000;
const hourPage = 6;
const minutePage = 15;

/** The drums for hours and minutes, and for AM or PM on a 12-hour clock. */
export function TimeWheel({
  value,
  onChange,
  onCommit,
  limits,
  step,
  format,
  labels,
  disabled,
  readOnly,
}: PanelProps) {
  const twelve = format.hourCycle === 'h12';
  // A minute off the step keeps its row once it has been shown, so that no row
  // vanishes from under the finger.
  const [extra, setExtra] = useState<number[]>(() => (value === null ? [] : [value % 60]));
  if (value !== null && !minuteList(step, extra).includes(value % 60)) {
    setExtra([...extra, value % 60]);
  }
  const minutes = minuteList(step, extra);
  const shown = value ?? startTime(limits, minutes);
  const hour = Math.floor(shown / 60);
  const minute = shown % 60;
  const half = Math.floor(hour / 12);

  // What the drums are at, which is ahead of `value` within one event.
  const at = useRef(shown);
  const [revision, setRevision] = useState(0);
  useLayoutEffect(() => {
    at.current = shown;
  });

  const emit = (wanted: number) => {
    const next = nearestAllowed(wanted, limits, minuteList(step, [...extra, wanted % 60]));
    at.current = next;
    if (next !== value) onChange(next);
    setRevision((count) => count + 1);
  };

  const hasMinute = (of: number) => minutes.some((m) => isAllowed(of * 60 + m, limits));
  const hours: WheelItem[] = Array.from({ length: twelve ? 12 : 24 }, (_, key) => ({
    key,
    label: format.hour(key),
    disabled: !hasMinute(twelve ? key + half * 12 : key),
  }));
  const minuteItems: WheelItem[] = minutes.map((key) => ({
    key,
    label: format.minute(key),
    disabled: !isAllowed(hour * 60 + key, limits),
  }));
  const periods: WheelItem[] = [0, 1].map((key) => ({
    key,
    label: format.periods[key]!,
    disabled: !Array.from({ length: 12 }, (_, of) => of + key * 12).some(hasMinute),
  }));

  const root = useRef<HTMLDivElement>(null);
  const columns = () => [
    ...(root.current?.querySelectorAll<HTMLElement>('[data-wheel-column]') ?? []),
  ];
  const move = (from: Part, by: -1 | 1) => {
    const list = columns();
    const index = list.findIndex((column) => column.dataset.part === from);
    list[index + by]?.focus();
  };

  const typed = useRef<{ part: Part; buffer: string; time: number }>({
    part: 'hour',
    buffer: '',
    time: 0,
  });
  const type = (part: Part, character: string, timeStamp: number) => {
    if (part === 'period') {
      const found = format.periods.findIndex((word) =>
        word.toLocaleLowerCase().startsWith(character.toLocaleLowerCase()),
      );
      const period = found >= 0 ? found : ['a', 'p'].indexOf(character.toLowerCase());
      if (period < 0) return false;
      emit((Math.floor(at.current / 60) % 12) * 60 + period * 720 + (at.current % 60));
      return true;
    }
    const digit = format.digits(character);
    if (!/^\d$/.test(digit)) return false;
    const state = typed.current;
    if (state.part !== part || timeStamp - state.time > typingPause) state.buffer = '';
    const range = part === 'minute' ? [0, 59] : twelve ? [1, 12] : [0, 23];
    const result = typeDigit(state.buffer, digit, range[0]!, range[1]!);
    Object.assign(state, { part, buffer: result.buffer, time: timeStamp });
    if (result.value !== null) {
      let wanted: number;
      if (part === 'minute') {
        wanted = Math.floor(at.current / 60) * 60 + result.value;
      } else {
        const period = Math.floor(at.current / 720);
        const next = twelve ? (result.value % 12) + period * 12 : result.value;
        wanted = next * 60 + (at.current % 60);
      }
      // A first digit on its way to a second one, such as the "0" of "09", is
      // not clamped to the range, which would move the other part.
      if (result.done || isAllowed(wanted, limits)) emit(wanted);
    }
    if (result.done) move(part, 1);
    return true;
  };

  const shownText = (text: string) => (value === null ? `${text}, ${labels.notSelected}` : text);

  const column = (part: Part) => {
    const shared = {
      revision,
      disabled,
      readOnly,
      onCommit:
        onCommit &&
        (() => {
          // Enter on a wheel with no value takes the time it shows.
          if (value === null) emit(at.current);
          onCommit();
        }),
      onMove: (by: -1 | 1) => move(part, by),
      // The middle row of a wheel with no value: a press says "this one".
      onPressMiddle: () => value === null && emit(at.current),
      onType: (character: string) => type(part, character, performance.now()),
    };
    if (part === 'hour') {
      return (
        <WheelColumn
          {...shared}
          key="hour"
          part={part}
          items={hours}
          index={twelve ? hour % 12 : hour}
          loop
          label={labels.hour}
          previousLabel={labels.previousHour}
          nextLabel={labels.nextHour}
          valueNow={twelve ? hour % 12 || 12 : hour}
          valueMin={twelve ? 1 : 0}
          valueMax={twelve ? 12 : 23}
          valueText={shownText(format.hour(hour))}
          page={hourPage}
          onPick={(index) =>
            emit((twelve ? index + Math.floor(at.current / 720) * 12 : index) * 60 + (at.current % 60))
          }
        />
      );
    }
    if (part === 'minute') {
      return (
        <WheelColumn
          {...shared}
          key="minute"
          part={part}
          items={minuteItems}
          index={minutes.indexOf(minute)}
          // Fewer rows than the drum shows would repeat in view.
          loop={minutes.length >= 6}
          label={labels.minute}
          previousLabel={labels.previousMinute}
          nextLabel={labels.nextMinute}
          valueNow={minute}
          valueMin={0}
          valueMax={59}
          valueText={shownText(format.minute(minute))}
          page={Math.max(2, Math.round(minutePage / Math.max(step, 1)))}
          onPick={(index) => emit(Math.floor(at.current / 60) * 60 + minutes[index]!)}
        />
      );
    }
    return (
      <WheelColumn
        {...shared}
        key="period"
        part={part}
        items={periods}
        index={half}
        loop={false}
        label={labels.period}
        previousLabel={format.periods[0]}
        nextLabel={format.periods[1]}
        valueNow={half}
        valueMin={0}
        valueMax={1}
        valueText={shownText(format.periods[half]!)}
        page={1}
        onPick={(index) =>
          emit((Math.floor(at.current / 60) % 12) * 60 + index * 720 + (at.current % 60))
        }
      />
    );
  };

  const colon = (
    <div key="colon" aria-hidden className="relative h-full w-2 shrink-0">
      {['time-wheel-outside', 'time-wheel-inside'].map((layer) => (
        <div key={layer} className={cn('absolute inset-0', layer)}>
          {[-2, -1, 0, 1, 2].map((row) => (
            <span
              key={row}
              className={cn(
                rowClass,
                layer === 'time-wheel-outside'
                  ? [rowColor, disabled && 'text-disabled-text forced-colors:text-[GrayText]']
                  : disabled
                    ? 'text-disabled-text forced-colors:text-[GrayText]'
                    : 'text-on-accent',
              )}
              style={rowStyle(row) as CSSProperties}
            >
              {format.separator}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
  const parts = [column('hour'), colon, column('minute')];
  if (twelve) parts[format.periodFirst ? 'unshift' : 'push'](column('period'));

  return (
    // Hours come before minutes in every language.
    <div ref={root} dir="ltr" data-time-wheel="" className="relative flex h-[188px] justify-center">
      <span
        aria-hidden
        data-wheel-pill=""
        className={cn(
          'absolute inset-x-0 top-[72px] h-[44px] rounded-control motion-state',
          disabled ? 'bg-disabled-bg' : 'bg-accent',
          'forced-colors:border-2 forced-colors:border-[Highlight]',
          disabled && 'forced-colors:border-[GrayText]',
        )}
      />
      <div className="relative flex gap-1.5">{parts}</div>
    </div>
  );
}
