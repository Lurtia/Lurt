// The menu under a field, shared by Select, TagsInput and Combobox.

/**
 * As wide as the field, centred under it and grown from the middle of its edge;
 * a very narrow field gets a 10rem menu. Add a shadow. The rows carry the gap
 * below them (`listRow`), hence the smaller bottom padding.
 */
export const fieldMenu = [
  'flex max-h-[min(var(--available-height),25rem)] w-(--anchor-width) max-w-(--available-width) min-w-40 flex-col',
  'data-[side=bottom]:origin-top data-[side=top]:origin-bottom',
  'rounded-xl bg-surface-raised p-surface pb-[calc(var(--lurt-gap,--spacing(2))-var(--lurt-spacing,0.25rem))] outline-hidden motion-pop in-data-anchor-hidden:opacity-0',
];

/** A row of the list carries the 4px gap after it, so that it folds with it. */
export const listRow = 'flex flex-col pb-1';

/** An option of the menu. Add the padding at the sides and the text style. */
export const optionRow = [
  // 20px is the pill of one line; a longer label wraps instead of being cut.
  'relative flex min-h-10 cursor-pointer select-none items-center rounded-lg py-2 touch-target',
  'text-text outline-none motion-state',
  'data-highlighted:bg-surface-hover',
  'data-disabled:cursor-not-allowed data-disabled:bg-transparent data-disabled:text-disabled-text',
  // Forced colours drop the fills that show the keyboard position.
  'forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:-outline-offset-2',
  'forced-colors:data-highlighted:outline-solid forced-colors:data-highlighted:outline-[Highlight]',
  'forced-colors:data-disabled:text-[GrayText]',
];
