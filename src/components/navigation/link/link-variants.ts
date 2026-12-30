// Not a client module: a Server Component may call this.
import { cva } from 'class-variance-authority';

import { rowFocusRing } from '../../../lib/focus-ring';

/**
 * The classes of a `Link`, for another element that should look like one, such
 * as a router's link in a Server Component. The icons of the `external` and
 * `arrow` variants are part of the component, not of these.
 */
export const linkVariants = cva(
  [
    // A pill of 28px; a long label wraps inside it.
    'relative inline-flex min-h-7 w-fit max-w-full cursor-pointer items-center gap-1 rounded-control-sm px-2 py-1',
    'text-label-md wrap-anywhere no-underline motion-state touch-target',
    rowFocusRing,
    // A soft pill under the pointer, in place of an underline.
    'not-aria-disabled:hover:bg-accent-soft focus-visible:bg-accent-soft',
    // Forced colours drop that pill.
    'forced-colors:not-aria-disabled:hover:underline',
    'aria-disabled:cursor-not-allowed aria-disabled:text-disabled-text forced-colors:aria-disabled:text-[GrayText]',
  ],
  {
    variants: {
      // The Figma "Type" property.
      variant: {
        inline: 'text-accent',
        quiet: 'text-text not-aria-disabled:hover:text-accent',
        external: 'text-accent',
        arrow: 'text-accent',
      },
    },
    defaultVariants: { variant: 'inline' },
  },
);
