'use client';

import { useCallback } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

/**
 * A sheet is as tall as its content, so it would jump when the content changes.
 * This eases it to the new height instead. Reduced motion changes it at once.
 * Give the returned ref to a direct child of the popup.
 */
export function useSheetHeight() {
  return useCallback((child: HTMLElement | null) => {
    const popup = child?.parentElement;
    if (!popup || typeof ResizeObserver !== 'function' || !popup.animate) return;

    // offsetHeight ignores transforms, so a sheet still sliding in measures right.
    let height = popup.offsetHeight;
    let animation: Animation | undefined;
    const running = () => animation !== undefined && animation.playState !== 'finished';

    // Follows what changes no nodes: the window, a panel animating by itself.
    const resize = new ResizeObserver(() => {
      if (!running()) height = popup.offsetHeight;
    });
    resize.observe(popup);

    // Runs after React has changed the content and before the browser paints.
    const mutation = new MutationObserver(() => {
      // Mid-way through the last change, carry on from what is on screen.
      const from = running() ? popup.offsetHeight : height;
      animation?.cancel();
      animation = undefined;
      height = popup.offsetHeight;
      if (from === height || prefersReducedMotion()) return;
      // Hidden, or a scrollbar would flash while the content does not fit yet.
      animation = popup.animate(
        [
          { height: `${from}px`, overflow: 'hidden' },
          { height: `${height}px`, overflow: 'hidden' },
        ],
        motionTiming(popup, 'base', 'standard'),
      );
    });
    mutation.observe(popup, { subtree: true, childList: true, characterData: true });

    return () => {
      resize.disconnect();
      mutation.disconnect();
      animation?.cancel();
    };
  }, []);
}
