// For a control that draws its own edge and carries outline-hidden. In forced
// colours the border is that edge, and the transparent outline left there would
// be painted as a second one, which looks like focus. At rest the outline takes
// the page's colour and the focus ring's place, so focus only changes its
// colour. Not with not-focus-visible:, which Storybook's pseudo states widen to
// match a focused box as well.
export const forcedColorsEdge = [
  'forced-colors:[outline:4px_solid_Canvas] forced-colors:outline-offset-0',
  'forced-colors:focus-visible:outline-[Highlight]',
  // System colours cannot be blended: while one turns into another the browser
  // paints the text colour, which would flash a ring round a control losing
  // focus.
  'forced-colors:transition-none',
];
