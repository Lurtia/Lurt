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
   * the box eases to the new height. Reduced motion changes it instantly.
   */
  resize?: boolean;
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
            )}
          >
            {layer.node}
          </Tag>
        </Presence>
      ))}
    </Tag>
  );
}

/** Eases the box from its height with the old content to the one with the new. */
function useResize(box: RefObject<HTMLElement | null>, swapKey: string, resize: boolean) {
  const last = useRef({ key: swapKey, height: 0 });
  const animation = useRef<Animation | undefined>(undefined);

  // The content can change size by itself, without this rendering.
  useLayoutEffect(() => {
    const element = box.current;
    if (!resize || !element || typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(() => {
      last.current.height = element.offsetHeight;
    });
    observer.observe(element, { box: 'border-box' });
    return () => observer.disconnect();
  }, [box, resize]);

  useLayoutEffect(() => {
    const element = box.current;
    if (!resize || !element) return;
    const { key, height } = last.current;
    last.current.key = swapKey;
    if (key === swapKey || typeof element.animate !== 'function' || prefersReducedMotion()) {
      last.current.height = element.offsetHeight;
      return;
    }
    // Mid-way through the last swap, carry on from what is on screen.
    const from = animation.current?.playState === 'running' ? element.offsetHeight : height;
    animation.current?.cancel();
    const to = element.offsetHeight;
    last.current.height = to;
    if (from === to) return;
    animation.current = element.animate(
      [
        { height: `${from}px`, overflow: 'clip' },
        { height: `${to}px`, overflow: 'clip' },
      ],
      motionTiming(element, 'base', 'standard'),
    );
  });
}
