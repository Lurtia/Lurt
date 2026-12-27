// Not a client module: a Server Component may call this.
import { cva } from 'class-variance-authority';

import { buttonBase, buttonVariantStyles } from './button-styles';

export const buttonVariants = cva(buttonBase, {
  variants: {
    variant: buttonVariantStyles,
    size: {
      sm: 'h-8 gap-1.5 px-3 text-label-sm',
      md: 'h-10 gap-2 px-4 text-label-md',
      lg: 'h-12 gap-2 px-5 text-label-xl',
    },
  },
  defaultVariants: { variant: 'primary', size: 'sm' },
});

export const iconButtonVariants = cva(buttonBase, {
  variants: {
    variant: buttonVariantStyles,
    size: { sm: 'size-8', md: 'size-10', lg: 'size-12' },
  },
  defaultVariants: { variant: 'primary', size: 'sm' },
});
