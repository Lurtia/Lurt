// The colours and states Button and IconButton share (08-buttons).
//
// A loading button is also data-disabled, so hover and press are off for it, and
// the disabled colours need `not-data-loading`.
export const buttonBase = [
  'relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center touch-target',
  'outline-hidden motion-state',
  'data-loading:cursor-progress data-disabled:not-data-loading:cursor-not-allowed',
  // Forced colours drop backgrounds and shadows. The outline that outline-hidden
  // leaves there is drawn inside as the edge of the button, and focus moves it
  // outside in the highlight colour.
  'forced-colors:outline-solid forced-colors:outline-1 forced-colors:-outline-offset-1',
  'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2',
  'forced-colors:focus-visible:outline-[Highlight]',
  'forced-colors:data-disabled:not-data-loading:text-[GrayText]',
  'forced-colors:data-disabled:not-data-loading:outline-[GrayText]',
  'forced-colors:data-disabled:not-data-loading:focus-visible:outline-[Highlight]',
];

// Ghost and Soft stay blue under the pointer: a stronger soft fill, and the text
// steps up with it to keep its contrast. Figma's neutral surface fills
// would turn them grey.
const tintedHover = [
  'not-data-disabled:hover:bg-accent-soft-hover',
  'not-data-disabled:hover:text-accent-hover',
];
const tintedPressed = [
  'not-data-disabled:active:bg-accent-soft-pressed',
  'not-data-disabled:active:text-accent-pressed',
];

const accentFocus = 'focus-visible:shadow-focus-accent';
// Figma fills Outline and Ghost with the surface colour when focused.
const surfaceFocus = 'focus-visible:not-hover:not-active:bg-surface';

export const buttonVariantStyles = {
  primary: [
    'bg-accent text-on-accent',
    'not-data-disabled:hover:bg-accent-hover not-data-disabled:active:bg-accent-pressed',
    'data-disabled:not-data-loading:bg-disabled-bg data-disabled:not-data-loading:text-disabled-text',
    accentFocus,
  ],
  secondary: [
    'bg-button-secondary text-text shadow-elevation-1',
    'not-data-disabled:hover:bg-button-secondary-hover',
    'not-data-disabled:active:bg-button-secondary-pressed',
    'not-data-disabled:active:not-focus-visible:shadow-none',
    'data-loading:text-text-muted',
    'data-disabled:not-data-loading:bg-disabled-bg data-disabled:not-data-loading:text-disabled-text',
    'data-disabled:not-data-loading:shadow-none',
    accentFocus,
    // A disabled button that stays focusable still shows its ring.
    'data-disabled:not-data-loading:focus-visible:shadow-focus-accent',
  ],
  outline: [
    'border border-line-input text-text',
    'not-data-disabled:hover:bg-surface-hover not-data-disabled:active:bg-surface-pressed',
    'data-loading:text-text-muted',
    'data-disabled:not-data-loading:border-disabled-bg data-disabled:not-data-loading:text-disabled-text',
    accentFocus,
    surfaceFocus,
  ],
  ghost: [
    'text-accent',
    'not-data-disabled:hover:bg-accent-soft',
    tintedPressed,
    'data-disabled:not-data-loading:text-disabled-text',
    accentFocus,
    surfaceFocus,
  ],
  // Not in Figma: ghosts for actions that should not draw the eye, such as a
  // toolbar, and for destructive ones that are not the main action.
  'ghost-neutral': [
    'text-text-muted',
    'not-data-disabled:hover:bg-surface-hover not-data-disabled:hover:text-text',
    'not-data-disabled:active:bg-surface-pressed not-data-disabled:active:text-text',
    'data-disabled:not-data-loading:text-disabled-text',
    accentFocus,
    surfaceFocus,
  ],
  'ghost-danger': [
    'text-danger',
    'not-data-disabled:hover:bg-danger-soft not-data-disabled:hover:text-danger-hover',
    'not-data-disabled:active:bg-[color-mix(in_srgb,var(--lurt-danger-soft),var(--lurt-danger)_10%)]',
    'not-data-disabled:active:text-danger-pressed',
    'data-disabled:not-data-loading:text-disabled-text',
    'focus-visible:shadow-focus-danger',
    surfaceFocus,
  ],
  soft: [
    'bg-accent-soft text-accent',
    tintedHover,
    tintedPressed,
    'data-disabled:not-data-loading:bg-disabled-bg data-disabled:not-data-loading:text-disabled-text',
    accentFocus,
  ],
  danger: [
    'bg-danger text-on-danger',
    'not-data-disabled:hover:bg-danger-hover not-data-disabled:active:bg-danger-pressed',
    'data-disabled:not-data-loading:bg-disabled-bg data-disabled:not-data-loading:text-disabled-text',
    'focus-visible:shadow-focus-danger',
  ],
};

/** The colour and emphasis of a button. */
export type ButtonVariant = keyof typeof buttonVariantStyles;
/** 24, 28, 32, 40 or 48px high. */
export type ButtonSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg';

/** A square that holds one icon or spinner, so any child gets the specified size. */
export const iconSlot: Record<ButtonSize, string> = {
  '2xs': 'grid size-3 shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-3',
  xs: 'grid size-3.5 shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-3.5',
  sm: 'grid size-4 shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-4',
  md: 'grid size-4 shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-4',
  lg: 'grid size-5 shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-5',
};
