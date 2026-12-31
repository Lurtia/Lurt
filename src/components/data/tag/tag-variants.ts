// Not a client module: a Server Component may call this.
import { cva } from 'class-variance-authority';

// Hover says that a tag can be removed, so only a removable one has it. Keyboard
// focus wins over it: the accent ring would not show on the solid fill.
const neutralHover = 'data-removable:not-data-disabled:hover:not-has-focus-visible:bg-neutral-soft';

/** The classes of a `Tag`, for another element that should look like one. */
export const tagVariants = cva(
  [
    // Clipped sideways alone, as it folds shut: the X reaches above and below on a
    // touch screen.
    'relative inline-flex max-w-full shrink-0 items-center gap-0.5 overflow-x-clip whitespace-nowrap rounded-control align-middle motion-state',
    // Focus is on the X, and the whole pill shows it.
    'has-focus-visible:shadow-[inset_0_0_0_2px_var(--lurt-accent)]',
    'data-disabled:bg-disabled-bg data-disabled:text-disabled-text',
    // Forced colours drop the fill and the shadow.
    'forced-colors:outline-solid forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-[CanvasText]',
    'forced-colors:has-focus-visible:outline-2 forced-colors:has-focus-visible:outline-offset-2 forced-colors:has-focus-visible:outline-[Highlight]',
    'forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:outline-[GrayText]',
  ],
  {
    variants: {
      tone: {
        neutral: ['bg-row text-text', neutralHover],
        accent: [
          'bg-accent-soft text-accent',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:bg-accent',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:text-on-accent',
        ],
        success: [
          'bg-success-soft text-success',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:bg-success',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:text-on-success',
        ],
        warning: [
          'bg-warning-soft text-warning',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:bg-warning',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:text-surface',
        ],
        danger: [
          'bg-danger-soft text-danger',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:bg-danger',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:text-on-danger',
        ],
        info: [
          'bg-info-soft text-info',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:bg-info',
          'data-removable:not-data-disabled:hover:not-has-focus-visible:text-surface',
        ],
      },
      size: {
        sm: 'h-6 px-1.5 text-label-xs',
        md: 'h-7 px-2 text-label-sm',
        lg: 'h-8 px-2.5 text-label-md',
      },
    },
    defaultVariants: { tone: 'neutral', size: 'sm' },
  },
);

/** The classes of a `ChoiceChip`. It is selected with `data-pressed`. */
export const choiceChipVariants = cva(
  [
    'group/chip inline-flex max-w-full shrink-0 cursor-pointer select-none items-center justify-center overflow-clip whitespace-nowrap rounded-control align-middle outline-hidden motion-chip',
    // It clips its label, so it grows on a touch screen rather than reach past.
    'pointer-coarse:min-h-11',
    'pe-3.5 ps-3.5 data-pressed:ps-2.5',
    'bg-row text-text not-data-disabled:hover:bg-row-hover not-data-disabled:active:bg-neutral-soft',
    'data-pressed:not-data-disabled:bg-accent data-pressed:not-data-disabled:text-on-accent',
    'data-pressed:not-data-disabled:hover:bg-accent-hover data-pressed:not-data-disabled:active:bg-accent-pressed',
    'data-disabled:cursor-not-allowed data-disabled:bg-disabled-bg data-disabled:text-disabled-text',
    'focus-visible:shadow-focus-accent',
    // Forced colours drop fills and shadows: an edge, the highlight colours for
    // a selected chip, and the focus ring clear of them.
    'forced-colors:outline-solid forced-colors:outline-1 forced-colors:-outline-offset-1',
    // Important, so that they also hold under the pointer and while pressed.
    // Unadjusted, or the label gets a backplate of the page's colour behind it.
    'forced-colors:data-pressed:not-data-disabled:forced-color-adjust-none',
    'forced-colors:data-pressed:not-data-disabled:bg-[Highlight]! forced-colors:data-pressed:not-data-disabled:text-[HighlightText]!',
    'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:outline-[Highlight]',
    'forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:outline-[GrayText]',
  ],
  {
    variants: {
      size: {
        sm: 'h-7 text-label-sm',
        md: 'h-8 text-label-md',
      },
    },
    defaultVariants: { size: 'sm' },
  },
);
