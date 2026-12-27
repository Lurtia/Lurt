// What Text field, Textarea and Select share (09-inputs, 10-select).
/** 32, 40 or 48px high. */
export type FieldSize = 'sm' | 'md' | 'lg';

export const fieldLabel =
  'mb-1.5 self-start text-label-sm text-text motion-state data-disabled:text-disabled-text';

/** A pill control. The padding is one less than in Figma: the border takes that pixel. */
export const fieldSizes: Record<FieldSize, string> = {
  sm: 'h-8 gap-1.5 px-[11px] text-body-sm',
  md: 'h-10 gap-2 px-[15px] text-body-md',
  lg: 'h-12 gap-2 px-[19px] text-body-lg',
};

/** The gap of `fieldSizes`, for items that collapse out of the row. */
export const fieldGaps: Record<FieldSize, string> = { sm: '6px', md: '8px', lg: '8px' };

/** A square for one icon, so any child gets the specified size. */
export const fieldIcons: Record<FieldSize, string> = {
  sm: 'size-4 [&_svg]:size-4',
  md: 'size-4 [&_svg]:size-4',
  lg: 'size-5 [&_svg]:size-5',
};
