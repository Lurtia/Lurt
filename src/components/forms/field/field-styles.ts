// What Text field, Textarea and Select share (09-inputs, 10-select).
/** 32, 40 or 48px high. */
export type FieldSize = 'sm' | 'md' | 'lg';

export const fieldLabel =
  'mb-1.5 self-start text-label-sm text-text motion-state data-disabled:text-disabled-text';

/** A pill control. The padding is one less than in Figma: the border takes that pixel. */
export const fieldSizes: Record<FieldSize, string> = {
  sm: 'h-8 gap-1.5 px-[calc(--spacing(3)-1px)] text-body-sm pointer-coarse:min-h-11',
  md: 'h-10 gap-2 px-[calc(--spacing(4)-1px)] text-body-md pointer-coarse:min-h-11',
  lg: 'h-12 gap-2 px-[calc(--spacing(5)-1px)] text-body-lg',
};

/** The gap of `fieldSizes`, for items that collapse out of the row. */
export const fieldGaps: Record<FieldSize, string> = {
  sm: 'calc(var(--lurt-spacing, 0.25rem) * 1.5)',
  md: 'calc(var(--lurt-spacing, 0.25rem) * 2)',
  lg: 'calc(var(--lurt-spacing, 0.25rem) * 2)',
};

/** A square for one icon, so any child gets the specified size. */
export const fieldIcons: Record<FieldSize, string> = {
  sm: 'size-4 [&_svg]:size-4',
  md: 'size-4 [&_svg]:size-4',
  lg: 'size-5 [&_svg]:size-5',
};

/** The `<input>` inside a control, which draws the border and shows focus. */
export const fieldInput = [
  // outline-none, not outline-hidden: the border shows focus, and a transparent
  // outline would box the input in forced colours.
  'self-stretch bg-transparent text-text outline-none field-text-motion',
  'disabled:cursor-not-allowed disabled:text-disabled-text',
  'forced-colors:disabled:text-[GrayText] forced-colors:disabled:placeholder:text-[GrayText]',
  // The browser's own clear button and steppers come and go at once.
  '[&::-webkit-search-cancel-button]:appearance-none',
  '[&::-webkit-inner-spin-button]:appearance-none [&[type=number]]:[appearance:textfield]',
  '[&::-webkit-outer-spin-button]:appearance-none',
];
