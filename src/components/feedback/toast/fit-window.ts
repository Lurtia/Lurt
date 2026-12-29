/** What is left free at both ends of the window, and between two toasts. */
const inset = 16;

interface Stacked {
  id: string;
  height?: number;
  limited?: boolean;
  transitionStatus?: string;
}

/**
 * The toasts there is no room for in the window, which wait out of sight. The
 * front one is always shown. One on its way out stays as it was.
 */
export function outOfRoom(
  toasts: readonly Stacked[],
  /** The box inside the viewport. The viewport has no height: it marks the edge. */
  box: HTMLElement,
  top: boolean,
  before: ReadonlySet<string>,
): ReadonlySet<string> {
  const screen = box.ownerDocument.documentElement.clientHeight;
  const edge = box.parentElement!.getBoundingClientRect();
  const room = (top ? screen - edge.top : edge.bottom) - inset;

  // As the toasts are spaced, which follows --lurt-spacing.
  const gap = parseFloat(getComputedStyle(box).rowGap) || 12;

  const out = new Set<string>();
  let taken = 0;
  for (const { id, height = 0, limited, transitionStatus } of toasts) {
    if (transitionStatus === 'ending') {
      if (before.has(id)) out.add(id);
      continue;
    }
    if (limited) continue;
    // Without a layout, as in jsdom, there is nothing to fit into.
    if (screen && taken && taken + height > room) out.add(id);
    taken += height + gap;
  }
  const same = out.size === before.size && [...out].every((id) => before.has(id));
  return same ? before : out;
}

/**
 * A message too long for the window scrolls in its toast: with the wheel, the
 * keyboard or a finger, which then drags the text rather than the toast.
 */
export function markScrolling(box: HTMLElement) {
  for (const text of box.querySelectorAll<HTMLElement>('[data-message] > span > :not([inert])')) {
    const scrolls = text.scrollHeight > text.clientHeight + 1;
    text.toggleAttribute('data-scrolls', scrolls);
    text.toggleAttribute('data-base-ui-swipe-ignore', scrolls);
    if (scrolls) text.tabIndex = 0;
    else text.removeAttribute('tabindex');
  }
}
