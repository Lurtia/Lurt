'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';

import { cn } from '../../../lib/cn';

/** The Figma "Size" of a container. */
export type ContainerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/** Besides these, takes every prop of a `<div>`. */
export interface ContainerProps extends useRender.ComponentProps<'div'> {
  /**
   * The widest the container gets, side padding included: 480, 640, 768, 960,
   * 1200 or 1440px at the default root font size. A new value eases into place
   * while the container stays mounted.
   * @default 'xs'
   */
  size?: ContainerSize;
}

// 16px at the sides up to `sm`, 24px from `md`.
const sizes: Record<ContainerSize, string> = {
  xs: 'max-w-page-xs px-4',
  sm: 'max-w-page-sm px-4',
  md: 'max-w-page-md px-6',
  lg: 'max-w-page-lg px-6',
  xl: 'max-w-page-xl px-6',
  '2xl': 'max-w-page-2xl px-6',
};

/**
 * Keeps a page to a readable width, centred. A plain `div`: make it a landmark
 * with `render={<main />}`.
 */
export function Container({ size = 'xs', className, render, ref, ...props }: ContainerProps) {
  return useRender({
    defaultTagName: 'div',
    render,
    ref,
    props: mergeProps<'div'>(
      {
        className: cn(
          'mx-auto w-full min-w-0 wrap-break-word motion-layout-width',
          sizes[size],
          className,
        ),
      },
      props,
    ),
  });
}
