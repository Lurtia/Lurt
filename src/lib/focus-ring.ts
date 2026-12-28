// The focus ring of a row: an entry of a navigation or a page of a pagination.
// Forced colours drop the shadow that draws it. Not outline-hidden: there that
// draws its outline at rest too, which runs into the row next to it and doubles
// a border. So the outline is there on focus alone, as wide as the shared one of
// the base styles.
export const rowFocusRing = [
  'outline-none focus-visible:shadow-focus-accent',
  'forced-colors:focus-visible:outline-4 forced-colors:focus-visible:outline-offset-0',
  'forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]',
];
