// Not a client module: a Server Component may call this.
import { cva } from 'class-variance-authority';

// Hover says that a tag can be removed, so only a removable one has it. Keyboard
// focus wins over it: the accent ring would not show on the solid fill.
const neutralHover = 'data-removable:not-data-disabled:hover:not-has-focus-visible:bg-neutral-soft';

/** The classes of a `Tag`, for another element that should look like one. */
export const tagVariants = cva(
  [
    'relative inline-flex max-w-full shrink-0 items-center gap-0.5 overflow-clip whitespace-nowrap rounded-full align-middle motion-state',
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
