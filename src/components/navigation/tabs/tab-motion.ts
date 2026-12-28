// Tabs and panels that are added or removed. The caller just stops rendering
// them, so what React takes out goes back in as a picture of itself, which
// leaves on the motion tokens: a tab folds shut sideways, a panel fades.

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/**
 * Makes an element React has taken out into a picture of itself: out of reach,
 * unannounced, and no longer found or submitted as what it was.
 */
function picture(element: HTMLElement) {
  element.inert = true;
  element.setAttribute('aria-hidden', 'true');
  element.setAttribute('data-leaving', '');
  for (const node of [element, ...element.querySelectorAll('[id], [name]')]) {
    node.removeAttribute('id');
    node.removeAttribute('name');
  }
  for (const node of [element, ...element.querySelectorAll('[role="tab"]')]) {
    node.removeAttribute('role');
  }
  element.removeAttribute('data-indicator');
}

/** The elements among what a mutation took out, with where each one was. */
function takenOut(records: MutationRecord[], wanted: (record: MutationRecord) => boolean) {
  const out: { element: HTMLElement; parent: Element; next: Node | null }[] = [];
  for (const record of records) {
    if (record.type !== 'childList' || !wanted(record)) continue;
    for (const node of record.removedNodes) {
      // Still connected: only moved. Marked: a picture that has faded out.
      if (!(node instanceof HTMLElement) || node.isConnected) continue;
      if (node.hasAttribute('data-leaving')) continue;
      out.push({ element: node, parent: record.target as Element, next: record.nextSibling });
    }
  }
  // Last first, so that each finds the sibling it was in front of.
  return out.reverse();
}

function putBack({ element, parent, next }: ReturnType<typeof takenOut>[number]) {
  parent.insertBefore(element, next?.parentNode === parent ? next : null);
}

const removeAfter = (element: HTMLElement, animation: Animation) => {
  animation.finished.then(
    () => element.remove(),
    () => {},
  );
};

/**
 * Fades out the panels that were removed while they were showing, and fades in
 * one that was added already showing, which Base UI mounts without a transition.
 */
export function fadePanels(root: HTMLElement, records: MutationRecord[]) {
  if (typeof root.animate !== 'function') return;
  const own = (record: MutationRecord) =>
    (record.target as Element).closest('[data-tabs]') === root;
  const fade = (element: Element, keyframes: Keyframe[], fill: FillMode) =>
    element.animate(keyframes, { ...motionTiming(root, 'quick', 'standard'), fill });

  for (const record of records) {
    if (record.type !== 'childList' || !own(record)) continue;
    for (const node of record.addedNodes) {
      if (!(node instanceof HTMLElement) || node.getAttribute('role') !== 'tabpanel') continue;
      if (node.hasAttribute('inert') || node.hidden || !node.isConnected) continue;
      // With a starting style it transitions by itself.
      if (node.hasAttribute('data-starting-style')) continue;
      fade(node, [{ opacity: 0 }, { opacity: 1 }], 'none');
    }
  }

  for (const removed of takenOut(records, own)) {
    const { element } = removed;
    // Inert: closed and on its way out already. Hidden: nothing to see.
    const closing = element.hasAttribute('inert');
    if (element.getAttribute('role') !== 'tabpanel' || closing || element.hidden) continue;
    picture(element);
    putBack(removed);
    removeAfter(element, fade(element, [{ opacity: 1 }, { opacity: 0 }], 'forwards'));
  }
}

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Where an element is drawn, in the coordinates the indicator is placed in. */
function boxIn(list: HTMLElement, element: Element): Box {
  const outer = list.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  return {
    left: inner.left - outer.left + list.scrollLeft - list.clientLeft,
    top: inner.top - outer.top + list.scrollTop - list.clientTop,
    width: inner.width,
    height: inner.height,
  };
}

const childrenOf = (list: HTMLElement) =>
  Array.from(list.children).filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement &&
      !child.hasAttribute('data-indicator') &&
      !child.hasAttribute('data-leaving'),
  );
const indicatorOf = (list: HTMLElement) =>
  list.querySelector<HTMLElement>(':scope > [data-indicator]');
const selectedOf = (list: HTMLElement) =>
  list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');

/** A tab folded shut, and as it is laid out. */
function fold(tab: HTMLElement, width: number, gap: number): [Keyframe, Keyframe] {
  const { opacity = '1', paddingInlineStart, paddingInlineEnd } = getComputedStyle(tab);
  // The label is cut off at its end, never squeezed or ellipsized.
  const clipped = { minWidth: '0px', overflow: 'clip', justifyContent: 'flex-start' };
  return [
    {
      ...clipped,
      width: '0px',
      paddingInlineStart: '0px',
      paddingInlineEnd: '0px',
      marginInlineStart: `${-gap}px`,
      opacity: 0,
    },
    {
      ...clipped,
      width: `${width}px`,
      paddingInlineStart,
      paddingInlineEnd,
      marginInlineStart: '0px',
      opacity: opacity || '1',
    },
  ];
}

const placed = (box: Box): Keyframe => ({
  translate: `${box.left}px ${box.top}px`,
  width: `${box.width}px`,
  height: `${box.height}px`,
});

/**
 * Slides the indicator from `from` to where the selected tab is going to be, in
 * step with the tabs around it. Base UI and a CSS transition cannot: they would
 * measure and chase the tab on its way. So call it while the list is laid out as
 * it will end up. Returns how to stop, handing over to the transition.
 */
function slide(list: HTMLElement, from: Box, timing: KeyframeAnimationOptions) {
  const indicator = indicatorOf(list);
  const tab = selectedOf(list);
  if (!indicator || !tab) return;
  const { style } = indicator;

  // What Base UI writes for a tab there, which it may not have done yet for one
  // that has just been added.
  const place = () => {
    for (const [name, value] of Object.entries(boxIn(list, tab))) {
      style.setProperty(`--active-tab-${name}`, `${value}px`);
    }
  };
  style.transitionProperty = 'opacity';
  place();
  // It hides the indicator of a tab with no width, as an added one starts out.
  const show = () => {
    if (indicator.hidden) indicator.hidden = false;
  };
  show();
  const shown = new MutationObserver(show);
  shown.observe(indicator, { attributeFilter: ['hidden'] });
  const animation = indicator.animate([placed(from), placed(boxIn(list, indicator))], timing);

  let over = false;
  const release = () => {
    if (over) return;
    over = true;
    shown.disconnect();
    // Held where it is while the transition comes back, which then carries on.
    Object.assign(style, placed(boxIn(list, indicator)));
    animation.cancel();
    if (selectedOf(list) === tab) place();
    indicator.getBoundingClientRect();
    style.transitionProperty = '';
    style.translate = style.width = style.height = '';
  };
  animation.finished.then(release, () => {});
  return release;
}

/**
 * Fades the indicator out where it was when no tab is selected any more, and in
 * again with the next selection. Base UI only takes it away and puts it back.
 * Returns what to call when the list has changed.
 */
export function createIndicatorFade(list: HTMLElement) {
  let drawn: HTMLElement | undefined;
  let selected = selectedOf(list) !== null;
  let painted = false;
  requestAnimationFrame(() => {
    painted = true;
  });

  return () => {
    const indicator = indicatorOf(list);
    const has = selectedOf(list) !== null;
    if (typeof list.animate === 'function' && has !== selected && painted) {
      const timing = motionTiming(list, 'base', 'standard');
      if (has) indicator?.animate([{ opacity: 0 }, { opacity: 1 }], timing);
      else if (drawn) {
        const ghost = drawn.cloneNode() as HTMLElement;
        picture(ghost);
        list.append(ghost);
        const frames = [{ opacity: 1 }, { opacity: 0 }];
        removeAfter(ghost, ghost.animate(frames, { ...timing, fill: 'forwards' }));
      }
    }
    selected = has;
    if (indicator && !indicator.hidden) drawn = indicator.cloneNode() as HTMLElement;
  };
}

/**
 * Folds tabs in and out of a list. `take` notes what is on screen, before the
 * list changes; `apply` then animates the difference.
 */
export function createTabMotion(list: HTMLElement) {
  let widths = new Map<Element, number>();
  let boxes = new Map<Element, Box>();
  let indicator: Box | undefined;
  let scrolled = 0;
  let release: (() => void) | undefined;
  const glides = new WeakMap<Element, Animation>();

  // Tabs put in another order slide to their new places, as the indicator does.
  const reorder = (records: MutationRecord[]) => {
    const moved = records.some(
      (record) =>
        record.type === 'childList' &&
        record.target === list &&
        // Taken out and put back in: the same element, not a new or a leaving one.
        Array.from(record.addedNodes).some(
          (node) => boxes.has(node as Element) && !(node as Element).hasAttribute('data-leaving'),
        ),
    );
    if (!moved || typeof list.animate !== 'function' || prefersReducedMotion()) return;
    const timing = motionTiming(list, 'base', 'standard');
    for (const child of childrenOf(list)) glides.get(child)?.cancel();
    // Before the tabs set off, so that it heads for where the selected one ends up.
    // Base UI, measuring a tab on its way, would leave it behind.
    release?.();
    release = indicator ? slide(list, indicator, timing) : undefined;
    for (const child of childrenOf(list)) {
      const from = boxes.get(child)!.left - boxIn(list, child).left;
      if (Math.abs(from) < 0.5) continue;
      glides.set(child, child.animate([{ translate: `${from}px` }, { translate: '0px' }], timing));
    }
    take();
  };

  const take = () => {
    const children = childrenOf(list);
    boxes = new Map(children.map((child) => [child, boxIn(list, child)]));
    widths = new Map(children.map((child) => [child, child.getBoundingClientRect().width]));
    const drawn = indicatorOf(list);
    indicator = drawn && !drawn.hidden ? boxIn(list, drawn) : undefined;
    scrolled = list.scrollLeft;
  };

  /** True if tabs came or went: whoever scrolls the list waits for `settled`. */
  const apply = (records: MutationRecord[], settled: () => void) => {
    const removed = takenOut(records, (record) => record.target === list).filter(({ element }) =>
      boxes.has(element),
    );
    const added = childrenOf(list).filter((child) => !boxes.has(child));
    if (removed.length === 0 && added.length === 0) {
      reorder(records);
      return false;
    }
    if (typeof list.animate !== 'function') {
      take();
      return false;
    }

    const still = prefersReducedMotion();
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    const timing = motionTiming(list, 'base', 'standard');
    const running: Animation[] = [];

    // The removed tabs are still out of the list: it is laid out as it ends up.
    release?.();
    release = !still && indicator ? slide(list, indicator, timing) : undefined;

    for (const item of removed) {
      const { element } = item;
      const box = boxes.get(element)!;
      const width = widths.get(element)!;
      picture(element);
      putBack(item);
      let animation: Animation;
      if (still) {
        // Out of the row at once, and it fades where it was.
        Object.assign(element.style, {
          position: 'absolute',
          margin: '0',
          left: `${box.left}px`,
          top: `${box.top}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
        });
        animation = element.animate([{ opacity: 1 }, { opacity: 0 }], {
          ...motionTiming(list, 'quick', 'standard'),
          fill: 'forwards',
        });
      } else {
        const [shut, open] = fold(element, width, gap);
        animation = element.animate([open, shut], { ...timing, fill: 'forwards' });
      }
      removeAfter(element, animation);
      running.push(animation);
    }

    for (const element of added) {
      running.push(
        element.animate(
          still
            ? [{ opacity: 0 }, { opacity: 1 }]
            : fold(element, element.getBoundingClientRect().width, gap),
          timing,
        ),
      );
    }

    // A shorter list had pulled its scroll back at once, before the tabs folded.
    if (list.scrollLeft !== scrolled) list.scrollTo?.({ left: scrolled, behavior: 'instant' });
    void Promise.allSettled(running.map((animation) => animation.finished)).then(settled);
    take();
    return true;
  };

  return { take, apply, stop: () => release?.() };
}
