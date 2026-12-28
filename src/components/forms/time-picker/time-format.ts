'use client';

import { useMemo, useSyncExternalStore } from 'react';

/** `h23` shows 00:00 to 23:59, `h12` shows 12:00 AM to 11:59 PM. */
export type HourCycle = 'h23' | 'h12';

/** How times are written and read in a locale. */
export interface TimeFormat {
  hourCycle: HourCycle;
  /** The hour as the clock shows it, of an hour from 0 to 23. */
  hour(hour: number): string;
  /** A minute, two digits. */
  minute(minute: number): string;
  /** AM and PM. */
  periods: [string, string];
  /** AM and PM go before the time, as in Korean. */
  periodFirst: boolean;
  /** What stands between hours and minutes. */
  separator: string;
  /** A whole time, of minutes since midnight. */
  time(minutes: number): string;
  /** ASCII digits for the digits of the locale. */
  digits(text: string): string;
  /**
   * Minutes since midnight of what someone typed, or `null`. `period` is what a
   * 12-hour time without AM or PM is taken for.
   */
  parse(text: string, period?: 0 | 1): number | null;
  /** Nothing more is expected to be typed. */
  complete(text: string): boolean;
}

// Dots and spaces aside, so that "p. m." is found in "2:30 pm".
const bare = (text: string) => text.toLowerCase().replace(/[.\s\u200e\u200f\u061c]/g, '');

export function createTimeFormat(locale: string | undefined, hourCycle: HourCycle): TimeFormat {
  const twelve = hourCycle === 'h12';
  const formatter = new Intl.DateTimeFormat(locale, {
    hour: twelve ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle,
    timeZone: 'UTC',
  });
  const parts = (minutes: number) =>
    formatter.formatToParts(new Date(Date.UTC(2000, 0, 1, 0, minutes)));
  const read = (minutes: number, type: Intl.DateTimeFormatPartTypes) =>
    parts(minutes).find((part) => part.type === type)?.value ?? '';

  const two = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  const one = new Intl.NumberFormat(locale, { useGrouping: false });
  const local = Array.from({ length: 10 }, (_, digit) => one.format(digit));

  const layout = parts(14 * 60 + 5);
  const at = (type: string) => layout.findIndex((part) => part.type === type);
  const separator = layout[at('hour') + 1]?.value.trim() || ':';
  const periods: [string, string] = [
    read(2 * 60, 'dayPeriod') || 'AM',
    read(14 * 60, 'dayPeriod') || 'PM',
  ];

  const digits = (text: string) =>
    local.reduce((done, digit, value) => done.split(digit).join(String(value)), text);

  // The words of the locale, the longest first, and the English ones.
  const words = [
    ...periods.map((word, period) => [bare(word), period] as const),
    ['am', 0],
    ['pm', 1],
    ['a', 0],
    ['p', 1],
  ] as const;

  /** The digit groups and the period of a text, or `null` if there is more in it. */
  const split = (text: string) => {
    let rest = bare(digits(text).replace(/(\d)\s+(?=\d)/g, '$1:'));
    let period: 0 | 1 | null = null;
    for (const [word, value] of words) {
      if (!word || !(rest.endsWith(word) || rest.startsWith(word))) continue;
      rest = rest.endsWith(word) ? rest.slice(0, -word.length) : rest.slice(word.length);
      period = value as 0 | 1;
      break;
    }
    const match = /^(\d+)(?:[:h\uff1a\u066b,-](\d*))?$/.exec(rest);
    // A separator that is a dot has gone with the dots above: "1430".
    return match ? { first: match[1]!, second: match[2], period } : null;
  };

  return {
    hourCycle,
    periods,
    periodFirst: at('dayPeriod') >= 0 && at('dayPeriod') < at('hour'),
    separator,
    hour: (hour) => (twelve ? one.format(hour % 12 || 12) : two.format(hour)),
    minute: (minute) => two.format(minute),
    time: (minutes) => formatter.format(new Date(Date.UTC(2000, 0, 1, 0, minutes))),
    digits,
    parse(text, fallback = 0) {
      const found = split(text);
      if (!found) return null;
      let { first, second } = found;
      const { period } = found;
      // "930" and "1430".
      if (second === undefined && first.length > 2) {
        second = first.slice(-2);
        first = first.slice(0, -2);
      }
      if (first.length > 2 || (second?.length ?? 0) > 2) return null;
      let hour = Number(first);
      const minute = Number(second ?? 0);
      if (minute > 59) return null;
      if (period !== null) {
        if (hour < 1 || hour > 12) return null;
        hour = (hour % 12) + period * 12;
      } else if (twelve && hour >= 1 && hour <= 12) {
        hour = (hour % 12) + fallback * 12;
      }
      return hour > 23 ? null : hour * 60 + minute;
    },
    complete(text) {
      const found = split(text);
      if (!found) return false;
      const { first, second, period } = found;
      const whole = second === undefined ? first.length === 4 : second.length === 2;
      return whole && (!twelve || period !== null);
    },
  };
}

const noSubscription = () => () => {};

/**
 * The server does not know the visitor's locale, so both sides of hydration
 * write American English, and the visitor's locale follows.
 */
export function useTimeFormat(locale: string | undefined, hourCycle: HourCycle): TimeFormat {
  const hydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  const used = locale ?? (hydrated ? undefined : 'en-US');
  return useMemo(() => createTimeFormat(used, hourCycle), [used, hourCycle]);
}
