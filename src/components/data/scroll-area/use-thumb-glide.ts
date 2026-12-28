'use client';

import { useEffect, type RefObject } from 'react';

import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';

interface Thumb {
  shown: boolean;
  size: number;
  offset: number;
  scroll: number;
  /** The content and the box, along the axis. */
  content: number;
  view: number;
}

const names = {
  vertical: {
    size: 'height',
    overflow: 'data-has-overflow-y',
    variable: '--scroll-area-thumb-height',
    content: 'scrollHeight',
    view: 'clientHeight',
    scroll: 'scrollTop',
  },
  horizontal: {
    size: 'width',
    overflow: 'data-has-overflow-x',
    variable: '--scroll-area-thumb-width',
    content: 'scrollWidth',
    view: 'clientWidth',
    scroll: 'scrollLeft',
  },
} as const;

/**
 * Base UI sizes and places the thumb at once. That is right while scrolling, but
 * when the content or the box changes size the thumb eases to its new length and
 * place, and it keeps them while its scrollbar fades out.
 */
export function useThumbGlide(
  ref: RefObject<HTMLDivElement | null>,
  axis: 'vertical' | 'horizontal',
) {
  useEffect(() => {
    const scrollbar = ref.current;
    const thumb = scrollbar?.firstElementChild as HTMLElement | null | undefined;
    const viewport = scrollbar?.parentElement?.querySelector<HTMLElement>(
      ':scope > [data-slot="scroll-area-viewport"]',
    );
    if (!scrollbar || !thumb || !viewport || typeof thumb.animate !== 'function') return;

    const name = names[axis];
    const vertical = axis === 'vertical';
    let last: Thumb | undefined;
    let glide: Animation | undefined;

    const update = () => {
      const content = viewport[name.content];
      const view = viewport[name.view];
      // Base UI writes the place at once, the size and the attribute with the
      // next render. A thumb that goes is held from the first of these, one
      // that comes counts from the last.
      const shown = content > view && (scrollbar.hasAttribute(name.overflow) || !!last?.shown);
      const place = /translate3d\(([^,]+),([^,)]+)/.exec(thumb.style.transform);
      const next: Thumb = {
        shown,
        size: parseFloat(scrollbar.style.getPropertyValue(name.variable)) || 0,
        offset: parseFloat(place?.[vertical ? 2 : 1] ?? '') || 0,
        scroll: viewport[name.scroll],
        content,
        view,
      };
      const before = last;
      last = next;
      if (!before) return;

      const running = glide?.playState === 'running';
      const hiding = before.shown && !shown;
      const resized = next.size !== before.size;
      // A new place without scrolling, or with another size of the content or
      // the box (which may scroll it too), comes from the layout.
      const layout =
        next.scroll === before.scroll || content !== before.content || view !== before.view;
      const moved = next.offset !== before.offset && layout;
      if (!hiding && !(shown && (before.shown || running) && (resized || moved))) return;
      // While it fades out it stays as it was, which is not motion.
      if (!hiding && prefersReducedMotion()) return glide?.cancel();

      // From what is on screen, which is halfway if a glide is running.
      const style = running ? getComputedStyle(thumb) : undefined;
      const size = style ? parseFloat(style[name.size]) : before.size;
      const shift =
        parseFloat(style?.translate.split(' ')[vertical ? 1 : 0] ?? '') ||
        // 'none', or a single value when there is no vertical part.
        0;
      const translate = shift + before.offset - next.offset;
      const from = {
        [name.size]: `${size}px`,
        translate: vertical ? `0px ${translate}px` : `${translate}px 0px`,
      };
      const to = hiding ? from : { [name.size]: `${next.size}px`, translate: '0px 0px' };
      glide?.cancel();
      // Longer than the fade of the scrollbar, so a held thumb outlasts it.
      glide = thumb.animate([from, to], motionTiming(thumb, 'base', 'standard'));
    };

    update();
    const observer = new MutationObserver(update);
    observer.observe(scrollbar, {
      subtree: true,
      attributeFilter: ['style', name.overflow],
    });
    return () => {
      observer.disconnect();
      glide?.cancel();
    };
  }, [ref, axis]);
}
