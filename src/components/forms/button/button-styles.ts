// The colours and states Button and IconButton share (08-buttons).
//
// A loading button is also data-disabled, so hover and press are off for it, and
// the disabled colours need `not-data-loading`.
export const buttonBase = [
  'relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center',
  'whitespace-nowrap rounded-full outline-hidden motion-state',
  'data-loading:cursor-progress data-disabled:not-data-loading:cursor-not-allowed',
];

// Ghost and Soft stay blue under the pointer: more accent in the soft fill, and
// the text steps up with it to keep its contrast. Figma's neutral surface fills
// would turn them grey.
const tintedHover = [
  'not-data-disabled:hover:bg-[color-mix(in_srgb,var(--lurt-accent)_10%,var(--lurt-accent-soft))]',
  'not-data-disabled:hover:text-accent-hover',
];
const tintedPressed = [
  'not-data-disabled:active:bg-[color-mix(in_srgb,var(--lurt-accent)_20%,var(--lurt-accent-soft))]',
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

export type ButtonVariant = keyof typeof buttonVariantStyles;
export type ButtonSize = 'sm' | 'md' | 'lg';

/** A square that holds one icon or spinner, so any child gets the specified size. */
export const iconSlot: Record<ButtonSize, string> = {
  sm: 'grid size-4 shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-4',
  md: 'grid size-4 shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-4',
  lg: 'grid size-5 shrink-0 place-items-center *:col-start-1 *:row-start-1 [&_svg]:size-5',
};
