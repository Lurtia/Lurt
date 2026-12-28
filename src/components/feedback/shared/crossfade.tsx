'use client';

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

import { cn } from '../../../lib/cn';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { Presence } from '../../../lib/presence';

interface Layer {
  key: string;
  node: ReactNode;
}

/** How many old contents may still be fading out under the new one. */
const fading = 3;

/**
 * Cross-fades its content whenever `swapKey` changes: the old content stays,
 * inert, while it fades out behind the new one. So do the ones before it, when
 * the content changes again before they are gone.
 */
export function Crossfade({
  swapKey,
  as: Tag = 'span',
  resize = false,
  className,
  children,
}: {
  swapKey: string;
  /** `div` when the content is more than text. */
  as?: 'span' | 'div';
  /**
   * For contents of different heights: the old one leaves the layout at once and
   * the box eases to the new height. `'both'` eases the width too, where the
   * content sets it. Reduced motion changes the size instantly.
   */
  resize?: boolean | 'both';
  className?: string;
  children: ReactNode;
}) {
  const shown = useRef(children);
  const [state, setState] = useState<{ key: string; previous: Layer[] }>({
    key: swapKey,
    previous: [],
  });

  if (state.key !== swapKey) {
    const older = state.previous.filter((layer) => layer.key !== swapKey);
    setState({
      key: swapKey,
      previous: [{ key: state.key, node: shown.current }, ...older].slice(0, fading),
    });
  }
  useLayoutEffect(() => {
    shown.current = children;
  });

  const box = useRef<HTMLElement | null>(null);
  const setBox = useCallback((element: HTMLElement | null) => {
    box.current = element;
  }, []);
  useResize(box, swapKey, resize);

  const current = { key: swapKey, node: children };
  const { previous } = state;
  // Ordered by key, not by age: a node React moves loses its running transition,
  // so swapping straight back would jump to full opacity.
  const layers = [...previous.filter((layer) => layer.key !== swapKey), current].sort((a, b) =>
    a.key.localeCompare(b.key),
  );

  return (
    <Tag
      ref={setBox}
      className={cn(
        'grid grid-cols-[minmax(0,1fr)]',
        // The clip margin leaves room for a focus ring while the height changes.
        resize && 'relative [overflow-clip-margin:4px]',
        className,
      )}
    >
      {layers.map((layer) => (
        <Presence key={layer.key} present={layer.key === swapKey} appear={previous.length > 0}>
          <Tag
            className={cn(
              'col-start-1 row-start-1 motion-fade',
              // Its own `inert`, not an ancestor's: Tailwind's `inert:` matches both,
              // and a surface that is closing must keep its height.
              resize && '[&[inert]]:absolute [&[inert]]:inset-x-0 [&[inert]]:top-0',
              // Its own height, not the row's, to tell when that changes.
              resize === 'both' && 'self-start',
            )}
          >
            {layer.node}
          </Tag>
        </Presence>
      ))}
    </Tag>
  );
}

interface Size {
  width: number;
  height: number;
}

/** Fractional, and blind to the transforms of a surface that is still opening. */
function sizeOf(element: Element): Size {
  const { width, height } = getComputedStyle(element);
  return { width: parseFloat(width) || 0, height: parseFloat(height) || 0 };
}

/** Eases the box from its size with the old content to the one with the new. */
function useResize(box: RefObject<HTMLElement | null>, swapKey: string, resize: boolean | 'both') {
  const both = resize === 'both';
  const last = useRef({ key: swapKey, width: 0, height: 0 });
  /** The last easing, the width it ends at and how to stop it. */
  const easing = useRef<{ animation: Animation; width: number; stop: () => void }>(undefined);

  // The content can change size by itself, without this rendering.
  useLayoutEffect(() => {
    const element = box.current;
    if (!resize || !element || typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(() => {
      Object.assign(last.current, sizeOf(element));
    });
    observer.observe(element, { box: 'border-box' });
    return () => observer.disconnect();
  }, [box, resize]);

  useLayoutEffect(() => {
    const element = box.current;
    if (!resize || !element) return;
    const { key, width, height } = last.current;
    last.current.key = swapKey;
    if (key === swapKey) {
      Object.assign(last.current, sizeOf(element));
      return;
    }
    // Mid-way through the last swap, carry on from what is on screen.
    const running = easing.current?.animation.playState === 'running' ? easing.current : undefined;
    const from = running ? sizeOf(element) : { width, height };
    easing.current?.stop();
    if (both) {
      // What is on its way out keeps the width it had, so none of it reflows.
      const had = running?.width ?? width;
      for (const layer of element.children as HTMLCollectionOf<HTMLElement>) {
        if (!layer.hasAttribute('inert')) layer.style.width = '';
        else if (had) layer.style.width ||= `${had}px`;
      }
    }
    if (typeof element.animate !== 'function' || prefersReducedMotion()) {
      Object.assign(last.current, sizeOf(element));
      return;
    }

    const ease = (from: Size) => {
      easing.current?.stop();
      const to = sizeOf(element);
      Object.assign(last.current, to);
      const wider = both && Math.abs(to.width - from.width) > 0.5;
      if (!wider && Math.abs(to.height - from.height) <= 0.5) return;

      const layer = both ? element.querySelector(':scope > :not([inert])') : null;
      const natural = layer ? sizeOf(layer).height : 0;
      const timing = motionTiming(element, 'base', 'standard');
      const frame = (size: Size): Keyframe => ({
        height: `${size.height}px`,
        ...(wider && { width: `${size.width}px` }),
        overflow: 'clip',
      });
      const animation = element.animate([frame(from), frame(to)], timing);
      // Laid out at its final width from the start: clipped, not rewrapped on the way.
      const held = wider
        ? layer?.animate([{ width: `${to.width}px` }, { width: `${to.width}px` }], timing)
        : undefined;
      // Content that changes height on the way, such as a picture arriving, is eased to as well.
      let watch: ResizeObserver | undefined;
      if (layer && typeof ResizeObserver === 'function') {
        watch = new ResizeObserver(() => {
          if (animation.playState !== 'running') return;
          if (Math.abs(sizeOf(layer).height - natural) > 0.5) ease(sizeOf(element));
        });
        watch.observe(layer, { box: 'border-box' });
      }
      easing.current = {
        animation,
        width: to.width,
        stop: () => {
          watch?.disconnect();
          held?.cancel();
          animation.cancel();
        },
      };
    };
    ease(from);
  });
}
