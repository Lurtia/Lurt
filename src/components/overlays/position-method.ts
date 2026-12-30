'use client';

import { useCallback, useState, type Ref } from 'react';

// Until Base UI has placed a popup, its positioner is `fixed`, so that a focus
// that moves in early cannot scroll the page. The place is measured then, against
// the page, and applied as `absolute`, against the nearest positioned element.
// The two differ where the popup is portalled into a positioned element, its own
// `container` or that of a popup around it: for a frame it is far from its
// trigger, and focusing something in it scrolls the page there. Such a popup is
// placed as `fixed` throughout.

function isPositioned(start: Element) {
  const root = start.ownerDocument.documentElement;
  let element: Element | undefined = start;
  while (element && element !== root) {
    if (getComputedStyle(element).position !== 'static') return true;
    element = element.parentElement ?? (element.getRootNode() as ShadowRoot).host;
  }
  return false;
}

/**
 * The `positionMethod` of a Base UI positioner and the ref it goes on. `ref` is
 * what else the positioner's element is handed to.
 */
export function usePositionMethod(ref?: Ref<HTMLDivElement>) {
  const [positionMethod, setPositionMethod] = useState<'absolute' | 'fixed'>('absolute');
  const positionerRef = useCallback(
    (element: HTMLDivElement | null) => {
      // In the commit that mounts it, so before the place is first measured.
      if (element?.parentElement) {
        setPositionMethod(isPositioned(element.parentElement) ? 'fixed' : 'absolute');
      }
      if (typeof ref === 'function') return ref(element);
      if (!ref) return;
      ref.current = element;
      return () => {
        ref.current = null;
      };
    },
    [ref],
  );
  return { positionMethod, positionerRef };
}
