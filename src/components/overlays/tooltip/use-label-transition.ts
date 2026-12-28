'use client';

import { useCallback } from 'react';

/**
 * Eases an open bubble from one label to the next: the box changes size and the
 * new text fades in over the old one (rules, "Motion"). Goes on a clipping box
 * whose only child is the label.
 */
export function useLabelTransition() {
  return useCallback((box: HTMLSpanElement | null) => {
    const label = box?.firstElementChild as HTMLElement | null | undefined;
    // jsdom has no Web Animations: the label then simply changes.
    if (!box || !label || typeof box.animate !== 'function') return;

    const view = box.ownerDocument.defaultView!;
    // Layout sizes: the bubble's entry scale does not show in them.
    const size = () => {
      const { width, height } = view.getComputedStyle(box);
      return { width, height };
    };
    let shown = { ...size(), label: label.cloneNode(true) as HTMLElement };
    let resize: Animation | undefined;
    let appear: Animation | undefined;
    let ghost: HTMLElement | undefined;
    const opacity = (element: Element) => Number(view.getComputedStyle(element).opacity);

    const observer = new view.MutationObserver(() => {
      // Halfway through a change, the next one starts where things are now: the
      // box at its size, and each text as faded as it is.
      const from = resize && resize.playState !== 'finished' ? size() : shown;
      const leaving = opacity(label);
      const returning =
        ghost?.isConnected && ghost.textContent === label.textContent ? opacity(ghost) : 0;
      resize?.cancel();
      resize = undefined;
      appear?.cancel();
      ghost?.remove();
      label.style.width = '';
      const to = size();

      const style = view.getComputedStyle(box);
      const duration = style.getPropertyValue('--lurt-duration-quick').trim();
      const timing = {
        duration: parseFloat(duration) * (duration.endsWith('ms') ? 1 : 1000) || 0,
        easing: style.getPropertyValue('--lurt-ease-standard').trim() || 'ease',
      };
      const still = view.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!still && (from.width !== to.width || from.height !== to.height)) {
        // The text is laid out at its new size and clipped, so it never rewraps.
        label.style.width = to.width;
        resize = box.animate(
          [
            { width: from.width, height: from.height },
            { width: to.width, height: to.height },
          ],
          timing,
        );
        resize.onfinish = () => {
          label.style.width = '';
        };
      }

      const next = label.cloneNode(true) as HTMLElement;
      const old = shown.label;
      old.setAttribute('aria-hidden', 'true');
      Object.assign(old.style, {
        position: 'absolute',
        top: '0',
        insetInlineStart: '0',
        width: shown.width,
      });
      box.append(old);
      ghost = old;
      old.animate([{ opacity: leaving }, { opacity: 0 }], { ...timing, fill: 'forwards' }).onfinish =
        () => old.remove();
      appear = label.animate([{ opacity: returning }, { opacity: 1 }], timing);
      shown = { ...to, label: next };
    });
    observer.observe(label, { childList: true, characterData: true, subtree: true });

    return () => {
      observer.disconnect();
      resize?.cancel();
      ghost?.remove();
    };
  }, []);
}
