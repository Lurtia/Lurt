import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

export type SkeletonShape = 'text' | 'title' | 'circle' | 'button' | 'block';

// The lines and blocks give way in a narrow row; a circle and a button keep their size.
const shapes: Record<SkeletonShape, string> = {
  text: 'h-3 w-full min-w-0 max-w-full rounded-control',
  title: 'h-5 w-40 min-w-0 max-w-full rounded-control',
  circle: 'size-12 shrink-0 rounded-full',
  button: 'h-10 w-24 max-w-full shrink-0 rounded-control',
  block: 'h-28 w-full min-w-0 max-w-full rounded-xl',
};

export interface SkeletonProps extends ComponentProps<'span'> {
  /** @default 'text' */
  shape?: SkeletonShape;
}

/**
 * The outline of content that is still loading. Change its size with `className`.
 *
 * It is hidden from screen readers and appears and leaves at once: use
 * `SkeletonContent` to announce the loading and to fade to the content.
 */
export function Skeleton({ shape = 'text', className, ...props }: SkeletonProps) {
  return (
    <span
      aria-hidden
      {...props}
      data-shape={shape}
      className={cn(
        'block animate-pulse bg-row-hover motion-reduce:animate-none',
        // Forced colours drop the fill, which is all there is to see.
        'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
        shapes[shape],
        className,
      )}
    />
  );
}
