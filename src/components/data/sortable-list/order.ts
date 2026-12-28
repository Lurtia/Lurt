// The arithmetic of a sortable list: which order to show and where a dragged
// item would land. No DOM here.

/**
 * The values of the items in the order to show them: `order` for those it names,
 * and each it does not name after the item it follows in `present`.
 */
export function reconcile(order: readonly string[], present: readonly string[]): string[] {
  const here = new Set(present);
  const result = order.filter((value) => here.has(value));
  const placed = new Set(result);
  present.forEach((value, index) => {
    if (placed.has(value)) return;
    const before = present[index - 1];
    result.splice(before === undefined ? 0 : result.indexOf(before) + 1, 0, value);
    placed.add(value);
  });
  return result;
}

/** A copy with the item at `from` moved to `to`. */
export function move<T>(items: readonly T[], from: number, to: number): T[] {
  const result = [...items];
  const [item] = result.splice(from, 1);
  if (item !== undefined) result.splice(to, 0, item);
  return result;
}

/** Where the items were laid out as the drag began. */
export interface Layout {
  tops: number[];
  heights: number[];
}

/** How far the item at `from` is from where it was once it sits at `to`. */
export function slotOffset({ tops, heights }: Layout, from: number, to: number) {
  if (to === from) return 0;
  // Moving down, it ends where the item it passes last used to end.
  return to > from
    ? tops[to]! + heights[to]! - heights[from]! - tops[from]!
    : tops[to]! - tops[from]!;
}

/** The index the item at `from` takes when it is drawn `offset` away. */
export function indexAt({ tops, heights }: Layout, from: number, offset: number) {
  const top = tops[from]! + offset;
  const bottom = top + heights[from]!;
  const middle = (index: number) => tops[index]! + heights[index]! / 2;
  for (let index = 0; index < from; index++) if (top < middle(index)) return index;
  for (let index = tops.length - 1; index > from; index--) if (bottom > middle(index)) return index;
  return from;
}

/** How far the item at `index` steps aside for the one moving from `from` to `to`. */
export function shiftOf({ tops, heights }: Layout, index: number, from: number, to: number) {
  if (index > from && index <= to) return -(tops[from + 1]! - tops[from]!);
  if (index < from && index >= to)
    return tops[from]! + heights[from]! - (tops[from - 1]! + heights[from - 1]!);
  return 0;
}
