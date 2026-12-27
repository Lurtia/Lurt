/**
 * A value that is not a number, such as `done / total` before the total is known,
 * counts as none done. Base UI would call it unknown work and leave the bar
 * full; a Spinner is for that.
 */
export function finiteValue(value: number, min: number) {
  return Number.isFinite(value) ? value : min;
}

/** How much of the track is filled, from 0 to 1, computed as Base UI does. */
export function filledShare(value: number, min: number, max: number) {
  return Math.min(Math.max(((value - min) * 100) / (max - min), 0), 100) / 100 || 0;
}
