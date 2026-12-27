'use client';

import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';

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
 * two differ in height, the height eases too; the width is the container's to set.
 * The area is `aria-busy` while loading.
 */
export function SkeletonContent({
  loading,
  skeleton,
  children,
  loadingLabel = 'Loading',
  className,
  ...props
}: SkeletonContentProps) {
  // Set after the live region is in the page, or it has nothing new to announce.
  const [message, setMessage] = useState('');
  useEffect(() => {
    setMessage(loading ? (loadingLabel ?? '') : '');
  }, [loading, loadingLabel]);

  return (
    <div {...props} className={className}>
      {/* Outside the busy area, which may keep what is in it from being announced. */}
      {loadingLabel === null ? null : (
        <span role="status" className="sr-only">
          {message}
        </span>
      )}
      <div
        aria-busy={loading || undefined}
        data-slot="skeleton-content"
        className="min-w-0"
      >
        <Crossfade as="div" resize swapKey={loading ? 'skeleton' : 'content'}>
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
