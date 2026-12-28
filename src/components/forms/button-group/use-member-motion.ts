'use client';

// Buttons that join or leave a group fold open and shut, and the corners that
// change with them ease. The members are whatever the caller renders, so this
// watches the DOM: a member that leaves is stood in for by a copy of it.

import { useLayoutEffect, useRef, type RefObject } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/** A copy of a member on its way out. */
const ghostMark = 'data-button-group-ghost';

/**
 * What is in a group without being a member of it: the guards and markers Base
 * UI puts next to an open trigger, a form control's hidden input and a leaving
 * copy. The corners in the styles leave out the same.
 */
const notMember = `[data-base-ui-focus-guard], [aria-owns], input, [${ghostMark}]`;

const isMember = (node: Node): node is HTMLElement =>
  node instanceof HTMLElement && !node.matches(notMember);

const membersOf = (group: HTMLElement) => [...group.children].filter(isMember);

const focusable = 'button, a[href], [tabindex]';

/** Tells one member from another, as the keys React has are not in the DOM. */
const nameOf = (element: HTMLElement) =>
  `${element.tagName} ${element.getAttribute('aria-label') ?? ''} ${element.textContent}`;

/**
 * The member at `amount` of its length, from 0 (gone, and its share of the gap
 * with it) to 1.
 */
function frame(element: HTMLElement, vertical: boolean, gap: number, amount: number): Keyframe {
  const style = getComputedStyle(element);
  const part = (value: number | string) => `${(parseFloat(String(value)) || 0) * amount}px`;
  const margin = `${-gap * (1 - amount)}px`;
  const shared = { opacity: amount, overflow: 'clip', whiteSpace: 'nowrap' };
  return vertical
    ? {
        ...shared,
        height: part(element.offsetHeight),
        minHeight: '0px',
        paddingTop: part(style.paddingTop),
        paddingBottom: part(style.paddingBottom),
        marginBottom: margin,
      }
    : {
        ...shared,
        width: part(element.offsetWidth),
        minWidth: '0px',
        paddingInlineStart: part(style.paddingInlineStart),
        paddingInlineEnd: part(style.paddingInlineEnd),
        marginInlineEnd: margin,
      };
}

/** A picture of the member: nothing in it can be found, focused or pressed. */
function toGhost(member: HTMLElement) {
  const ghost = member.cloneNode(true) as HTMLElement;
  for (const element of [ghost, ...ghost.querySelectorAll('*')]) {
    for (const name of ['id', 'name', 'role', 'tabindex']) element.removeAttribute(name);
  }
  // Never the button a form submits with.
  if (ghost instanceof HTMLButtonElement) ghost.type = 'button';
  ghost.setAttribute(ghostMark, '');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  ghost.style.transition = 'none';
  return ghost;
}

interface Running {
  animation: Animation;
  /** How much of its length the member had when this began, and will have. */
  from: number;
  to: number;
}

/** How much of its length a member has right now. */
function amountOf(running: Running | undefined) {
  if (!running || running.animation.playState === 'finished') return 1;
  const progress = running.animation.effect?.getComputedTiming().progress ?? 0;
  return running.from + (running.to - running.from) * progress;
}

/**
 * Animates the members of `group` as they join and leave, and keeps focus in the
 * group when the focused one goes. `shape` names what else decides the corners.
 */
export function useMemberMotion(
  group: RefObject<HTMLDivElement | null>,
  vertical: boolean,
  shape: string,
) {
  // Of each member as it last was: a removed element can no longer be asked.
  const corners = useRef(new WeakMap<Element, string>());
  // The width of a column, which is that of its widest member.
  const width = useRef(0);

  useLayoutEffect(() => {
    for (const member of membersOf(group.current!)) {
      corners.current.set(member, getComputedStyle(member).borderRadius);
    }
  }, [group, vertical, shape]);

  useLayoutEffect(() => {
    const box = group.current!;
    if (!vertical || typeof ResizeObserver !== 'function') return;
    // Labels change width without a member joining or leaving.
    const resize = new ResizeObserver(() => {
      width.current = box.getBoundingClientRect().width;
    });
    resize.observe(box, { box: 'border-box' });
    return () => resize.disconnect();
  }, [group, vertical]);

  useLayoutEffect(() => {
    const box = group.current!;
    let widening: Animation | undefined;
    const folds = new WeakMap<Element, Running>();
    const turns = new WeakMap<Element, Animation>();
    let focused: Element | null = null;

    const onFocusIn = (event: Event) => {
      focused = event.target as Element;
    };
    const onFocusOut = (event: Event) => {
      const target = event.target as Element;
      // Focus that moved on, unlike focus that went with its button.
      queueMicrotask(() => {
        if (focused === target && target.isConnected) focused = null;
      });
    };
    box.addEventListener('focusin', onFocusIn);
    box.addEventListener('focusout', onFocusOut);

    const observer = new MutationObserver((records) => {
      const added = new Set(records.flatMap((record) => [...record.addedNodes]));
      const taken = new Set(records.flatMap((record) => [...record.removedNodes]));
      // Removed and still in the document: it only moved.
      const removed = records.flatMap((record) =>
        [...record.removedNodes].filter(isMember).filter((node) => !node.isConnected),
      );
      const entering = [...added]
        .filter(isMember)
        .filter((node) => node.parentNode === box && !taken.has(node));
      if (removed.length === 0 && entering.length === 0) return;

      const still = prefersReducedMotion();
      const canAnimate = typeof box.animate === 'function';
      const timing = canAnimate ? motionTiming(box, 'base', 'standard') : undefined;
      const gap = parseFloat(getComputedStyle(box)[vertical ? 'rowGap' : 'columnGap']) || 0;
      const keyframes = (element: HTMLElement, from: number, to: number) =>
        still
          ? [{ opacity: from }, { opacity: to }]
          : [frame(element, vertical, gap, from), frame(element, vertical, gap, to)];

      // Asked before the copies are put in, which would widen a column.
      let widthBefore = width.current;
      if (vertical && timing) {
        if (widening?.playState === 'running') widthBefore = box.getBoundingClientRect().width;
        widening?.cancel();
        width.current = box.getBoundingClientRect().width;
      }

      // Where the focused button was, among those that are about to be listed.
      const gone = removed.find((node) => focused && node.contains(focused));
      let after: Node | null = null;

      // Last first, so that the ghost after a member is in place before its own.
      const ghosts = new Map<Node, HTMLElement>();
      for (const record of [...records].reverse()) {
        let before = record.nextSibling && (ghosts.get(record.nextSibling) ?? record.nextSibling);
        for (const node of [...record.removedNodes].reverse()) {
          const member = node as HTMLElement;
          if (!removed.includes(member)) continue;
          const next = before?.parentNode === box ? before : null;
          if (member === gone) after = next;
          if (!timing) continue;
          const ghost = toGhost(member);
          ghost.style.borderRadius = corners.current.get(member) ?? '';
          // In a column it fills the width without holding it open.
          if (vertical) Object.assign(ghost.style, { width: '0px', minWidth: '100%' });
          box.insertBefore(ghost, next);
          before = ghost;
          ghosts.set(member, ghost);
          if (member === gone) after = ghost;
          // A member still unfolding folds from where it got to.
          const from = amountOf(folds.get(member));
          const animation = ghost.animate(keyframes(ghost, from, 0), {
            ...timing,
            fill: 'forwards',
          });
          folds.set(ghost, { animation, from, to: 0 });
          const remove = () => ghost.remove();
          animation.finished.then(remove, remove);
        }
      }

      if (timing) {
        for (const member of entering) {
          // Back before it had left: it carries on from the size it had got to.
          const twin = [...box.querySelectorAll<HTMLElement>(`:scope > [${ghostMark}]`)].find(
            (ghost) => nameOf(ghost) === nameOf(member),
          );
          const from = twin ? amountOf(folds.get(twin)) : 0;
          twin?.remove();
          const animation = member.animate(keyframes(member, from, 1), timing);
          folds.set(member, { animation, from, to: 1 });
        }
      }

      // A column whose widest member comes or goes eases to its new width.
      if (
        vertical &&
        timing &&
        !still &&
        widthBefore &&
        Math.abs(widthBefore - width.current) > 0.5
      ) {
        widening = box.animate(
          [
            { width: `${widthBefore}px`, overflow: 'clip' },
            { width: `${width.current}px`, overflow: 'clip' },
          ],
          timing,
        );
      }

      const members = membersOf(box);
      for (const member of members) {
        const turning = turns.get(member);
        const from =
          turning?.playState === 'running'
            ? getComputedStyle(member).borderRadius
            : corners.current.get(member);
        turning?.cancel();
        const to = getComputedStyle(member).borderRadius;
        corners.current.set(member, to);
        if (!timing || still || !from || from === to || entering.includes(member)) continue;
        turns.set(member, member.animate([{ borderRadius: from }, { borderRadius: to }], timing));
      }

      const { activeElement, body } = box.ownerDocument;
      if (!gone || (activeElement && activeElement !== body)) return;
      // The next one, or else the one before.
      const following = members.find(
        (member) =>
          after &&
          (member === after ||
            after.compareDocumentPosition(member) & Node.DOCUMENT_POSITION_FOLLOWING),
      );
      const heir = following ?? members.at(-1);
      (heir?.matches(focusable) ? heir : heir?.querySelector<HTMLElement>(focusable))?.focus();
    });
    observer.observe(box, { childList: true });

    return () => {
      observer.disconnect();
      box.removeEventListener('focusin', onFocusIn);
      box.removeEventListener('focusout', onFocusOut);
    };
  }, [group, vertical]);
}
