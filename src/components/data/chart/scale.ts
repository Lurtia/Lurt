const numbers = new Intl.NumberFormat('en-US');

/** "12,480". One locale, so that a server and a browser write the same. */
export const formatNumber = (value: number) => numbers.format(value);

export const isValue = (value: unknown): value is number => Number.isFinite(value);

/** Rounds off what binary fractions leave behind: 0.30000000000000004. */
const tidy = (value: number) => Number(value.toPrecision(12));

const multipliers = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10];

/** The first round number at or above `rough`. */
function roundStep(rough: number, integer: boolean) {
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  for (const multiplier of multipliers) {
    const step = tidy(multiplier * magnitude);
    if (step >= tidy(rough) && (!integer || Number.isInteger(step))) return step;
  }
  return 10 * magnitude;
}

export interface Axis {
  min: number;
  max: number;
  ticks: number[];
}

/**
 * The lowest and the highest value, or zeroes for none. `Math.min(...values)`
 * overflows the stack for a long series.
 */
export function extent(values: readonly number[]): { min: number; max: number } {
  let min = values[0] ?? 0;
  let max = min;
  for (const value of values) {
    if (value < min) min = value;
    else if (value > max) max = value;
  }
  return { min, max };
}

/**
 * Round ticks around the values, about four steps of them. Whole values get
 * whole ticks. With `zero` the axis starts at zero, as bars and areas must.
 */
export function axis(values: readonly number[], { zero = true } = {}): Axis {
  const finite = values.filter(isValue);
  let { min, max } = extent(finite);
  if (zero) {
    min = Math.min(0, min);
    max = Math.max(0, max);
  }
  const integer = finite.every(Number.isInteger);
  if (min === max) {
    // Room around a single value, or above a column of zeroes.
    if (zero) max = min + 4;
    else [min, max] = [min - 2, max + 2];
  }
  const step = roundStep((max - min) / 4, integer);
  const from = Math.floor(tidy(min / step));
  const to = Math.ceil(tidy(max / step));
  const ticks = Array.from({ length: to - from + 1 }, (_, i) => tidy((from + i) * step));
  return { min: ticks[0]!, max: ticks.at(-1)!, ticks };
}

/** Where a value is along the axis, 0 to 1. */
export const along = (value: number, { min, max }: { min: number; max: number }) =>
  (value - min) / (max - min);

/** A fraction as a CSS percentage. */
export const percent = (fraction: number) => `${tidy(fraction * 100)}%`;
