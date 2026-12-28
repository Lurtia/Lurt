// The arithmetic of times of day. A time is "HH:mm" on a 24-hour clock, as the
// value of an <input type="time">; in here it is minutes since midnight. No
// 'use client': nothing here needs a browser.

export interface TimeLimits {
  /** The earliest time, as "HH:mm". */
  min?: string | undefined;
  /** The latest time. Before `min`, the range runs over midnight. */
  max?: string | undefined;
  /** True for a time that cannot be picked, such as a lunch break. */
  isTimeDisabled?: ((time: string) => boolean) | undefined;
}

const day = 24 * 60;

/** Minutes since midnight, or `null` for what is not a time. Seconds are dropped. */
export function toMinutes(time: string | null | undefined): number | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/.exec(time ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

const two = (value: number) => String(value).padStart(2, '0');

export function fromMinutes(minutes: number): string {
  return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
}

/** Whether a time is before or after the range, `null` inside it. */
export function outOfRange(minutes: number, { min, max }: TimeLimits): 'under' | 'over' | null {
  const low = toMinutes(min);
  const high = toMinutes(max);
  if (low !== null && high !== null && low > high) {
    if (minutes >= low || minutes <= high) return null;
    // Between the two ends: it belongs to the nearer one.
    return minutes - high < low - minutes ? 'over' : 'under';
  }
  if (low !== null && minutes < low) return 'under';
  if (high !== null && minutes > high) return 'over';
  return null;
}

export function isAllowed(minutes: number, limits: TimeLimits): boolean {
  return outOfRange(minutes, limits) === null && !limits.isTimeDisabled?.(fromMinutes(minutes));
}

/** The minutes of an hour that a step offers, and any others to be shown. */
export function minuteList(step: number, extra: readonly number[] = []): number[] {
  const size = Math.min(60, Math.max(1, Math.round(step) || 1));
  const list = new Set<number>(extra);
  for (let minute = 0; minute < 60; minute += size) list.add(minute);
  return [...list].sort((a, b) => a - b);
}

/** Every allowed time of the day on the grid of `minutes`. */
export function allowedTimes(limits: TimeLimits, minutes: readonly number[]): number[] {
  const times: number[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (const minute of minutes) {
      if (isAllowed(hour * 60 + minute, limits)) times.push(hour * 60 + minute);
    }
  }
  return times;
}

/**
 * `wanted` if it is allowed, else the allowed time nearest to it, one in the
 * same hour first. With none allowed, `wanted`.
 */
export function nearestAllowed(
  wanted: number,
  limits: TimeLimits,
  minutes: readonly number[],
): number {
  if (isAllowed(wanted, limits)) return wanted;
  const times = allowedTimes(limits, minutes);
  const sameHour = times.filter((time) => Math.floor(time / 60) === Math.floor(wanted / 60));
  // Around midnight only where the range does.
  const low = toMinutes(limits.min);
  const high = toMinutes(limits.max);
  const wraps = low !== null && high !== null && low > high;
  const distance = (time: number) => {
    const apart = Math.abs(time - wanted);
    return wraps ? Math.min(apart, day - apart) : apart;
  };
  let best = wanted;
  let nearest = Infinity;
  for (const time of sameHour.length > 0 ? sameHour : times) {
    if (distance(time) < nearest) {
      best = time;
      nearest = distance(time);
    }
  }
  return best;
}

/** Where a picker without a value stands: at `min`, else at noon. */
export function startTime(limits: TimeLimits, minutes: readonly number[]): number {
  return nearestAllowed(toMinutes(limits.min) ?? 12 * 60, limits, minutes);
}
