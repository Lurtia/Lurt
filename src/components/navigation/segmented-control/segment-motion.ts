// Segments joining, leaving and changing their label, animated from JavaScript:
// none of it is a change of style that CSS could transition.

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** What the group last knew about itself, for the segments that join it. */
export interface GroupState {
  /** It has rendered once: a segment that mounts from now on grows in. */
  started: boolean;
  /** It showed no segment, so one that joins brings the track with it. */
  empty: boolean;
}

/** The fade of a track that the last segment is leaving. */
const fading = new WeakMap<Element, Animation>();

const canMove = (element: HTMLElement) =>
  typeof element.animate === 'function' && element.offsetWidth > 0;

/** The box of a segment as it looks now, part of the way through a change or not. */
function boxOf(element: HTMLElement): Keyframe {
  const style = getComputedStyle(element);
  return {
    width: style.width,
    minWidth: style.minWidth,
    flexGrow: style.flexGrow,
    paddingInlineStart: style.paddingInlineStart,
    paddingInlineEnd: style.paddingInlineEnd,
    marginInlineEnd: style.marginInlineEnd,
    opacity: style.opacity,
  };
}

/** No width, and the gap closed with it. */
function folded(group: HTMLElement): Keyframe {
  const gap = parseFloat(getComputedStyle(group).columnGap) || 0;
  return {
    width: '0px',
    minWidth: '0px',
    flexGrow: '0',
    paddingInlineStart: '0px',
    paddingInlineEnd: '0px',
    marginInlineEnd: `${-gap}px`,
    opacity: '0',
  };
}

/**
 * Holds the icon and label at their size while the segment changes width, so
 * that its edge clips them and no text rewraps. Returns how to let them go.
 */
function hold(element: HTMLElement) {
  const parts = [...element.children] as HTMLElement[];
  const widths = parts.map((part) => getComputedStyle(part).width);
  const before = parts.map((part) => [part.style.width, part.style.flexShrink] as const);
  parts.forEach((part, index) => {
    part.style.width = widths[index]!;
    part.style.flexShrink = '0';
  });
  element.dataset.moving = '';
  return () => {
    delete element.dataset.moving;
    parts.forEach((part, index) => {
      [part.style.width, part.style.flexShrink] = before[index]!;
    });
  };
}

/**
 * A segment that joined a control already on screen grows and fades in. A track
 * that had none only fades in: there is nothing for its segments to push aside.
 */
export function enterSegment(element: HTMLElement, state: GroupState) {
  const group = element.closest<HTMLElement>('[role=radiogroup]');
  if (!group) return;
  // The same option on its way out: carry on from where its copy is.
  const copy = [...group.querySelectorAll<HTMLElement>('[data-leaving]')].find(
    (node) => node.dataset.leaving === element.dataset.segment,
  );
  const from = copy && boxOf(copy);
  copy?.remove();
  fading.get(group)?.cancel();
  if (!canMove(element)) return;

  const timing = motionTiming(element, 'base', 'standard');
  if (state.empty) {
    group.animate([{ opacity: 0 }, { opacity: 1 }], timing);
    return;
  }
  if (prefersReducedMotion()) {
    element.animate([{ opacity: from?.opacity ?? 0 }, { opacity: boxOf(element).opacity }], timing);
    return;
  }
  const to = boxOf(element);
  const release = hold(element);
  void element.animate([from ?? folded(group), to], timing).finished.then(release, () => {});
}

/** The label a segment last showed, and the width it needed for it. */
export interface Label {
  text: string;
  width: number;
}

const resizing = new WeakMap<Element, { animation: Animation; release: () => void }>();

/**
 * Call after every render of a segment: a new label eases it from the width it
 * had to the one it needs now. Returns what to pass in next time.
 */
export function easeLabel(element: HTMLElement, last: Label | undefined): Label {
  const text = element.textContent ?? '';
  const running = resizing.get(element);
  if (!last || last.text === text) {
    // Part of the way through a change its width says nothing.
    const moving = running || element.dataset.moving !== undefined;
    return { text, width: last && moving ? last.width : element.offsetWidth };
  }
  const from = running ? element.offsetWidth : last.width;
  running?.animation.cancel();
  running?.release();
  resizing.delete(element);
  const width = element.offsetWidth;
  // A segment that is still joining is measured by its own animation.
  // No width before means it was in a hidden panel: there is nothing to ease from.
  const eases = from > 0 && width !== from && element.dataset.moving === undefined;
  if (eases && canMove(element) && !prefersReducedMotion()) {
    const to = boxOf(element);
    const release = hold(element);
    const animation = element.animate(
      [{ ...to, minWidth: '0px', width: `${from}px` }, to],
      motionTiming(element, 'base', 'standard'),
    );
    resizing.set(element, { animation, release });
    void animation.finished.then(
      () => {
        resizing.delete(element);
        release();
      },
      () => {},
    );
  }
  return { text, width };
}

/**
 * Call while a segment that is being removed is still in place. A copy that
 * cannot be reached takes its spot, folds and fades away; the radio itself is
 * gone at once. Returns the copy.
 */
export function leaveSegment(element: HTMLElement) {
  const group = element.closest<HTMLElement>('[role=radiogroup]');
  if (!group || !canMove(element)) return undefined;

  const from = boxOf(element);
  const copy = element.cloneNode(true) as HTMLElement;
  for (const name of ['id', 'role', 'name', 'tabindex', 'aria-checked', 'aria-label']) {
    copy.removeAttribute(name);
  }
  copy.dataset.leaving = element.dataset.segment;
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  element.after(copy);
  hold(copy);

  queueMicrotask(() => {
    // Not removed after all, only hidden or run twice by Strict Mode.
    if (element.isConnected || !group.isConnected) return copy.remove();
    if (!copy.isConnected) return;
    // The pill moves to the new selection, and the label it leaves eases back.
    if (group.querySelector('[data-checked]:not([data-leaving])')) {
      copy.removeAttribute('data-checked');
    }
    const timing: KeyframeAnimationOptions = {
      ...motionTiming(copy, 'quick', 'exit'),
      fill: 'forwards',
    };
    // The track goes with its last segment, all of a piece.
    const last = !group.querySelector('[role=radio]');
    if (last) fading.set(group, group.animate([{ opacity: 1 }, { opacity: 0 }], timing));
    const to = last || prefersReducedMotion() ? { opacity: '0' } : folded(group);
    void copy.animate([from, to], timing).finished.then(
      () => {
        copy.remove();
        fading.get(group)?.cancel();
      },
      () => {},
    );
  });
  return copy;
}
