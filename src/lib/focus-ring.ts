// The focus ring of a row: an entry of a navigation or a page of a pagination.
// Forced colours drop the shadow that draws it. Not outline-hidden: there that
// draws its outline at rest too, which runs into the row next to it and doubles
// a border. So the outline is there on focus alone. Thinner than the shared one of
// the base styles and set off from the row, which is deliberate.
export const rowFocusRing = [
  'outline-none focus-visible:shadow-focus-accent',
  'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2',
  'forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]',
];
