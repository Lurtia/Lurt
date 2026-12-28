// The button at the end of a field, such as "show password" or "clear search".
import type { FieldSize } from './field-styles';

/**
 * The `IconButton` for a field of each size. It keeps 4px from the edge of the
 * control all round, so the control takes `pe-[3px]`.
 */
export const endButtons: Record<FieldSize, { size: 'sm' | 'md'; className?: string }> = {
  sm: { size: 'sm', className: 'size-6' },
  md: { size: 'sm' },
  lg: { size: 'md' },
};

/**
 * On a ghost button: a muted icon rather than the accent. Its tints sit on the
 * white field, on a filled one and on the red one of an error alike.
 */
export const mutedEndButton = [
  'text-text-muted',
  'not-data-disabled:hover:bg-text/8 not-data-disabled:hover:text-text',
  'not-data-disabled:active:bg-text/12 not-data-disabled:active:text-text',
  'focus-visible:not-hover:not-active:bg-transparent',
  // A <fieldset disabled> around the field disables only the element.
  'disabled:cursor-not-allowed disabled:bg-transparent disabled:text-disabled-text',
  'forced-colors:disabled:text-[GrayText] forced-colors:disabled:outline-[GrayText]',
];
