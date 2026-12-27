import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

export type SkeletonShape = 'text' | 'title' | 'circle' | 'button' | 'block';

const shapes: Record<SkeletonShape, string> = {
  text: 'h-3 w-full rounded-full',
  title: 'h-5 w-40 rounded-full',
  circle: 'size-12 rounded-full',
  button: 'h-10 w-24 rounded-full',
  block: 'h-28 w-full rounded-xl',
};

export interface SkeletonProps extends ComponentProps<'span'> {
  /** @default 'text' */
  shape?: SkeletonShape;
}

/** The outline of content that is still loading. Change its size with `className`. */
export function Skeleton({ shape = 'text', className, ...props }: SkeletonProps) {
  return (
    <span
      aria-hidden
      {...props}
      data-shape={shape}
      className={cn(
        'block shrink-0 animate-pulse bg-row-hover motion-reduce:animate-none',
        shapes[shape],
        className,
      )}
    />
  );
}
