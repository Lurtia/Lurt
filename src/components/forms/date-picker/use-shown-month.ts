'use client';

import { useState } from 'react';

import { firstOfMonth, fromDay, monthOf, toDay } from './dates';

/**
 * The month a calendar shows: `month` of the parent, or else its own, which is
 * that of what is picked, or of today, until the user goes elsewhere. One that
 * is given no value in the month it shows goes where the value is.
 */
export function useShownMonth({
  month,
  defaultMonth,
  onMonthChange,
  start,
  end,
  today,
  min,
  max,
}: {
  month: Date | undefined;
  defaultMonth: Date | undefined;
  onMonthChange: ((month: Date) => void) | undefined;
  start: number | null;
  end: number | null;
  today: number | null;
  min: number | null;
  max: number | null;
}) {
  const monthOfDate = (date: Date | undefined) => {
    const day = toDay(date);
    return day === null ? null : monthOf(day);
  };
  const [own, setOwn] = useState<number | null>(() => monthOfDate(defaultMonth));

  const [seen, setSeen] = useState({ start, end });
  if (seen.start !== start || seen.end !== end) {
    setSeen({ start, end });
    if (own !== null && start !== null && monthOf(start) !== own) {
      if (end === null || monthOf(end) !== own) setOwn(monthOf(start));
    }
  }

  const auto = start ?? today;
  let fallback = auto === null ? null : monthOf(auto);
  if (fallback !== null && min !== null) fallback = Math.max(fallback, monthOf(min));
  if (fallback !== null && max !== null) fallback = Math.min(fallback, monthOf(max));
  const shown = monthOfDate(month) ?? own ?? fallback;

  const change = (next: number) => {
    setOwn(next);
    onMonthChange?.(fromDay(firstOfMonth(next)));
  };

  /** `setOwn` moves it without a word to the parent; `null` lets it follow again. */
  return [shown, change, setOwn] as const;
}
