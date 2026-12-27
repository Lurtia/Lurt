'use client';

import type { ComponentProps, ReactNode } from 'react';

import { Presence } from '../../../lib/presence';

export interface SkeletonContentProps extends ComponentProps<'div'> {
  loading: boolean;
  /** Skeletons laid out like the content, shown while `loading`. */
  skeleton: ReactNode;
  /** The content. Not rendered while `loading`. */
  children?: ReactNode;
}

/** Cross-fades from skeletons to the content in the same spot, and back. */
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
      <div className="grid grid-cols-[minmax(0,1fr)]">
        <Presence present={loading}>
          <div aria-hidden className="col-start-1 row-start-1 motion-fade">
            {skeleton}
          </div>
        </Presence>
        <Presence present={!loading}>
          <div className="col-start-1 row-start-1 motion-fade">{children}</div>
        </Presence>
      </div>
    </div>
  );
}
