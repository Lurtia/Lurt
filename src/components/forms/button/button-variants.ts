// Not a client module: a Server Component may call this.
import { cva } from 'class-variance-authority';

import { buttonBase, buttonVariantStyles } from './button-styles';

/**
 * The classes of a `Button`, for another element that should look like one, such
 * as a link.
 */
export const buttonVariants = cva(
  // A label too long for its container wraps between words; a word never breaks,
  // so the button is at least as wide as its longest one. 24px is a pill up to
  // 48px high, and stays clear of the text on a taller button.
  [buttonBase, 'max-w-full min-w-min rounded-control-lg text-center'],
  {
    variants: {
      variant: buttonVariantStyles,
      size: {
        '2xs': 'min-h-6 gap-1 px-2 py-1 text-label-2xs',
        xs: 'min-h-7 gap-1 px-2.5 py-1 text-label-xs',
        sm: 'min-h-8 gap-1.5 px-3 py-1.5 text-label-sm',
        md: 'min-h-10 gap-2 px-4 py-2 text-label-md',
        lg: 'min-h-12 gap-2 px-5 py-2.5 text-label-xl',
      },
    },
    defaultVariants: { variant: 'primary', size: 'sm' },
  },
);

/** The classes of an `IconButton`, for another element that should look like one. */
export const iconButtonVariants = cva([buttonBase, 'rounded-control'], {
  variants: {
    variant: buttonVariantStyles,
    size: { '2xs': 'size-6', xs: 'size-7', sm: 'size-8', md: 'size-10', lg: 'size-12' },
  },
  defaultVariants: { variant: 'primary', size: 'sm' },
});
