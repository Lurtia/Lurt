export type PaginationGap = 'start-gap' | 'end-gap';

/**
 * The first and last page, a window around the current one, and a gap for
 * whatever is skipped. A gap that would hide a single page shows that page.
 */
export function paginationRange(
  page: number,
  count: number,
  siblingCount = 1,
): (number | PaginationGap)[] {
  const width = 2 * siblingCount + 1;
  const start = Math.max(1, Math.min(page - siblingCount, count - width + 1));
  const end = Math.min(count, start + width - 1);
  const window = Array.from({ length: end - start + 1 }, (_, index) => start + index);

  const items: (number | PaginationGap)[] = [];
  let last = 0;
  for (const next of new Set([1, ...window, count])) {
    if (next - last === 2) items.push(last + 1);
    else if (next - last > 2) items.push(next <= page ? 'start-gap' : 'end-gap');
    items.push(next);
    last = next;
  }
  return items;
}
