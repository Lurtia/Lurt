'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

/**
 * Measures the active item of a container so one indicator can slide between
 * items. Base UI Tabs has its own (`Tabs.Indicator`); this is for the rest.
 *
 *     const { ref, style, hidden } = useIndicator<HTMLDivElement>('[data-pressed]');
 *     <div ref={ref} className="relative">
 *       {style && <span className="motion-indicator" style={style} data-hidden={hidden || undefined} />}
 *       …items, positioned `relative` so they paint above…
 *     </div>
 */
export function useIndicator<T extends HTMLElement>(activeSelector = '[data-active]') {
  const ref = useRef<T>(null);
  const [rect, setRect] = useState<{ left: number; top: number; width: number; height: number }>();
  const [hidden, setHidden] = useState(true);

  useLayoutEffect(() => {
    const container = ref.current;
    if (!container) return;

    const measure = () => {
      const active = container.querySelector<HTMLElement>(activeSelector);
      setHidden(!active);
      if (!active) return;
      // offset* ignore transforms, so a popup that is still scaling in measures right.
      let left = 0;
      let top = 0;
      let node: HTMLElement | null = active;
      while (node && node !== container) {
        left += node.offsetLeft;
        top += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      const next = { left, top, width: active.offsetWidth, height: active.offsetHeight };
      setRect((current) =>
        current &&
        current.left === next.left &&
        current.top === next.top &&
        current.width === next.width &&
        current.height === next.height
          ? current
          : next,
      );
    };

    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(container);
    const mutation = new MutationObserver(measure);
    mutation.observe(container, { subtree: true, childList: true, attributes: true });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, [activeSelector]);

  const style = rect && {
    '--indicator-left': `${rect.left}px`,
    '--indicator-top': `${rect.top}px`,
    '--indicator-width': `${rect.width}px`,
    '--indicator-height': `${rect.height}px`,
  };

  return { ref, style: style as CSSProperties | undefined, hidden };
}
