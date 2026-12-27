/**
 * A value that is not a number, such as `done / total` before the total is known,
 * counts as none done. Base UI would call it unknown work and leave the bar
 * full; a Spinner is for that.
 */
export function finiteValue(value: number, min: number) {
  return Number.isFinite(value) ? value : min;
}

/**
 * The text of the figure while the ring shows `shown` of it, written as Base UI
 * writes `aria-valuetext`: a percentage, or the value in the caller's `format`.
 */
export function figureText(
  shown: number,
  { value, min, max, format, locale }: FigureOptions,
): string {
  if (!format) return new Intl.NumberFormat(locale, { style: 'percent' }).format(shown);
  const end = Math.min(Math.max(value, min), max);
  if (shown === filledShare(value, min, max)) {
    return new Intl.NumberFormat(locale, format).format(end);
  }
  // On the way there, no more decimals than the value it is going to.
  const decimals = String(end).split('.')[1]?.length ?? 0;
  const between = Number((min + shown * (max - min)).toFixed(decimals));
  return new Intl.NumberFormat(locale, format).format(between);
}

interface FigureOptions {
  value: number;
  min: number;
  max: number;
  format?: Intl.NumberFormatOptions;
  locale?: Intl.LocalesArgument;
}

/** How much of the track is filled, from 0 to 1, computed as Base UI does. */
export function filledShare(value: number, min: number, max: number) {
  return Math.min(Math.max(((value - min) * 100) / (max - min), 0), 100) / 100 || 0;
}
