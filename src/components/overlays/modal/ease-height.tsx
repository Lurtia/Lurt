'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { animateChildren, onlyGhostsLeft } from './child-motion';

const removesElements = (records: MutationRecord[]) =>
  !onlyGhostsLeft(records) &&
  records.some((record) => Array.from(record.removedNodes).some((node) => node instanceof Element));

/** Whether an animation or a transition in `scope` is changing a height. */
const changesHeight = (scope: Element) =>
  (scope.getAnimations?.({ subtree: true }) ?? []).some((animation) => {
    const effect = animation.effect as KeyframeEffect | null;
    return (
      animation.playState !== 'finished' &&
      // A loop goes nowhere.
      effect?.getComputedTiming().endTime !== Infinity &&
      (effect?.getKeyframes().some((frame) => 'height' in frame) ?? false)
    );
  });

/**
 * Eases to the new height when something is added to or removed from its
 * content. What is added to or removed from the one child, the part itself,
 * fades and grows or closes. A child that animates its own height changes no
 * nodes on the way, so it is only followed. Reduced motion changes the height
 * at once.
 */
export function EaseHeight({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const outer = box.current;
    const inner = content.current;
    if (!outer || !inner || typeof ResizeObserver !== 'function') return;

    // offsetHeight ignores transforms, so a dialog still scaling in measures right.
    let height = inner.offsetHeight;
    let animation: Animation | undefined;

    const resize = new ResizeObserver(() => {
      height = inner.offsetHeight;
    });
    resize.observe(inner, { box: 'border-box' });

    const entering = new WeakMap<Node, Animation>();

    // What scrolls a dialog taller than the screen, and how far it was.
    const popup = outer.closest('[role$="dialog"]');
    const view = popup?.parentElement;
    let scrolled = view?.scrollTop ?? 0;
    const remember = () => {
      scrolled = view!.scrollTop;
    };
    view?.addEventListener('scroll', remember, { passive: true });

    const change = (records: MutationRecord[]) => {
      if (onlyGhostsLeft(records)) {
        height = inner.offsetHeight;
        return;
      }
      const part = inner.firstElementChild;
      const changed = records.filter(
        (record) => record.type === 'childList' && record.target === part,
      );
      // The children ease from where they are, so the height measures the same.
      if (changed.length > 0) animateChildren(part as HTMLElement, changed, entering);
      const to = inner.offsetHeight;
      if (to === height) return;
      // Something inside is on its way to another height, such as a row closing:
      // a change of nodes meanwhile is not a jump, and the box follows.
      if (changesHeight(inner)) {
        height = to;
        return;
      }
      // Mid-way through the last change, carry on from what is on screen.
      const from = animation?.playState === 'running' ? outer.offsetHeight : height;
      height = to;
      animation?.cancel();
      if (typeof outer.animate !== 'function' || prefersReducedMotion()) return;
      // Clips what does not fit yet, but not the focus rings at the sides.
      const clipPath = 'inset(0px -8px -4px)';
      animation = outer.animate(
        [
          { height: `${from}px`, clipPath },
          { height: `${to}px`, clipPath },
        ],
        motionTiming(outer, 'base', 'standard'),
      );
    };

    // Runs after React has changed the content and before the browser paints.
    const mutation = new MutationObserver((records) => {
      change(records);
      if (!view || !removesElements(records)) return;
      // The view moves by itself when something measures it before the old
      // height is back, or focuses the dialog for what had focus and is gone.
      if (view.scrollTop < scrolled || outer.ownerDocument.activeElement === popup) {
        view.scrollTop = scrolled;
      }
    });
    mutation.observe(inner, { subtree: true, childList: true, characterData: true });

    return () => {
      view?.removeEventListener('scroll', remember);
      resize.disconnect();
      mutation.disconnect();
      animation?.cancel();
    };
  }, []);

  return (
    <div ref={box}>
      {/* A flow root, so no child's margin leaks out of the measured height. */}
      <div ref={content} className="flow-root">
        {children}
      </div>
    </div>
  );
}
