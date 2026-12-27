// Not a client module: a Server Component may call this.
import { cva } from 'class-variance-authority';

export const cardVariants = cva(
  'flex flex-col gap-2 rounded-xl p-5 text-start wrap-break-word text-text outline-hidden motion-state',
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
          'focus-visible:shadow-focus-accent!',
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
        class: 'not-disabled:hover:border-line-input not-disabled:active:bg-surface-hover',
      },
      {
        interactive: true,
        variant: 'flat',
        class: 'not-disabled:hover:bg-row-hover not-disabled:active:bg-surface-pressed',
      },
    ],
    defaultVariants: { variant: 'elevated', interactive: false },
  },
);
