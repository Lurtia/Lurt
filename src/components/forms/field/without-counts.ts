/**
 * A message with each number, and the word it counts, blanked out, to tell
 * whether it is still the same message. The browser's "you are using 2
 * characters" changes on every key: it must not blink or be read out again.
 */
export const withoutCounts = (message: string) => message.replace(/\d+\s*\S*/g, '#');
