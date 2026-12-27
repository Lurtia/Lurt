'use client';

import type { ComponentProps, ReactNode } from 'react';

import { Crossfade } from '../shared/crossfade';

export interface SkeletonContentProps extends ComponentProps<'div'> {
  /** Shows `skeleton` while true and the children once false. */
  loading: boolean;
  /** Skeletons laid out like the content. Hidden from screen readers. */
  skeleton: ReactNode;
  /** The content. Not rendered while `loading`. */
  children?: ReactNode;
}

/**
 * Cross-fades from skeletons to the content in the same spot, and back. Where the
 * two differ in height, the height eases too; the width is the container's to set.
 */
export function SkeletonContent({
  loading,
  skeleton,
  children,
  className,
  ...props
}: SkeletonContentProps) {
  return (
    <div {...props} aria-busy={loading || undefined} className={className}>
      {/* Its own element, so a `className` such as `flex` cannot unstack the two. */}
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
  );
}
