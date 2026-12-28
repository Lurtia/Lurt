'use client';

// The one panel slides to another trigger, and eases when it is shifted to stay
// on screen as its size changes. Only those moves are transitioned, under
// data-moving: left on, it would make the panel trail behind a scrolling page.
import { useCallback, useLayoutEffect, useRef } from 'react';

/** Marks the panel as moving until its transitions have ended. */
function mover(element: HTMLElement) {
  let move = 0;
  return () => {
    const current = ++move;
    element.setAttribute('data-moving', '');
    const arrive = () => {
      if (current !== move) return;
      const running = element.getAnimations?.() ?? [];
      if (running.length === 0) return element.removeAttribute('data-moving');
      // A slide that is cancelled has given way to another: look again.
      void Promise.allSettled(running.map((animation) => animation.finished)).then(() =>
        requestAnimationFrame(arrive),
      );
    };
    requestAnimationFrame(arrive);
  };
}

/** Takes the open `value`; returns the ref of the positioner. */
export function usePanelGlide(value: unknown) {
  const move = useRef<(() => void) | null>(null);
  const previous = useRef(value);

  // Before Base UI has placed the panel by its new trigger.
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from != null && value != null && from !== value) move.current?.();
  }, [value]);

  return useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    move.current = mover(element);
    // Base UI writes the size the panel is heading for on the positioner.
    const size = () => {
      const width = element.style.getPropertyValue('--positioner-width');
      const height = element.style.getPropertyValue('--positioner-height');
      return width && height ? `${width} ${height}` : '';
    };
    let last = size();
    const sizes = new MutationObserver(() => {
      const next = size();
      if (!next || next === last) return;
      if (last) move.current?.();
      last = next;
    });
    sizes.observe(element, { attributeFilter: ['style'] });
    return () => {
      sizes.disconnect();
      move.current = null;
    };
  }, []);
}
