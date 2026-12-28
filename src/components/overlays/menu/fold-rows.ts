// Items, groups and lines that join or leave an open menu fold open and shut, so
// the menu changes size smoothly. They are whatever the caller renders, so this
// watches the DOM: a row that leaves is stood in for by a copy of it.

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** A copy of a row on its way out. */
const ghostMark = 'data-menu-ghost';

/** Base UI puts focus guards and hidden markers among the rows; neither takes room. */
const isRow = (node: Node): node is HTMLElement =>
  node instanceof HTMLElement &&
  !node.hasAttribute('data-base-ui-focus-guard') &&
  node.style.position !== 'fixed';

/** The box that lays the rows of `parent` out, when it stacks them. */
function column(parent: Node) {
  if (!(parent instanceof HTMLElement)) return;
  // What is inside an item is not a row.
  if (parent.closest(`[role^="menuitem"], [${ghostMark}]`)) return;
  let box = parent;
  while (getComputedStyle(box).display === 'contents') box = box.parentElement!;
  const { display, flexDirection, rowGap } = getComputedStyle(box);
  const stacks = display === 'flex' ? flexDirection === 'column' : display === 'block';
  return stacks ? { gap: parseFloat(rowGap) || 0 } : undefined;
}

/** A picture of the row: nothing in it can be found, focused or read out. */
function toGhost(row: HTMLElement) {
  const ghost = row.cloneNode(true) as HTMLElement;
  for (const element of [ghost, ...ghost.querySelectorAll('*')]) {
    for (const name of ['id', 'role', 'tabindex']) element.removeAttribute(name);
  }
  ghost.setAttribute(ghostMark, '');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  return ghost;
}

/**
 * The row at `amount` of its size, from 0 (gone, and its share of the gap with
 * it) to 1.
 */
function frame(row: HTMLElement, gap: number, amount: number): Keyframe {
  const style = getComputedStyle(row);
  const part = (value: string) => `${(parseFloat(value) || 0) * amount}px`;
  return {
    height: `${row.offsetHeight * amount}px`,
    // An item has a floor of its own, which would hold it open.
    minHeight: '0px',
    paddingTop: part(style.paddingTop),
    paddingBottom: part(style.paddingBottom),
    marginTop: part(style.marginTop),
    marginBottom: `${(parseFloat(style.marginBottom) || 0) * amount - gap * (1 - amount)}px`,
    opacity: amount,
    overflow: 'clip',
  };
}

/**
 * Animates the rows under `root` as they join and leave. `onChange` runs before
 * the menu starts to change size, and is told whether rows join. Returns the
 * cleanup.
 */
export function foldRows(root: HTMLElement, onChange: (grows: boolean) => void) {
  // No Web Animations (jsdom): rows come and go as they are.
  if (typeof root.animate !== 'function') return () => {};
  const unfolding = new WeakMap<HTMLElement, Animation>();

  const observer = new MutationObserver((records) => {
    const added = new Set(records.flatMap((record) => [...record.addedNodes]));
    const removed = new Set(records.flatMap((record) => [...record.removedNodes]));
    const ghosts = new Map<Node, HTMLElement>();
    const leaving: { row: HTMLElement; gap: number; from: number }[] = [];

    // Last first, so that the ghost after a row is in place before its own.
    for (const record of [...records].reverse()) {
      const box = record.target.isConnected ? column(record.target) : undefined;
      if (!box) continue;
      let before = record.nextSibling && (ghosts.get(record.nextSibling) ?? record.nextSibling);
      for (const row of [...record.removedNodes].reverse()) {
        // Still in the document: it only moved.
        if (row.isConnected || !isRow(row) || row.hasAttribute(ghostMark)) continue;
        const ghost = toGhost(row);
        record.target.insertBefore(ghost, before?.parentNode === record.target ? before : null);
        before = ghost;
        ghosts.set(row, ghost);
        // A row that was still unfolding folds from where it got to.
        const progress = unfolding.get(row)?.effect?.getComputedTiming().progress;
        leaving.push({ row: ghost, gap: box.gap, from: progress ?? 1 });
      }
    }

    const entering = records.flatMap((record) => {
      const box = column(record.target);
      if (!box) return [];
      return [...record.addedNodes]
        .filter(isRow)
        .filter((row) => row.isConnected && !removed.has(row) && !row.hasAttribute(ghostMark))
        .map((row) => ({ row, gap: box.gap }));
    });

    if (leaving.length === 0 && entering.length === 0) return;
    onChange(entering.length > 0);

    const timing = motionTiming(root, 'base', 'standard');
    const still = prefersReducedMotion();
    // A column of n rows has n - 1 gaps: with no row staying, one of the folding
    // rows has no gap of its own to take with it.
    const alone = new Set<Node>();
    const gapFor = (row: HTMLElement, gap: number, stays: (other: HTMLElement) => boolean) => {
      const parent = row.parentElement!;
      if ([...parent.children].some((other) => other !== row && isRow(other) && stays(other))) {
        return gap;
      }
      if (alone.has(parent)) return gap;
      alone.add(parent);
      return 0;
    };

    for (const { row, gap, from } of leaving) {
      const share = gapFor(row, gap, (other) => !other.hasAttribute(ghostMark));
      const animation = row.animate(
        still
          ? [{ opacity: from }, { opacity: 0 }]
          : [frame(row, share, from), frame(row, share, 0)],
        { ...timing, fill: 'forwards' },
      );
      const remove = () => row.remove();
      animation.finished.then(remove, remove);
    }

    alone.clear();
    for (const { row, gap } of entering) {
      const share = gapFor(row, gap, (other) => !added.has(other));
      unfolding.set(
        row,
        row.animate(
          still
            ? [{ opacity: 0 }, { opacity: 1 }]
            : [frame(row, share, 0), frame(row, share, 1)],
          timing,
        ),
      );
    }
  });
  observer.observe(root, { childList: true, subtree: true });
  return () => observer.disconnect();
}
