// Where each row of a virtual list sits, and which of them are in view.

/**
 * The top of every row, and after them where one more would start. The list is
 * one `gap` shorter than the last of these.
 */
export function offsetsOf(count: number, sizeOf: (index: number) => number, gap: number) {
  const offsets = new Float64Array(count + 1);
  for (let index = 0; index < count; index++) {
    offsets[index + 1] = offsets[index]! + sizeOf(index) + gap;
  }
  return offsets;
}

export const heightOf = (offsets: Float64Array, gap: number) =>
  offsets.length > 1 ? offsets[offsets.length - 1]! - gap : 0;

/** The row at `y`: the last one that starts at or before it. */
export function indexAt(offsets: Float64Array, y: number) {
  let low = 0;
  let high = offsets.length - 2;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (offsets[middle]! <= y) low = middle;
    else high = middle - 1;
  }
  return Math.max(low, 0);
}

/** The first and last row to draw for a view from `start`, `height` tall. */
export function rangeOf(
  offsets: Float64Array,
  start: number,
  height: number,
  overscan: number,
): [number, number] {
  const count = offsets.length - 1;
  if (count === 0) return [0, -1];
  return [
    Math.max(indexAt(offsets, start) - overscan, 0),
    Math.min(indexAt(offsets, start + height) + overscan, count - 1),
  ];
}

export type ScrollAlign = 'auto' | 'start' | 'center' | 'end';

/**
 * The scroll position that shows a row from `top`, `size` tall, in a view of
 * `height` whose first `covered` pixels are under something else.
 */
export function scrollToShow(
  { top, size }: { top: number; size: number },
  { scroll, height, covered }: { scroll: number; height: number; covered: number },
  align: ScrollAlign,
) {
  const start = top - covered;
  const end = top + size - height;
  if (align === 'start') return start;
  if (align === 'end') return end;
  if (align === 'center') return (start + end) / 2;
  // A row taller than the view is shown from its start.
  if (scroll > start) return start;
  return scroll < end ? Math.min(end, start) : scroll;
}
