/** What a digit typed after `buffer` makes of a part that goes from `min` to `max`. */
export function typeDigit(
  buffer: string,
  digit: string,
  min: number,
  max: number,
): { value: number | null; buffer: string; done: boolean } {
  const text = buffer + digit;
  const number = Number(text);
  if (text.length > 1) {
    // Too much for the part: the digit starts again.
    if (number > max || number < min) return typeDigit('', digit, min, max);
    return { value: number, buffer: '', done: true };
  }
  // No second digit can follow, as in "3" for an hour.
  const done = number * 10 > max && number >= min;
  return { value: number >= min ? number : null, buffer: done ? '' : text, done };
}
