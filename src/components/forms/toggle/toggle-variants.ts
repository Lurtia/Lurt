// Not a client module, so that the types and classes stay usable on the server.
import { cva } from 'class-variance-authority';

// No `dark:` and no transitions of its own: the tokens switch themselves and
// motion-state cross-fades every fill. An off state is `not-data-pressed`, so
// that its hover and press never outweigh the accent of a pressed toggle.
export const toggleVariants = cva(
  [
    // 24px is a pill up to 48px high, and stays clear of a label that wraps. The
    // focused one is drawn over its neighbours, which are closer than its ring.
    'relative inline-flex max-w-full shrink-0 cursor-pointer items-center justify-center touch-target',
    'rounded-control-lg text-center text-text select-none focus-visible:z-1',
    'outline-hidden motion-state focus-visible:shadow-focus-accent',
    'not-data-disabled:not-data-pressed:hover:bg-surface-hover',
    'not-data-disabled:not-data-pressed:active:bg-surface-pressed',
    // Figma fills a focused toggle that is off with the page colour.
    'not-data-pressed:focus-visible:not-hover:not-active:bg-bg',
    'data-pressed:bg-accent data-pressed:text-on-accent',
    'not-data-disabled:data-pressed:hover:bg-accent-hover',
    'not-data-disabled:data-pressed:active:bg-accent-pressed',
    'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
    'data-disabled:data-pressed:bg-disabled-bg data-disabled:data-pressed:text-disabled-text',
    // Forced colours drop fills and the focus shadow. The outline that
    // outline-hidden leaves there is drawn inside as the edge of the toggle,
    // focus moves it outside in the highlight colour, and a pressed toggle is
    // filled with it.
    'forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-solid',
    'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2',
    'forced-colors:focus-visible:shadow-none forced-colors:focus-visible:outline-[Highlight]',
    'forced-colors:data-pressed:forced-color-adjust-none',
    'forced-colors:data-pressed:bg-[Highlight] forced-colors:data-pressed:text-[HighlightText]',
    'forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:outline-[GrayText]',
    'forced-colors:data-disabled:data-pressed:bg-[GrayText]',
    'forced-colors:data-disabled:data-pressed:text-[Canvas]',
  ],
  {
    variants: {
      variant: {
        ghost: '',
        // The border stays when pressed, only clear, so nothing changes size.
        outline: [
          'border border-line-input data-pressed:border-transparent',
          'data-disabled:border-line data-disabled:data-pressed:border-transparent',
          'forced-colors:data-disabled:border-[GrayText]',
        ],
      },
      // A square at least: an icon alone makes a circle. The label brings the
      // rest of the padding with it.
      size: {
        xs: 'min-h-6 min-w-6 px-[calc(--spacing(1)+1px)] py-[calc(--spacing(1)-1px)] text-label-xs',
        sm: 'min-h-8 min-w-8 px-2 py-[calc(--spacing(2)-1px)] text-label-sm',
        md: 'min-h-10 min-w-10 px-3 py-[calc(--spacing(2)+1px)] text-label-md',
        lg: 'min-h-12 min-w-12 px-3.5 py-[calc(--spacing(3)+1px)] text-label-lg',
      },
      // In a joined group, on the tinted track where surface-hover does not show.
      joined: {
        true: [
          'not-data-disabled:not-data-pressed:hover:bg-row-hover',
          'not-data-disabled:not-data-pressed:active:bg-row-hover',
          // disabled-bg is all but the colour of the track.
          'data-disabled:data-pressed:bg-row-hover',
        ],
        false: '',
      },
    },
    compoundVariants: [
      // Figma counts the border into the width; taken off the padding, an
      // outline toggle stays as wide as a ghost one, and round with an icon alone.
      { variant: 'outline', size: 'xs', className: 'px-1 py-0.5' },
      { variant: 'outline', size: 'sm', className: 'px-[calc(--spacing(2)-1px)] py-1.5' },
      { variant: 'outline', size: 'md', className: 'px-[calc(--spacing(3)-1px)] py-2' },
      { variant: 'outline', size: 'lg', className: 'px-[calc(--spacing(3)+1px)] py-3' },
    ],
    defaultVariants: { variant: 'ghost', size: 'xs', joined: false },
  },
);

/** `ghost` has no edge until the pointer is over it; `outline` always has one. */
export type ToggleVariant = 'ghost' | 'outline';
/** 24, 32, 40 or 48px high. */
export type ToggleSize = 'xs' | 'sm' | 'md' | 'lg';
