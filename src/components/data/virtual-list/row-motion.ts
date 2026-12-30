// Animates the rows of a virtual list when its data changes: rows that move
// slide, rows that join or leave fade, and a row or a list that changes height
// eases there. Nothing of this happens while scrolling.

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** A drawn row, as it was before the data changed. */
export interface RowRecord {
  /** Where it was drawn, from the top of the view. */
  top: number;
  height: number;
  /** The row's element: a row that leaves is copied from it, once it has. */
  element: HTMLElement;
  /** Its corners while it had siblings, which a copy would not have. */
  radius: string;
}

export interface Snapshot {
  rows: Map<string, RowRecord>;
  keys: readonly string[];
  offsets: Float64Array;
  scroll: number;
  height: number;
}

type Running = { move?: Animation | undefined; size?: Animation | undefined };

const running = new WeakMap<HTMLElement, Running>();

const animates = (element: HTMLElement) => typeof element.animate === 'function';

/** Where a row is drawn, which is not where it is laid out while it moves. */
function drawnTop(element: HTMLElement, { translate }: CSSStyleDeclaration) {
  const [, y = ''] = (translate || '').split(' ');
  return element.offsetTop + (parseFloat(y) || 0);
}

/** A copy that looks like the row and is nothing to anyone. */
function ghostOf({ element, radius }: RowRecord) {
  const ghost = element.cloneNode(true) as HTMLElement;
  // Rounded corners come from the row's place among its siblings.
  ghost.style.borderRadius = radius;
  for (const node of [ghost, ...ghost.querySelectorAll<HTMLElement>('*')]) {
    node.removeAttribute('id');
    node.removeAttribute('name');
  }
  ghost.removeAttribute('data-virtual-row');
  ghost.setAttribute('data-exiting', '');
  return ghost;
}

export function recordRow(element: HTMLElement, scroll: number): RowRecord {
  const style = getComputedStyle(element);
  return {
    top: drawnTop(element, style) - scroll,
    height: element.offsetHeight,
    element,
    radius: style.borderRadius,
  };
}

function fadeIn(element: HTMLElement) {
  if (!animates(element)) return;
  const { opacity } = getComputedStyle(element);
  element.animate(
    [{ opacity: 0 }, { opacity: opacity || 1 }],
    motionTiming(element, 'base', 'enter'),
  );
}

function fadeOut(layer: HTMLElement, ghost: HTMLElement, top: number) {
  if (!animates(ghost)) return;
  ghost.style.top = `${top}px`;
  ghost.style.translate = 'none';
  layer.append(ghost);
  const fade = ghost.animate([{ opacity: ghost.style.opacity || 1 }, { opacity: 0 }], {
    ...motionTiming(ghost, 'base', 'exit'),
    fill: 'forwards',
  });
  const remove = () => ghost.remove();
  fade.finished.then(remove, remove);
}

function move(element: HTMLElement, distance: number) {
  const own = running.get(element) ?? {};
  own.move?.cancel();
  own.move = undefined;
  if (Math.abs(distance) >= 0.5 && animates(element)) {
    own.move = element.animate(
      [{ translate: `0 ${distance}px` }, { translate: '0 0' }],
      motionTiming(element, 'base', 'standard'),
    );
  }
  running.set(element, own);
}

/** Puts a row at its own height, so that it can be measured. */
export function settle(element: HTMLElement) {
  running.get(element)?.size?.cancel();
}

/** Eases a row from the height it had. Returns a promise while it does. */
function resize(element: HTMLElement, from: number) {
  const own = running.get(element) ?? {};
  own.size?.cancel();
  own.size = undefined;
  const to = element.offsetHeight;
  if (Math.abs(to - from) < 1 || !animates(element)) return undefined;
  own.size = element.animate(
    [from, to].map((height) => ({ height: `${height}px`, minHeight: '0px', overflow: 'clip' })),
    motionTiming(element, 'base', 'standard'),
  );
  running.set(element, own);
  return own.size.finished.then(
    () => {},
    () => {},
  );
}

export function animateRows({
  before,
  rows,
  keys,
  offsets,
  scroll,
  layer,
  resizing,
}: {
  before: Snapshot;
  /** The rows drawn now, by key. */
  rows: ReadonlyMap<string, HTMLElement>;
  keys: ReadonlyMap<string, number>;
  offsets: Float64Array;
  scroll: number;
  /** Where the rows that left are drawn while they fade. */
  layer: HTMLElement;
  /** Holds the rows whose height is on its way, so it is not read as their own. */
  resizing: Map<HTMLElement, Promise<void>>;
}) {
  const still = prefersReducedMotion();
  const was = new Map(before.keys.map((key, index) => [key, index]));
  const inView = (top: number, height: number) => top + height > 0 && top < before.height;

  for (const [key, element] of rows) {
    const index = keys.get(key)!;
    const top = offsets[index]! - scroll;
    const previous = was.get(key);
    if (previous === undefined) {
      fadeIn(element);
      continue;
    }
    const record = before.rows.get(key);
    const laidOut = before.offsets[previous]! - before.scroll;
    // One whose place has not changed is left to finish what it is doing.
    if (!still && Math.abs(laidOut - top) >= 0.5) {
      const distance = (record?.top ?? laidOut) - top;
      // From too far away to be seen coming: it appears where it lands.
      if (Math.abs(distance) > before.height) fadeIn(element);
      else move(element, distance);
    }
    if (!still && record) {
      const done = resize(element, record.height);
      if (done) {
        resizing.set(element, done);
        // Not if another change has started it off again.
        void done.then(() => {
          if (resizing.get(element) === done) resizing.delete(element);
        });
      }
    }
  }

  // Gone from the data, or moved out of what is drawn.
  for (const [key, record] of before.rows) {
    if (rows.has(key) || !inView(record.top, record.height)) continue;
    // React has taken it out of the document, with what it held still in it.
    fadeOut(layer, ghostOf(record), record.top + scroll);
  }
}

/** Eases the whole list from the height it had, or has got to. */
export function animateHeight(element: HTMLElement, from: number) {
  const own = running.get(element) ?? {};
  own.size?.cancel();
  own.size = undefined;
  const to = element.offsetHeight;
  if (Math.abs(to - from) < 1 || prefersReducedMotion() || !animates(element)) return;
  own.size = element.animate(
    [{ height: `${from}px` }, { height: `${to}px` }],
    motionTiming(element, 'base', 'standard'),
  );
  running.set(element, own);
}
