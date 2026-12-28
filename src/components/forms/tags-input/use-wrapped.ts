'use client';

import { useLayoutEffect, type RefObject } from 'react';

/**
 * Sets `data-wrapped` when the tags and the input do not fit one line. It asks
 * what one line would need, not where things are now, so the wider padding of a
 * wrapped field cannot make it flip back and forth.
 */
function check(row: HTMLElement) {
  // Not rendered, as in a hidden panel: ask again once it has a size.
  if (row.offsetWidth === 0) return;
  const tags = row.querySelectorAll<HTMLElement>(':scope > [data-tag-value]:not([data-leaving])');
  const sizer = row.querySelector<HTMLElement>('[data-tags-sizer]')!;
  const field = sizer.parentElement!;

  const wrapped = row.hasAttribute('data-wrapped');
  if (wrapped) row.removeAttribute('data-wrapped');
  const style = getComputedStyle(row);
  const room = row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  // The gap on one line, which data-wrapped may replace.
  const gap = parseFloat(style.columnGap) || 0;
  if (wrapped) row.setAttribute('data-wrapped', '');

  const { minWidth, marginInlineEnd } = getComputedStyle(field);
  let needed =
    Math.max(parseFloat(minWidth) || 0, sizer.offsetWidth) + (parseFloat(marginInlineEnd) || 0);
  for (const tag of tags) needed += tag.offsetWidth + gap;
  row.toggleAttribute('data-wrapped', tags.length > 0 && needed > room + 0.5);
}

export function useWrapped(ref: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    if (ref.current) check(ref.current);
  });

  useLayoutEffect(() => {
    const row = ref.current;
    if (!row || typeof ResizeObserver !== 'function') return;
    let width = row.offsetWidth;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (row.offsetWidth === width) return;
      width = row.offsetWidth;
      // In the next frame: changing the height from inside the observer is reported as an error.
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => check(row));
    });
    observer.observe(row);
    // The tags are wider or narrower once the font is there.
    void row.ownerDocument.fonts?.ready.then(() => row.isConnected && check(row));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
