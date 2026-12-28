'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';

import { cn } from '../../../lib/cn';

/** The Figma "Columns" of a grid. */
export type GridColumns = 1 | 2 | 3 | 4 | 6 | 12;
/** The Figma "Gap" of a grid, in pixels at the default root font size. */
export type GridGap = 8 | 16 | 24;
/** `base` is every width; the others start at the theme's breakpoint. */
export type GridBreakpoint = 'base' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/** Besides these, takes every prop of a `<div>`. */
export interface GridProps extends useRender.ComponentProps<'div'> {
  /**
   * A number of equal columns, or one for each width of the window it changes
   * at: `{ base: 1, sm: 2, lg: 4 }`. A width left out keeps the number below
   * it.
   * @default 1
   */
  columns?: GridColumns | Partial<Record<GridBreakpoint, GridColumns>>;
  /**
   * The space between columns and between rows. A new value eases into place
   * while the grid stays mounted.
   * @default 8
   */
  gap?: GridGap;
}

const gaps: Record<GridGap, string> = { 8: 'gap-2', 16: 'gap-4', 24: 'gap-6' };

// Written out: Tailwind only builds the classes it can read.
const columnClasses: Record<GridBreakpoint, Record<GridColumns, string>> = {
  base: {
    1: 'grid-cols-1',
    2: 'grid-cols-2',
    3: 'grid-cols-3',
    4: 'grid-cols-4',
    6: 'grid-cols-6',
    12: 'grid-cols-12',
  },
  xs: {
    1: 'xs:grid-cols-1',
    2: 'xs:grid-cols-2',
    3: 'xs:grid-cols-3',
    4: 'xs:grid-cols-4',
    6: 'xs:grid-cols-6',
    12: 'xs:grid-cols-12',
  },
  sm: {
    1: 'sm:grid-cols-1',
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-3',
    4: 'sm:grid-cols-4',
    6: 'sm:grid-cols-6',
    12: 'sm:grid-cols-12',
  },
  md: {
    1: 'md:grid-cols-1',
    2: 'md:grid-cols-2',
    3: 'md:grid-cols-3',
    4: 'md:grid-cols-4',
    6: 'md:grid-cols-6',
    12: 'md:grid-cols-12',
  },
  lg: {
    1: 'lg:grid-cols-1',
    2: 'lg:grid-cols-2',
    3: 'lg:grid-cols-3',
    4: 'lg:grid-cols-4',
    6: 'lg:grid-cols-6',
    12: 'lg:grid-cols-12',
  },
  xl: {
    1: 'xl:grid-cols-1',
    2: 'xl:grid-cols-2',
    3: 'xl:grid-cols-3',
    4: 'xl:grid-cols-4',
    6: 'xl:grid-cols-6',
    12: 'xl:grid-cols-12',
  },
  '2xl': {
    1: '2xl:grid-cols-1',
    2: '2xl:grid-cols-2',
    3: '2xl:grid-cols-3',
    4: '2xl:grid-cols-4',
    6: '2xl:grid-cols-6',
    12: '2xl:grid-cols-12',
  },
};

const breakpoints = Object.keys(columnClasses) as GridBreakpoint[];

/**
 * Places items in equal columns. A plain `div`: give it the meaning of its
 * content with `render`, as `render={<ul />}`.
 */
export function Grid({ columns = 1, gap = 8, className, render, ref, ...props }: GridProps) {
  const counts = typeof columns === 'number' ? { base: columns } : { base: 1 as const, ...columns };
  return useRender({
    defaultTagName: 'div',
    render,
    ref,
    props: mergeProps<'div'>(
      {
        className: cn(
          'grid w-full min-w-0 wrap-break-word motion-layout-gap',
          // A class of the item itself wins: :where adds no specificity.
          '[:where(&>*)]:min-w-0',
          gaps[gap],
          breakpoints.map((breakpoint) => {
            const count = counts[breakpoint];
            return count && columnClasses[breakpoint][count];
          }),
          className,
        ),
      },
      props,
    ),
  });
}
