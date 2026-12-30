// Not a client module: a Server Component may map the swatches to names of its own.

/** One colour of a `SwatchPicker`. */
export interface Swatch {
  /** What the picker holds and a form sends. */
  value: string;
  /** The name of the colour, which a screen reader reads. */
  label: string;
  /**
   * Any CSS colour. Without it, `value` is the name of one of the theme's
   * swatches: `blue`, `violet`, `pink`, `red`, `orange`, `yellow`, `green`,
   * `teal`, `sky` or `slate`. The check of the picked one is white.
   */
  color?: string;
  /** @default false */
  disabled?: boolean;
}

/** The ten swatches of the design, the default `options` of a `SwatchPicker`. */
export const swatches: readonly Swatch[] = [
  { value: 'blue', label: 'Blue' },
  { value: 'violet', label: 'Violet' },
  { value: 'pink', label: 'Pink' },
  { value: 'red', label: 'Red' },
  { value: 'orange', label: 'Orange' },
  { value: 'yellow', label: 'Yellow' },
  { value: 'green', label: 'Green' },
  { value: 'teal', label: 'Teal' },
  { value: 'sky', label: 'Sky' },
  { value: 'slate', label: 'Slate' },
];
