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
    // While an animation runs, this is the height it is heading for.
    let height = popup.offsetHeight;
    let animation: Animation | undefined;
    const running = () => animation !== undefined && animation.playState !== 'finished';
    const body = () => popup.querySelector(':scope > [data-drawer-body]');
    const rest = () => body()?.removeAttribute('data-resizing');

    // Follows what needs no easing: the window, a panel animating by itself.
    const resize = new ResizeObserver(() => {
      if (!running()) height = popup.offsetHeight;
    });
    resize.observe(popup);

    const change = () => {
      // Mid-way through the last change, carry on from what is on screen.
      const from = running() ? popup.offsetHeight : height;
      const time = running() ? animation!.currentTime : null;
      animation?.cancel();
      const to = popup.offsetHeight;
      // Still heading for the same height: starting over would only slow it down.
      if (time !== null && to === height) {
        animation!.play();
        animation!.currentTime = time;
        return;
      }
      animation = undefined;
      height = to;
      rest();
      if (from === to || prefersReducedMotion()) return;
      // Content that will fit, and only does not fit yet, must not flash a
      // scrollbar on the way.
      const box = body();
      const fits = box !== null && box.scrollHeight <= box.clientHeight;
      // Hidden, or a scrollbar would flash on the sheet itself.
      animation = popup.animate(
        [
          { height: `${from}px`, overflow: 'hidden' },
          { height: `${to}px`, overflow: 'hidden' },
        ],
        motionTiming(popup, 'base', 'standard'),
      );
      if (fits) box.setAttribute('data-resizing', '');
      // Measured while something inside was still growing, the height falls
      // short: the rest of the way is eased too, before it is painted.
      animation.onfinish = () => {
        rest();
        change();
      };
    };

    // Runs after the content has changed and before the browser paints.
    const mutation = new MutationObserver((records) => {
      // Base UI writes the height it sees into the popup's own style, on every
      // frame of the easing.
      const own = (record: MutationRecord) =>
        record.target === popup && record.attributeName === 'style';
      if (!running() || !records.every(own)) change();
    });
    mutation.observe(popup, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'open'],
    });
    // An image arriving changes no nodes. WebKit may give it a size before it
    // lays the sheet out again, so this looks once more on the next frame.
    let frame = 0;
    const loaded = () => {
      change();
      frame = requestAnimationFrame(change);
    };
    popup.addEventListener('load', loaded, true);

    return () => {
      resize.disconnect();
      mutation.disconnect();
      popup.removeEventListener('load', loaded, true);
      cancelAnimationFrame(frame);
      animation?.cancel();
    };
  }, []);
}
