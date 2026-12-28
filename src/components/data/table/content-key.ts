import { isValidElement } from 'react';

// How a thing looks or behaves, not what it says.
const skipped = new Set(['className', 'style', 'ref', 'id', '_owner']);

/**
 * What a node says, as a string: another string means new content to fade in.
 * Only text and numbers count, so a button that starts loading stays the same
 * button, with its focus.
 */
export function contentKey(value: unknown, depth = 0): string {
  if (typeof value === 'string' || typeof value === 'number') return `${value}|`;
  if (value instanceof Date) return `${value.getTime()}|`;
  if (!value || typeof value !== 'object' || depth > 8) return '';
  const inner: unknown = isValidElement(value) ? value.props : value;
  // Plain objects and lists only: anything else may point anywhere.
  const prototype = Object.getPrototypeOf(inner) as unknown;
  if (!Array.isArray(inner) && prototype !== Object.prototype && prototype !== null) return '';
  return Object.entries(inner as object)
    .map(([name, part]) => (skipped.has(name) ? '' : contentKey(part, depth + 1)))
    .join('');
}
