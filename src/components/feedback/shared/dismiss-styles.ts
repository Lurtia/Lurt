/** The round X of an alert or toast. Its tints work on any tone, in both themes. */
export const dismissStyles = [
  'grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-text-muted',
  'outline-hidden motion-state hover:bg-text/8 hover:text-text active:bg-text/12',
  'focus-visible:shadow-focus-accent [&_svg]:size-4',
  // Forced colours draw the hidden outline at all times and drop the shadow, so
  // focus needs an outline of its own.
  'forced-colors:focus-visible:outline-4 forced-colors:focus-visible:outline-solid',
  'forced-colors:focus-visible:outline-[Highlight]',
];
