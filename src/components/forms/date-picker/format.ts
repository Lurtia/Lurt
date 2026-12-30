// Dates as text in a locale, and back again, with what Intl knows about it: the
// month names, the order of day, month and year, the digits and the words in
// between. Everything is formatted from a moment at midnight UTC in the UTC time
// zone, so the time zone of the machine has no say.
import { dayOf, daysInMonth, instantOf, mod } from './dates';
import type { Weekday } from './types';

export const defaultFormat: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
};

/** A date of which a part may be left to the other end of a range. */
interface Partial {
  year?: number;
  month?: number;
  date: number;
}

export interface DateFormat {
  /** The text of a field. */
  format: (day: number) => string;
  formatRange: (start: number, end: number) => string;
  /** `December 2026`. */
  title: (day: number) => string;
  /** `Thursday, 31 December 2026`. */
  full: (day: number) => string;
  /** A number, such as a day of the month, in the digits of the locale. */
  number: (value: number) => string;
  /** Short and full names of the days of the week, from `weekStartsOn`. */
  weekdays: (weekStartsOn: Weekday) => { short: string; long: string }[];
  /** `null` for text that is no date. A year left out is that of `today`. */
  parse: (text: string, today: number) => number | null;
  parseRange: (text: string, today: number) => [number, number] | null;
}

const cache = new Map<string, DateFormat>();

/** `locale` as `useLocale` gives it: `undefined` is the visitor's. */
export function dateFormat(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions = defaultFormat,
): DateFormat {
  const key = `${locale ?? ''} ${JSON.stringify(options)}`;
  let result = cache.get(key);
  if (!result) {
    result = createFormat(locale, options);
    cache.set(key, result);
  }
  return result;
}

// A week of days that starts on a Sunday, and a date whose parts cannot be
// taken for one another.
const sunday = dayOf(2006, 0, 1);
const sample = dayOf(2006, 10, 22);

/** Lower case, without the dots, abbreviation signs and direction marks. */
const fold = (text: string, locale: string | undefined) =>
  text
    .toLocaleLowerCase(locale)
    // Joiners too: Malayalam writes one inside the name of October.
    .replace(/[\u200c-\u200f\u061c.'’׳॰]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const words = (text: string) => text.match(/[\p{L}\p{M}]+|\d+/gu) ?? [];
const letters = (text: string) => text.match(/[\p{L}\p{M}]+/gu) ?? [];

function createFormat(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): DateFormat {
  // The grid is Gregorian, so is the text, whatever the locale counts in.
  const intl = (format: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...format, calendar: 'gregory', timeZone: 'UTC' });

  const field = intl(options);
  const month = intl({ month: 'long', year: 'numeric' });
  const full = intl({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const short = intl({ weekday: 'short' });
  const narrow = intl({ weekday: 'narrow' });
  const long = intl({ weekday: 'long' });
  const number = new Intl.NumberFormat(locale, { useGrouping: false });

  // What parsing needs is gathered on first use.
  let known: ReturnType<typeof gather> | undefined;

  function gather() {
    const months = new Map<string, number>();
    const fullMonths = new Map<string, number>();
    // Names of several words, such as "de novembre" or "арван нэгдүгээр сар",
    // and, without a month, a day of the week such as "Dydd Mawrth".
    const phrases = new Map<string, number | null>();
    const skipped = new Set<string>();
    const named = (name: string, index: number, long: boolean) => {
      const joined = name.replace(/ /g, '');
      months.set(joined, index);
      if (long) fullMonths.set(joined, index);
      if (name !== joined) phrases.set(name, index);
    };
    const formats: Intl.DateTimeFormatOptions[] = [
      options,
      { day: 'numeric', month: 'long', year: 'numeric' },
      { day: 'numeric', month: 'short', year: 'numeric' },
      { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
      { month: 'long' },
      { month: 'short' },
      { day: 'numeric', month: 'numeric', year: 'numeric' },
    ];
    for (const format of formats) {
      const formatter = intl(format);
      for (let index = 0; index < 12; index++) {
        for (const part of formatter.formatToParts(instantOf(dayOf(2006, index, 22)))) {
          const value = fold(part.value, locale);
          if (part.type === 'month' && !/\d/.test(value) && value) {
            named(value, index, format.month === 'long');
          } else if (part.type !== 'day' && part.type !== 'year') {
            // "de", "г", "年", and the 月 of a month that is a number.
            for (const word of letters(value)) skipped.add(word);
          }
        }
      }
    }
    for (let index = 0; index < 7; index++) {
      for (const formatter of [short, long]) {
        const name = fold(formatter.format(instantOf(sunday + index)), locale);
        if (name.includes(' ')) phrases.set(name, null);
        for (const word of letters(name)) skipped.add(word);
      }
    }

    // A range may name months in a way of its own, as Mongolian does with "XII".
    for (let index = 0; index < 12; index++) {
      // Within a month and over into the next, which are written differently.
      for (const end of [dayOf(2006, index, 23), dayOf(2006, index + 1, 3)]) {
        const last = instantOf(end).getUTCMonth();
        const parts = field.formatRangeToParts(instantOf(dayOf(2006, index, 22)), instantOf(end));
        for (const part of parts) {
          const value = fold(part.value, locale);
          if (part.type === 'month' && value && !/\\d/.test(value)) {
            named(value, part.source === 'endRange' ? last : index, false);
          }
        }
      }
    }

    // The digits of the locale, to read them back.
    const digits = new Map<string, string>();
    for (let index = 0; index < 10; index++) digits.set(number.format(index), String(index));

    // What the locale writes between the two ends of a range, such as "تا".
    const separators = field
      .formatRangeToParts(instantOf(sunday), instantOf(sample + 400))
      .filter((part) => part.source === 'shared' && part.type === 'literal')
      .map((part) => part.value.trim())
      .filter(Boolean);
    const separator = new RegExp(
      [
        '\\s*[–—~～〜至]\\s*',
        '\\s+-\\s+',
        ...['to', ...separators].map((word) => `\\s+${escaped(word)}\\s+`),
      ].join('|'),
      'i',
    );

    const order = intl({ day: 'numeric', month: 'numeric', year: 'numeric' })
      .formatToParts(instantOf(sample))
      .flatMap((part) =>
        part.type === 'day' || part.type === 'month' || part.type === 'year' ? [part.type] : [],
      );

    const spelled = [...phrases]
      .sort(([a], [b]) => b.length - a.length)
      .map(
        ([name, index]) =>
          [new RegExp(`(?<![\\p{L}\\p{M}])${escaped(name)}([\\p{L}\\p{M}]*)`, 'gu'), index] as const,
      );

    return { months, fullMonths, phrases: spelled, skipped, digits, order, separator };
  }

  function monthNamed(word: string): number | null {
    const { months, fullMonths, skipped } = known!;
    const exact = months.get(word);
    if (exact !== undefined) return exact;
    // A start of a name, of one month alone.
    if (word.length >= 3) {
      const matches = new Set<number>();
      for (const [name, index] of fullMonths) if (name.startsWith(word)) matches.add(index);
      if (matches.size === 1) return [...matches][0]!;
    }
    // An ending written onto the name, as Basque writes "of".
    for (const [name, index] of fullMonths) {
      if (word.startsWith(name) && isFiller(word.slice(name.length))) return index;
    }
    // A word written onto the name, as Hebrew writes "in".
    for (const prefix of skipped) {
      const rest = word.startsWith(prefix) ? months.get(word.slice(prefix.length)) : undefined;
      if (rest !== undefined) return rest;
    }
    return null;
  }

  /** Whether a run of letters is all words in between, as "日木曜日" is. */
  function isFiller(word: string): boolean {
    if (!word) return true;
    for (const filler of known!.skipped) {
      if (word.startsWith(filler) && isFiller(word.slice(filler.length))) return true;
    }
    return false;
  }

  /** `loose` takes a day alone, or one without a month, for an end of a range. */
  function read(text: string, loose: boolean): Partial | null {
    known ??= gather();
    const { digits, order } = known;
    const plain = fold(
      text
        .normalize('NFKC')
        .replace(/[^\d]/gu, (character) => digits.get(character) ?? character)
        // A dot after a number separates it; fold would join it to the next.
        .replace(/(\d)\./g, '$1 '),
      locale,
    );

    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(plain);
    if (iso) return { year: Number(iso[1]), month: Number(iso[2]) - 1, date: Number(iso[3]) };

    const numbers: string[] = [];
    let named: number | undefined;
    let twice = false;
    // Names of several words are taken out whole, the longest first.
    let left = plain;
    for (const [pattern, index] of known.phrases) {
      left = left.replace(pattern, (found: string, ending: string) => {
        // An ending may be written onto the last word, as Mongolian does.
        if (!isFiller(ending)) return found;
        if (index !== null) {
          twice ||= named !== undefined;
          named = index;
        }
        return ' ';
      });
    }
    if (twice) return null;
    const all = words(left);
    for (let index = 0; index < all.length; index++) {
      const word = all[index]!;
      if (/^\d+$/.test(word)) {
        numbers.push(word);
        continue;
      }
      const found = monthNamed(word);
      if (found !== null) {
        if (named !== undefined) return null;
        named = found;
      } else if (!isFiller(word) && !/^(st|nd|rd|th|er|e)$/.test(word)) {
        return null;
      }
    }

    // Eight digits with nothing between them.
    if (named === undefined && numbers.length === 1 && numbers[0]!.length === 8) {
      let rest = numbers.pop()!;
      for (const part of order) {
        const size = part === 'year' ? 4 : 2;
        numbers.push(rest.slice(0, size));
        rest = rest.slice(size);
      }
    }

    let date: string | undefined;
    let monthNumber: number | undefined = named;
    let year: string | undefined;
    const yearFirst = numbers[0]?.length === 4;
    if (named !== undefined) {
      if (numbers.length < 1 || numbers.length > 2) return null;
      [date, year] = yearFirst ? [numbers[1], numbers[0]] : numbers;
    } else if (numbers.length === 3) {
      const at = (part: 'day' | 'month' | 'year') =>
        yearFirst ? numbers[['year', 'month', 'day'].indexOf(part)] : numbers[order.indexOf(part)];
      date = at('day');
      monthNumber = Number(at('month')) - 1;
      year = at('year');
    } else if (numbers.length === 2) {
      const written = numbers.findIndex((value) => value.length === 4);
      if (written >= 0) {
        // "18, 2026", the end of "December 14 – 18, 2026".
        if (!loose) return null;
        year = numbers[written];
        date = numbers[1 - written];
      } else {
        const short = order.filter((part) => part !== 'year');
        date = numbers[short.indexOf('day')];
        monthNumber = Number(numbers[short.indexOf('month')]) - 1;
      }
    } else if (numbers.length === 1 && loose) {
      date = numbers[0];
    }
    if (!date || date.length > 2) return null;
    if (year !== undefined && year.length !== 4 && year.length !== 2) return null;
    if (!loose && monthNumber === undefined) return null;

    return {
      date: Number(date),
      ...(monthNumber !== undefined && { month: monthNumber }),
      ...(year !== undefined && { year: year.length === 2 ? -Number(year) - 1 : Number(year) }),
    };
  }

  /** A year of two digits, marked as negative, is the closest one to today's. */
  function century(year: number, today: number) {
    if (year >= 0) return year;
    const now = instantOf(today).getUTCFullYear();
    return now - 80 + mod(-year - 1 - (now - 80), 100);
  }

  function resolve({ year, month: index, date }: Partial): number | null {
    if (year === undefined || index === undefined || index < 0 || index > 11) return null;
    if (date < 1 || date > daysInMonth(year * 12 + index)) return null;
    return dayOf(year, index, date);
  }

  const parse = (text: string, today: number) => {
    const found = read(text, false);
    if (!found) return null;
    const year = century(found.year ?? instantOf(today).getUTCFullYear(), today);
    return resolve({ ...found, year });
  };

  const parseRange = (text: string, today: number): [number, number] | null => {
    known ??= gather();
    const sides = text.trim().split(known.separator).filter(Boolean);
    if (sides.length === 1) {
      const day = parse(sides[0]!, today);
      return day === null ? null : [day, day];
    }
    if (sides.length !== 2) return null;
    const from = read(sides[0]!, true);
    const to = read(sides[1]!, true);
    if (!from || !to) return null;
    const now = instantOf(today).getUTCFullYear();
    const fill = (side: Partial, other: Partial): Partial => ({
      date: side.date,
      month: side.month ?? other.month!,
      year: century(side.year ?? other.year ?? now, today),
    });
    const first = fill(from, to);
    const last = fill(to, from);
    let start = resolve(first);
    let end = resolve(last);
    if (start === null || end === null) return null;
    if (start > end) {
      // "28 December – 3 January 2027" starts a year before it ends.
      if (from.year === undefined && to.year !== undefined) {
        start = resolve({ ...first, year: first.year! - 1 });
      } else if (to.year === undefined && from.year !== undefined) {
        end = resolve({ ...last, year: last.year! + 1 });
      }
      if (start === null || end === null) return null;
    }
    return start > end ? [end, start] : [start, end];
  };

  return {
    format: (day) => field.format(instantOf(day)),
    formatRange: (start, end) => field.formatRange(instantOf(start), instantOf(end)),
    title: (day) => month.format(instantOf(day)),
    full: (day) => full.format(instantOf(day)),
    number: (value) => number.format(value),
    weekdays(weekStartsOn) {
      const days = Array.from({ length: 7 }, (_, index) => {
        const at = instantOf(sunday + mod(weekStartsOn + index, 7));
        const name = short.format(at).replace(/\.$/, '');
        return {
          short: Array.from(name).slice(0, 2).join(''),
          narrow: narrow.format(at),
          long: long.format(at),
        };
      });
      // Two letters, as the design has them, where they still tell the days apart.
      const distinct = new Set(days.map((day) => day.short)).size === 7;
      return days.map((day) => ({ short: distinct ? day.short : day.narrow, long: day.long }));
    },
    parse,
    parseRange,
  };
}
