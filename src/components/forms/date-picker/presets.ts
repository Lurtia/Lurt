// Not a client module: a Server Component may call this.
import { addMonths, dayOf, dayParts, fromDay, toDay } from './dates';
import type { DateRange } from './types';

export interface DatePreset {
  /** Tells the presets apart. */
  id: string;
  label: string;
  /** The range it stands for, counted from `today`. */
  range: (today: Date) => DateRange;
}

const between = (today: Date, from: (day: number) => number, to: (day: number) => number) => {
  const day = toDay(today)!;
  return { start: fromDay(from(day)), end: fromDay(to(day)) };
};

/**
 * The presets of the design: today, yesterday, the last 7 and 30 days, today
 * counted, and this month. Translate them by their `label`, or add your own.
 */
export const datePresets: readonly DatePreset[] = [
  {
    id: 'today',
    label: 'Today',
    range: (today) =>
      between(
        today,
        (day) => day,
        (day) => day,
      ),
  },
  {
    id: 'yesterday',
    label: 'Yesterday',
    range: (today) =>
      between(
        today,
        (day) => day - 1,
        (day) => day - 1,
      ),
  },
  {
    id: 'last-7-days',
    label: 'Last 7 days',
    range: (today) =>
      between(
        today,
        (day) => day - 6,
        (day) => day,
      ),
  },
  {
    id: 'last-30-days',
    label: 'Last 30 days',
    range: (today) =>
      between(
        today,
        (day) => day - 29,
        (day) => day,
      ),
  },
  {
    id: 'this-month',
    label: 'This month',
    range: (today) =>
      between(
        today,
        (day) => dayOf(dayParts(day).year, dayParts(day).month, 1),
        (day) => addMonths(dayOf(dayParts(day).year, dayParts(day).month, 1), 1) - 1,
      ),
  },
];
