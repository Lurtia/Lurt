'use client';

import { useLayoutEffect, type RefObject } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/**
 * Eases a Tabs from its height with one panel to its height with the next. The
 * panel on its way out must not take part in the layout.
 */
export function usePanelHeight(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;

    // The open panel of these tabs, not of tabs nested in them. A closing one is inert.
    const openPanel = () =>
      Array.from(root.querySelectorAll('[role="tabpanel"]:not([inert])')).find(
        (panel) => panel.closest('[data-tabs]') === root,
      );

    let panel = openPanel();
    let height = root.offsetHeight;
    let animation: Animation | undefined;

    const resize = new ResizeObserver(() => {
      height = root.offsetHeight;
    });
    resize.observe(root, { box: 'border-box' });

    // Runs after React has changed the panels and before the browser paints.
    const mutation = new MutationObserver(() => {
      const next = openPanel();
      if (next === panel) return;
      panel = next;
      if (typeof root.animate !== 'function' || prefersReducedMotion()) return;

      // Mid-way through the last switch, carry on from what is on screen.
      const from = animation?.playState === 'running' ? root.offsetHeight : height;
      animation?.cancel();
      const to = root.offsetHeight;
      if (from === to) return;
      animation = root.animate(
        [
          { height: `${from}px`, overflow: 'clip' },
          { height: `${to}px`, overflow: 'clip' },
        ],
        motionTiming(root, 'base', 'standard'),
      );
    });
    mutation.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['inert'],
    });

    return () => {
      resize.disconnect();
      mutation.disconnect();
      animation?.cancel();
    };
  }, [ref]);
}
