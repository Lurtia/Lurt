'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';

import { cn } from '../../../lib/cn';
import { headingVariants } from './text-variants';

/** The Figma "Level" of a heading: its look, not its rank in the page. */
export type HeadingLevel =
  | 'display-2xl'
  | 'display-xl'
  | 'display-lg'
  | 'display-md'
  | 'display-sm'
  | 'display-xs'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6';

/** Besides these, takes every prop of a heading element. */
export interface HeadingProps extends useRender.ComponentProps<'h1'> {
  /** Merged last: a class here wins over the heading's own. */
  className?: string;
  /**
   * The Figma "Level" property: the text style. It also picks the element, `h1`
   * to `h6` for those levels and `h1` for the display ones. Pick the element
   * that fits the outline of the page with `render={<h2 />}`.
   * @default 'display-2xl'
   */
  level?: HeadingLevel;
}

/** A title in one of the display or heading text styles. */
export function Heading({ className, level = 'display-2xl', render, ref, ...props }: HeadingProps) {
  return useRender({
    defaultTagName: level.startsWith('h') ? (level as 'h1') : 'h1',
    render,
    ref,
    props: mergeProps<'h1'>(
      // An empty one takes no room and is no empty heading.
      { className: cn(headingVariants({ level }), 'empty:hidden', className) },
      props,
    ),
  });
}
