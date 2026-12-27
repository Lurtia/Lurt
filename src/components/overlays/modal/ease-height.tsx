'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/**
 * Eases to the new height when something is added to or removed from its
 * content. A child that animates its own height changes no nodes on the way,
 * so it is only followed. Reduced motion changes the height at once.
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

    // Runs after React has changed the content and before the browser paints.
    const mutation = new MutationObserver(() => {
      const to = inner.offsetHeight;
      if (to === height) return;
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
    });
    mutation.observe(inner, { subtree: true, childList: true, characterData: true });

    return () => {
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
