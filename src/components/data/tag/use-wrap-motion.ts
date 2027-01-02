'use client';

// Motion for a wrapping row. An item that leaves is taken out of the flow where
// it is and fades there, the others glide from where they were to where they are
// now, and the row eases to its new size. CSS cannot do any of the three.

import { useLayoutEffect, useRef, type RefObject } from 'react';

import { activeElementOf } from '../../../lib/has-focus';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { focusElsewhere } from '../../feedback/alert/focus-elsewhere';

interface Spot {
  x: number;
  y: number;
}

interface Item {
  element: HTMLElement;
  state: 'shown' | 'leaving' | 'gone';
  /** Fading in or out. */
  fade?: Animation | undefined;
  move?: Animation | undefined;
  /** Where it was last laid out. */
  spot: Spot;
}

const itemsOf = (row: HTMLElement) => row.querySelectorAll<HTMLElement>(':scope > [data-tag-item]');

const laidOut = (element: HTMLElement): Spot => ({ x: element.offsetLeft, y: element.offsetTop });

const marginEnd = (element: HTMLElement) =>
  parseFloat(getComputedStyle(element).marginInlineEnd) || 0;

interface Box extends Spot {
  /** With the end margin, which is how the width eases. */
  width: number;
  height: number;
}

const boxOf = (row: HTMLElement): Box => ({
  ...laidOut(row),
  width: row.offsetWidth + marginEnd(row),
  height: row.offsetHeight,
});

/** How far a running move draws the element from where it is laid out. */
function shift(element: HTMLElement): Spot {
  const [x = '', y = ''] = (getComputedStyle(element).translate || '').split(' ');
  return { x: parseFloat(x) || 0, y: parseFloat(y) || 0 };
}

const focusTarget = 'button:not(:disabled), a[href], input, [tabindex]:not([tabindex="-1"])';

const animated = (element: HTMLElement) => typeof element.animate === 'function';

function move(item: Item, from: Spot, to: Spot) {
  item.move?.cancel();
  item.move = undefined;
  const x = from.x - to.x;
  const y = from.y - to.y;
  if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) return;
  item.move = item.element.animate(
    [{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }],
    motionTiming(item.element, 'base', 'standard'),
  );
}

/** Takes an item out of the flow, where it is drawn, so the others can close up. */
function lift(element: HTMLElement, at: Spot, width: string) {
  Object.assign(element.style, {
    position: 'absolute',
    left: `${at.x}px`,
    top: `${at.y}px`,
    width,
    maxWidth: 'none',
    margin: '0',
  });
}

function drop(element: HTMLElement) {
  Object.assign(element.style, {
    position: '',
    left: '',
    top: '',
    width: '',
    maxWidth: '',
    margin: '',
  });
}

function fadeIn(item: Item, from: Keyframe) {
  const still = prefersReducedMotion();
  item.fade = item.element.animate(
    [from, { opacity: 1, ...(still ? {} : { scale: '1' }) }],
    motionTiming(item.element, 'quick', 'enter'),
  );
}

const hidden = (): Keyframe =>
  prefersReducedMotion() ? { opacity: 0 } : { opacity: 0, scale: '0.9' };

const current = (element: HTMLElement): Keyframe => {
  const { opacity, scale } = getComputedStyle(element);
  return {
    opacity: opacity || '1',
    ...(prefersReducedMotion() ? {} : { scale: scale && scale !== 'none' ? scale : '1' }),
  };
};

export function useWrapMotion(
  ref: RefObject<HTMLDivElement | null>,
  onGone: (key: string, removed: boolean) => void,
) {
  const items = useRef<Map<string, Item> | null>(null);
  /** The row as it was last laid out. */
  const size = useRef<Box>({ x: 0, y: 0, width: 0, height: 0 });
  const resize = useRef<Animation | null>(null);
  const before = useRef(new Map<string, { spot: Spot; width: string }>());
  const beforeBox = useRef(size.current);
  /** The width there is for the row: a new one rewraps it at once. */
  const room = useRef(0);
  const gone = useRef(onGone);

  /** Read just before React changes the row. */
  const measure = () => {
    const row = ref.current;
    if (!row) return;
    beforeBox.current = boxOf(row);
    before.current = new Map(
      Array.from(itemsOf(row), (element) => {
        const spot = laidOut(element);
        const by = shift(element);
        return [
          element.dataset.tagKey!,
          { spot: { x: spot.x + by.x, y: spot.y + by.y }, width: getComputedStyle(element).width },
        ];
      }),
    );
  };

  /**
   * Eases the row from the size it had on screen to the one it has now, and says
   * how far that draws it from where it was. The width eases as a margin after
   * the row, so what follows it moves along while its own lines stay as they are
   * going to be.
   */
  const ease = (row: HTMLElement, from: Box): Spot => {
    resize.current?.cancel();
    resize.current = null;
    const to = boxOf(row);
    size.current = to;
    const width = Math.abs(from.width - to.width) >= 0.5;
    const height = Math.abs(from.height - to.height) >= 0.5;
    if (!animated(row) || prefersReducedMotion() || (!width && !height)) return { x: 0, y: 0 };
    const style = getComputedStyle(row);
    const margin = marginEnd(row);
    const frame = (box: Box): Keyframe => ({
      ...(height ? { height: `${box.height}px` } : {}),
      ...(width
        ? { width: style.width, marginInlineEnd: `${margin + box.width - to.width}px` }
        : {}),
    });
    resize.current = row.animate([frame(from), frame(to)], motionTiming(row, 'base', 'standard'));
    return { x: row.offsetLeft - from.x, y: row.offsetTop - from.y };
  };

  useLayoutEffect(() => {
    gone.current = onGone;
    const row = ref.current;
    if (!row) return;
    const previous = items.current;
    // Nothing to see where the row is not rendered, as in a hidden panel.
    const rendered = row.offsetWidth > 0;
    const next = new Map<string, Item>();
    const leaving: Item[] = [];
    const elements = Array.from(itemsOf(row));
    const stays = (element: HTMLElement) =>
      !element.hasAttribute('data-leaving') && !element.hasAttribute('data-gone');

    for (const element of elements) {
      const key = element.dataset.tagKey!;
      const known = previous?.get(key);
      const item: Item = known ?? { element, state: 'gone', spot: { x: 0, y: 0 } };
      next.set(key, item);
      const was = item.state;

      if (element.hasAttribute('data-gone')) {
        item.fade?.cancel();
        item.move?.cancel();
        drop(element);
        item.state = 'gone';
        element.inert = true;
        // Closed first and removed afterwards: nothing is left to wait for.
        if (element.hasAttribute('data-exiting')) gone.current(key, true);
        continue;
      }

      if (element.hasAttribute('data-leaving')) {
        if (was !== 'leaving') {
          item.state = 'leaving';
          leaving.push(item);
        }
        continue;
      }

      item.state = 'shown';
      element.inert = false;
      if (was === 'shown' || !previous || !rendered || !animated(element)) continue;
      if (was === 'leaving') {
        // Back before it had left: fade in again from where it got to.
        const from = current(element);
        item.fade?.cancel();
        drop(element);
        fadeIn(item, from);
      } else {
        fadeIn(item, hidden());
      }
    }

    // Focus leaves a tag before it is out of reach: to the next one, else to the
    // one before it.
    const active = activeElementOf(row);
    for (const item of leaving) {
      const { element } = item;
      if (active && element.contains(active)) {
        const at = elements.indexOf(element);
        const near = [...elements.slice(at + 1), ...elements.slice(0, at).reverse()]
          .filter(stays)
          .map((other) => other.querySelector<HTMLElement>(focusTarget))
          .find(Boolean);
        focusElsewhere(element, near ?? null);
      }
      element.inert = true;
    }

    // Out of the flow first, so that the row takes its new size.
    const lifted: { element: HTMLElement; spot: Spot }[] = [];
    for (const item of leaving) {
      const { element } = item;
      const key = element.dataset.tagKey!;
      const finish = () => gone.current(key, element.hasAttribute('data-exiting'));
      if (!previous || !rendered || !animated(element)) {
        finish();
        continue;
      }
      const from = current(element);
      item.fade?.cancel();
      item.move?.cancel();
      // Without motion it fades in place and the row closes up afterwards.
      const spot = before.current.get(key);
      if (spot && !prefersReducedMotion()) {
        lift(element, spot.spot, spot.width);
        lifted.push({ element, spot: spot.spot });
      }
      item.fade = element.animate([from, hidden()], {
        ...motionTiming(element, 'fast', 'exit'),
        fill: 'forwards',
      });
      item.fade.finished.then(finish, () => {});
    }

    // Then the row: where it starts out decides where the items are drawn from.
    let by: Spot = { x: 0, y: 0 };
    if (previous && rendered) by = ease(row, beforeBox.current);
    else size.current = boxOf(row);
    const seenAt = (spot: Spot) => ({ x: spot.x - by.x, y: spot.y - by.y });
    for (const { element, spot } of lifted) {
      const at = seenAt(spot);
      Object.assign(element.style, { left: `${at.x}px`, top: `${at.y}px` });
    }

    for (const [key, item] of next) {
      if (item.state !== 'shown') continue;
      const to = laidOut(item.element);
      const from = before.current.get(key)?.spot;
      // An item that has just appeared has nowhere to come from.
      if (previous?.has(key) && from && rendered && animated(item.element)) {
        if (!prefersReducedMotion()) move(item, seenAt(from), to);
      }
      item.spot = to;
    }

    items.current = next;
    room.current = row.parentElement?.clientWidth ?? 0;
    before.current = new Map();
  });

  // An item can change size without the row rendering, such as a chip that is
  // selected. Within a line the others follow by themselves; a change of line is
  // a jump, which is turned into a glide. Frames are followed while something in
  // the row animates: a ResizeObserver would have to resize the row from within
  // its own callback, which the browser reports as an error.
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row) return;
    let frame = 0;

    const follow = () => {
      const all = [...(items.current?.values() ?? [])].filter((item) => item.state === 'shown');
      // A row that is given another width rewraps at once, as any text does.
      const available = row.parentElement?.clientWidth ?? 0;
      const resized = available !== room.current;
      room.current = available;
      const wrapped =
        !resized &&
        all.some(
          (item) => Math.abs(item.element.offsetTop - item.spot.y) > item.element.offsetHeight / 2,
        );
      // While the row is still easing, it goes on from where it has got to.
      const easing = resize.current?.playState === 'running';
      let by: Spot = { x: 0, y: 0 };
      if (wrapped) by = ease(row, easing ? boxOf(row) : size.current);
      else if (!easing) size.current = boxOf(row);
      for (const item of all) {
        const to = laidOut(item.element);
        if (wrapped && animated(item.element) && !prefersReducedMotion()) {
          const at = shift(item.element);
          move(item, { x: item.spot.x + at.x - by.x, y: item.spot.y + at.y - by.y }, to);
        }
        item.spot = to;
      }
    };

    const busy = () =>
      row
        .getAnimations?.({ subtree: true })
        .some(
          (animation) =>
            animation.playState === 'running' &&
            animation.effect?.getComputedTiming().endTime !== Infinity,
        ) ?? false;

    const tick = () => {
      follow();
      frame = busy() ? requestAnimationFrame(tick) : 0;
    };

    // Called after a change and before it is painted.
    const changes = new MutationObserver(() => {
      follow();
      frame ||= requestAnimationFrame(tick);
    });
    changes.observe(row, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    return () => {
      changes.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return measure;
}
