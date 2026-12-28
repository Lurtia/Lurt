// Not a client module: a Server Component may call this.
import { cva } from 'class-variance-authority';

/**
 * The classes of a `Card`, for an element that has to be styled like one without
 * being one, such as a router's link in a Server Component.
 */
export const cardVariants = cva(
  [
    'flex flex-col gap-2 rounded-xl p-5 text-start wrap-break-word text-text',
    'outline-hidden motion-state',
    // Forced colours drop shadows and backgrounds. The outline that
    // outline-hidden leaves there is drawn inside as the edge of the card, and
    // focus moves it outside in the highlight colour.
    'forced-colors:outline-solid forced-colors:outline-1 forced-colors:-outline-offset-1',
    'forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2',
    'forced-colors:focus-visible:outline-[Highlight]',
  ],
  {
    variants: {
      // The Figma "Type" property.
      variant: {
        elevated: 'bg-surface-raised shadow-elevation-1',
        soft: 'bg-surface-raised shadow-soft-3',
        outlined: 'border border-line bg-surface-raised',
        flat: 'bg-surface-hover',
      },
      // The Figma "State=Hover" belongs to a card that can be clicked.
      interactive: {
        true: [
          'cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
          'not-disabled:active:scale-[0.99] motion-reduce:active:scale-100!',
          // A shrunken card would let go of a pointer at its edge: the click is
          // lost and the hover flickers. An invisible layer behind the content
          // grows as the card shrinks, in the same time, so the area stays put.
          // The card's scale of 1 keeps the layer in it at rest.
          "scale-100 after:absolute after:inset-0 after:-z-1 after:content-['']",
          'after:transition-[inset] after:duration-quick after:ease-standard',
          'not-disabled:active:after:duration-instant',
          'motion-safe:not-disabled:active:after:inset-[-0.51%]',
          'focus-visible:shadow-focus-accent!',
          // Grey text says it there, at full strength.
          'forced-colors:disabled:opacity-100 forced-colors:disabled:text-[GrayText]',
          'forced-colors:disabled:**:text-[GrayText]',
          'forced-colors:disabled:border-[GrayText] forced-colors:disabled:outline-[GrayText]',
        ],
        false: 'focus-visible:shadow-focus-accent',
      },
    },
    compoundVariants: [
      {
        interactive: true,
        variant: 'elevated',
        class: 'not-disabled:hover:shadow-elevation-4 not-disabled:active:shadow-elevation-1',
      },
      {
        interactive: true,
        variant: 'soft',
        class: 'not-disabled:hover:shadow-soft-5 not-disabled:active:shadow-soft-3',
      },
      {
        interactive: true,
        variant: 'outlined',
        class: [
          'not-disabled:hover:border-line-input not-disabled:active:bg-surface-hover',
          // Insets are measured from inside the border.
          'motion-safe:not-disabled:active:after:inset-[calc(-0.51%-1px)]',
        ],
      },
      {
        interactive: true,
        variant: 'flat',
        class: 'not-disabled:hover:bg-surface-pressed not-disabled:active:bg-neutral-soft',
      },
    ],
    defaultVariants: { variant: 'elevated', interactive: false },
  },
);
