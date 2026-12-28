/** Every item of the list, without those of an accordion nested in one of them. */
const itemsOf = (list: Element) => [...list.querySelectorAll(':scope > [data-list-key]')];

const titleOf = (item: Element) =>
  item.querySelector<HTMLButtonElement>(':scope > [data-slot=accordion-header] > button');

/**
 * Moves focus off something that is going away: to the title of its item, else
 * to the nearest title that can take it, else to the list itself, so that it
 * never falls back to the page.
 */
export function focusNear(
  list: HTMLElement,
  item: Element,
  gone: (item: Element) => boolean = () => false,
) {
  const items = itemsOf(list);
  const at = items.indexOf(item);
  const nearest = [item, ...items.slice(at + 1), ...items.slice(0, Math.max(at, 0)).reverse()];
  for (const other of nearest) {
    const title = gone(other) ? null : titleOf(other);
    if (title && !title.disabled) {
      title.focus();
      return;
    }
  }
  if (!list.hasAttribute('tabindex')) {
    list.tabIndex = -1;
    list.addEventListener('blur', () => list.removeAttribute('tabindex'), { once: true });
  }
  list.focus();
}
