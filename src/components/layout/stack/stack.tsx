'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';

import { cn } from '../../../lib/cn';

/** The Figma "Direction" of a stack. */
export type StackOrientation = 'vertical' | 'horizontal';
/** The Figma "Gap" of a stack, in pixels at the default root font size. */
export type StackGap = 4 | 8 | 12 | 16 | 24 | 32;
/** Where the items sit across the direction of the stack. */
export type StackAlign = 'start' | 'center' | 'end' | 'stretch';
/** How the items are spread along the direction of the stack. */
export type StackJustify = 'start' | 'center' | 'between';

/** Besides these, takes every prop of a `<div>`. */
export interface StackProps extends useRender.ComponentProps<'div'> {
  /**
   * `horizontal` follows the reading direction, so it mirrors right to left.
   * @default 'vertical'
   */
  orientation?: StackOrientation;
  /**
   * The space between two items. A new value eases into place while the stack
   * stays mounted.
   * @default 4
   */
  gap?: StackGap;
  /** @default 'stretch' when vertical, 'start' when horizontal */
  align?: StackAlign;
  /** @default 'start' */
  justify?: StackJustify;
  /**
   * Lets a horizontal stack continue on the next line when its items do not
   * fit, so that nothing leaves a narrow screen. An item that should shrink
   * instead, such as a long text beside an avatar, takes `className="flex-1"`.
   * @default true
   */
  wrap?: boolean;
}

// --collapse-gap is what an item that folds shut (an Alert, a toast, an icon)
// takes back from the column or row, so the gap closes with it. Only that item
// gets it: inherited further, it would pull at items of other gaps.
const gaps: Record<StackGap, string> = {
  4: 'gap-1 [--stack-gap:--spacing(1)]',
  8: 'gap-2 [--stack-gap:--spacing(2)]',
  12: 'gap-3 [--stack-gap:--spacing(3)]',
  16: 'gap-4 [--stack-gap:--spacing(4)]',
  24: 'gap-6 [--stack-gap:--spacing(6)]',
  32: 'gap-8 [--stack-gap:--spacing(8)]',
};

const alignments: Record<StackAlign, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

const justifications: Record<StackJustify, string> = {
  start: 'justify-start',
  center: 'justify-center',
  between: 'justify-between',
};

// Lets an item be as narrow as the stack, so a long word breaks inside it. A
// class of the item itself wins: :where adds no specificity.
const shrinkable = '[:where(&>*)]:max-w-full [:where(&>*)]:min-w-0';

/**
 * Places items in one direction with an even gap. A plain `div`: give it the
 * meaning of its content with `render`, as `render={<ul />}`.
 */
export function Stack({
  orientation = 'vertical',
  gap = 4,
  align = orientation === 'vertical' ? 'stretch' : 'start',
  justify = 'start',
  wrap = true,
  className,
  render,
  ref,
  ...props
}: StackProps) {
  const horizontal = orientation === 'horizontal';
  return useRender({
    defaultTagName: 'div',
    render,
    ref,
    props: mergeProps<'div'>(
      {
        className: cn(
          'flex min-w-0 wrap-break-word motion-layout-gap',
          horizontal
            ? '[:where(&>.motion-collapse-x)]:[--collapse-gap:var(--stack-gap)]'
            : 'flex-col [:where(&>.motion-reflow)]:[--collapse-gap:var(--stack-gap)]',
          horizontal && wrap && 'flex-wrap',
          (!horizontal || wrap) && shrinkable,
          gaps[gap],
          alignments[align],
          justifications[justify],
          className,
        ),
      },
      props,
    ),
  });
}
