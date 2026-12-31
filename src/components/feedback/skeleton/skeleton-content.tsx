'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { cn } from '../../../lib/cn';
import { activeElementOf, hasFocus } from '../../../lib/has-focus';
import { Crossfade } from '../shared/crossfade';

export interface SkeletonContentProps extends ComponentProps<'div'> {
  /** Shows `skeleton` while true and the children once false. */
  loading: boolean;
  /** Skeletons laid out like the content. Hidden from screen readers. */
  skeleton: ReactNode;
  /** The content. Not rendered while `loading`. */
  children?: ReactNode;
  /**
   * What a screen reader hears when loading starts. Pass `null` when something
   * else says it, such as on all but one of several areas that load together.
   * @default 'Loading'
   */
  loadingLabel?: string | null;
}

/**
 * Cross-fades from skeletons to the content in the same spot, and back. Where the
 * two differ in height, or in width in a container that takes its width from
 * them, the box eases to the new size. The area is `aria-busy` while loading. If focus was in the content when loading
 * starts again, it stays on this element.
 */
export function SkeletonContent({
  loading,
  skeleton,
  children,
  loadingLabel = 'Loading',
  className,
  ...props
}: SkeletonContentProps) {
  const body = useRef<HTMLDivElement>(null);

  // Set after the live region is in the page, or it has nothing new to announce.
  const [message, setMessage] = useState('');
  useEffect(() => {
    setMessage(loading ? (loadingLabel ?? '') : '');
  }, [loading, loadingLabel]);

  // Content on its way out is inert, which would drop its focus to <body>.
  useLayoutEffect(() => {
    const box = body.current;
    const root = box?.parentElement;
    const active = box && activeElementOf(box);
    if (!loading || !box || !root || !active || !box.contains(active)) return;
    if (!root.hasAttribute('tabindex')) {
      root.setAttribute('tabindex', '-1');
      const release = () => {
        // Only the window lost focus: this element still has it, and would lose it.
        if (hasFocus(root)) return;
        root.removeAttribute('tabindex');
        root.removeEventListener('blur', release);
      };
      root.addEventListener('blur', release);
    }
    // Stays, so that the focus ring fades out as well as in.
    root.setAttribute('data-focus-held', '');
    root.focus({ preventScroll: true });
  }, [loading]);

  return (
    <div
      {...props}
      className={cn(
        'focus-visible:shadow-focus-accent focus-visible:outline-hidden data-focus-held:motion-state',
        className,
      )}
    >
      {/* Outside the busy area, which may keep what is in it from being announced. */}
      {loadingLabel === null ? null : (
        <span role="status" className="sr-only">
          {message}
        </span>
      )}
      <div
        ref={body}
        aria-busy={loading || undefined}
        data-slot="skeleton-content"
        className="min-w-0"
      >
        <Crossfade as="div" resize="both" swapKey={loading ? 'skeleton' : 'content'}>
          {loading ? (
            <div aria-hidden data-slot="skeleton-placeholder">
              {skeleton}
            </div>
          ) : (
            children
          )}
        </Crossfade>
      </div>
    </div>
  );
}
