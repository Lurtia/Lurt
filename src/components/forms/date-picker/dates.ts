// Calendar days as whole numbers: days since 1 January 1970 of the proleptic
// Gregorian calendar. All the arithmetic is on integers, so no time zone and no
// daylight saving can shift a day. A `Date` is read and made only at the edges,
// by its local year, month and day.

const length = 86_400_000;

export const mod = (value: number, by: number) => ((value % by) + by) % by;

/** `month` counts from 0, and either of it and `date` may run over, as in `Date`. */
export function dayOf(year: number, month: number, date: number) {
  // Not Date.UTC, which takes the years 0 to 99 for 1900 to 1999.
  const at = new Date(0);
  at.setUTCFullYear(year, month, date);
  return Math.round(at.getTime() / length);
}

/** The moment to format a day from, in the UTC time zone. */
export const instantOf = (day: number) => new Date(day * length);

export function dayParts(day: number) {
  const at = instantOf(day);
  return { year: at.getUTCFullYear(), month: at.getUTCMonth(), date: at.getUTCDate() };
}

/** The day a `Date` falls on where this runs, or `null` for none or an invalid one. */
export function toDay(date: Date | null | undefined): number | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  return dayOf(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * A `Date` at the start of that day where this runs: midnight, or the first
 * hour there is where the clocks skip it.
 */
export function fromDay(day: number) {
  const { year, month, date } = dayParts(day);
  const result = new Date(2000, 0, 1);
  result.setFullYear(year, month, date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/**
 * Whether a range from one day to the other has in it a day that is turned
 * down, its ends counted.
 */
export function runsOver(
  from: number,
  to: number,
  isDisabledDay: ((day: number) => boolean) | undefined,
) {
  if (!isDisabledDay) return false;
  for (let day = Math.min(from, to); day <= Math.max(from, to); day++) {
    if (isDisabledDay(day)) return true;
  }
  return false;
}

/** `2026-12-31`, the form a date is submitted in. */
export function isoDay(day: number) {
  const { year, month, date } = dayParts(day);
  const pad = (value: number, size = 2) => String(value).padStart(size, '0');
  return `${pad(year, 4)}-${pad(month + 1)}-${pad(date)}`;
}

/** 0 for Sunday to 6 for Saturday, as `Date.getDay`. */
export const weekdayOf = (day: number) => mod(day + 4, 7);

/** Months since January of the year 0, so that months compare and count as numbers. */
export function monthOf(day: number) {
  const { year, month } = dayParts(day);
  return year * 12 + month;
}

export const firstOfMonth = (month: number) => dayOf(Math.floor(month / 12), mod(month, 12), 1);

export const daysInMonth = (month: number) => firstOfMonth(month + 1) - firstOfMonth(month);

/** The same day of another month, or its last one where there is no such day. */
export function addMonths(day: number, count: number) {
  const month = monthOf(day) + count;
  return firstOfMonth(month) + Math.min(dayParts(day).date, daysInMonth(month)) - 1;
}

export const startOfWeek = (day: number, weekStartsOn: number) =>
  day - mod(weekdayOf(day) - weekStartsOn, 7);

/** The weeks a month touches, four to six, each of seven days. */
export function weeksOf(month: number, weekStartsOn: number) {
  const first = startOfWeek(firstOfMonth(month), weekStartsOn);
  const count = Math.ceil((firstOfMonth(month + 1) - first) / 7);
  return Array.from({ length: count }, (_, week) =>
    Array.from({ length: 7 }, (_, index) => first + week * 7 + index),
  );
}
