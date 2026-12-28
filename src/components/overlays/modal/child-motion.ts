import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** Marks the copy that stands in for a removed child while it fades. */
const ghostAttribute = 'data-leaving';

const isGhost = (node: Node) => node instanceof Element && node.hasAttribute(ghostAttribute);

/** True when nothing but finished copies went away, which moves nothing. */
export const onlyGhostsLeft = (records: MutationRecord[]) =>
  records.length > 0 &&
  records.every(
    (record) =>
      record.type === 'childList' &&
      record.addedNodes.length === 0 &&
      Array.from(record.removedNodes).every(isGhost),
  );

// Hidden inputs and the like take no room, so there is nothing to show.
function takesRoom(element: HTMLElement) {
  const { display, position } = getComputedStyle(element);
  return display !== 'none' && position !== 'absolute' && position !== 'fixed';
}

function setAttributes(element: Element, values: Map<string, string | null>) {
  for (const [name, value] of values) {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }
}

/** A child hidden or shown where it is, by `hidden`, a class or a style. */
function toggles(records: MutationRecord[], added: Set<Node>) {
  const changed = new Map<HTMLElement, Map<string, string | null>>();
  for (const record of records) {
    const node = record.target as HTMLElement;
    if (record.type !== 'attributes' || added.has(node) || isGhost(node)) continue;
    const name = record.attributeName!;
    // Only what can hide or show it, not a width that a style animates.
    const hides =
      name === 'hidden' ||
      name === 'class' ||
      (name === 'style' && /display/.test(`${record.oldValue} ${node.getAttribute(name)}`));
    if (!hides) continue;
    const before = changed.get(node) ?? new Map<string, string | null>();
    // The first record of an attribute has its value from before the change.
    if (!before.has(name)) before.set(name, record.oldValue);
    changed.set(node, before);
  }
  return Array.from(changed, ([node, before]) => {
    const now = new Map(Array.from(before.keys(), (name) => [name, node.getAttribute(name)]));
    const shown = takesRoom(node);
    setAttributes(node, before);
    const was = takesRoom(node);
    setAttributes(node, now);
    return { node, before, shown, was };
  }).filter(({ shown, was }) => shown !== was);
}

/** A picture of a removed child: nothing in it can be used, read or submitted. */
function copy(element: HTMLElement) {
  const ghost = element.cloneNode(true) as HTMLElement;
  for (const node of [ghost, ...ghost.querySelectorAll<HTMLElement>('*')]) {
    // A second radio of the same name would take the checked state from the first.
    node.removeAttribute('name');
    // Out of the form around it, or an empty required field would still stop it.
    if ('form' in node) node.setAttribute('form', '');
    node.removeAttribute('autoplay');
    // Not inside an icon or a chart, whose parts point at each other.
    if (node instanceof HTMLElement) node.removeAttribute('id');
  }
  ghost.setAttribute(ghostAttribute, '');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  return ghost;
}

/** The child at no size and at its own, the gap beside it included. */
function sizes(element: HTMLElement, parent: HTMLElement): [Keyframe, Keyframe] {
  const around = getComputedStyle(parent);
  const own = getComputedStyle(element);
  const row = around.flexDirection.startsWith('row');
  const gap = parseFloat(row ? around.columnGap : around.rowGap) || 0;
  const side = row ? 'Inline' : 'Block';
  const size = row ? 'width' : 'height';
  const margin = `margin${side}End` as const;
  const shared = {
    flex: '0 0 auto',
    [row ? 'minWidth' : 'minHeight']: '0px',
    // Clips what does not fit, but not the focus rings at the sides.
    clipPath: row ? 'inset(-4px 0px)' : 'inset(0px -8px -4px)',
    // A label must not wrap while its button narrows.
    ...(row && { whiteSpace: 'nowrap' }),
  };
  return [
    {
      ...shared,
      [size]: '0px',
      [`padding${side}Start`]: '0px',
      [`padding${side}End`]: '0px',
      [`border${side}StartWidth`]: '0px',
      [`border${side}EndWidth`]: '0px',
      [margin]: `${parseFloat(own[margin]) - gap}px`,
      opacity: 0,
    },
    {
      ...shared,
      [size]: `${row ? element.offsetWidth : element.offsetHeight}px`,
      [`padding${side}Start`]: own[`padding${side}Start`],
      [`padding${side}End`]: own[`padding${side}End`],
      [`border${side}StartWidth`]: own[`border${side}StartWidth`],
      [`border${side}EndWidth`]: own[`border${side}EndWidth`],
      [margin]: own[margin],
      opacity: own.opacity,
    },
  ];
}

/**
 * Fades and grows the children added to or shown in `parent`, and keeps a copy
 * of each removed or hidden one while it fades and closes, so that what is around them moves
 * instead of jumping. Under reduced motion they only fade, over what has taken
 * their place. Call it from a MutationObserver, before the browser paints. `entering` remembers what is on
 * its way in, for a child removed before it arrived.
 */
export function animateChildren(
  parent: HTMLElement,
  records: MutationRecord[],
  entering: WeakMap<Node, Animation>,
) {
  if (typeof parent.animate !== 'function') return;

  const added = new Set<Node>(records.flatMap((record) => Array.from(record.addedNodes)));
  const ghosts = new Map<HTMLElement, Animation | undefined>();
  const stands = new Map<Node, Node>();

  // Puts a copy where a child was, to stand for it while it leaves.
  const stand = (node: HTMLElement, next: Node | null, before?: Map<string, string | null>) => {
    const ghost = copy(node);
    if (before) setAttributes(ghost, before);
    parent.insertBefore(ghost, next?.parentNode === parent ? next : null);
    // A `starting:` style would fade the copy in.
    ghost.getAnimations?.({ subtree: true }).forEach((animation) => {
      if (Number.isFinite(animation.effect?.getComputedTiming().endTime)) animation.finish();
    });
    if (!takesRoom(ghost)) {
      ghost.remove();
      return;
    }
    ghosts.set(ghost, entering.get(node));
    return ghost;
  };

  // Backwards, so that what a child stood before is in place again first.
  for (const record of [...records].reverse()) {
    for (const node of Array.from(record.removedNodes).reverse()) {
      // Moved, or added and removed again before it was seen.
      if (!(node instanceof HTMLElement) || added.has(node) || isGhost(node)) continue;
      const next = record.nextSibling && (stands.get(record.nextSibling) ?? record.nextSibling);
      const ghost = stand(node, next);
      if (ghost) stands.set(node, ghost);
    }
  }

  const inPlace = toggles(records, added);
  for (const { node, before, was } of inPlace) if (was) stand(node, node, before);

  const removed = new Set(records.flatMap((record) => Array.from(record.removedNodes)));
  const arriving = Array.from(added).filter(
    (node): node is HTMLElement =>
      node instanceof HTMLElement &&
      node.parentNode === parent &&
      !removed.has(node) &&
      !isGhost(node) &&
      // One that animates itself in, a Presence or a Base UI part, is left to it.
      !node.hasAttribute('data-starting-style') &&
      takesRoom(node),
  );
  arriving.push(...inPlace.filter(({ shown }) => shown).map(({ node }) => node));

  const still = prefersReducedMotion();

  // Where nothing moves, the layout changes once: each copy leaves it at once
  // and fades where the child was.
  if (still) {
    const displays = arriving.map((node) => node.style.display);
    arriving.forEach((node) => (node.style.display = 'none'));
    const places = Array.from(ghosts.keys(), (ghost) => ({
      ghost,
      top: ghost.offsetTop,
      left: ghost.offsetLeft,
      width: ghost.offsetWidth,
      height: ghost.offsetHeight,
    }));
    arriving.forEach((node, index) => (node.style.display = displays[index]!));
    for (const { ghost, ...place } of places) {
      Object.assign(ghost.style, {
        position: 'absolute',
        margin: '0',
        top: `${place.top}px`,
        left: `${place.left}px`,
        width: `${place.width}px`,
        height: `${place.height}px`,
      });
    }
  }

  // Measured before any of them starts to shrink or grow.
  const leaving = Array.from(ghosts, ([ghost, arrival]) => ({
    ghost,
    arrival,
    frames: still ? undefined : sizes(ghost, parent),
  }));
  const coming = arriving.map((node) => ({
    node,
    frames: still
      ? ([{ opacity: 0 }, { opacity: getComputedStyle(node).opacity }] as [Keyframe, Keyframe])
      : sizes(node, parent),
  }));

  const timing = motionTiming(parent, still ? 'quick' : 'base', still ? 'enter' : 'standard');

  for (const { node, frames } of coming) {
    entering.set(node, node.animate(frames, { ...timing, fill: 'backwards' }));
  }

  for (const { ghost, arrival, frames } of leaving) {
    const [closed, open] = frames ?? [{ opacity: 0 }, { opacity: getComputedStyle(ghost).opacity }];
    // One that was still on its way in turns back from where it is.
    const reached =
      arrival && arrival.playState !== 'finished' ? Number(arrival.currentTime) : undefined;
    const animation =
      reached === undefined
        ? ghost.animate([open, closed], { ...timing, fill: 'forwards' })
        : ghost.animate([closed, open], {
            ...timing,
            direction: 'reverse',
            delay: reached - timing.duration,
            fill: 'both',
          });
    void animation.finished.then(
      () => ghost.remove(),
      () => ghost.remove(),
    );
  }
}
