// Not a client module: a Server Component may call this.
import { cva } from 'class-variance-authority';

export const badgeVariants = cva(
  // As wide as its label, but never wider than its container. It clips at its
  // own edge, so a label that is changing size is never cut off short of it.
  'inline-flex h-6 w-max max-w-full shrink-0 items-center gap-1.5 overflow-clip whitespace-nowrap rounded-full px-2.5 text-label-xs motion-state',
  {
    variants: {
      // The Figma "Style" property; `style` is taken in React.
      variant: { soft: '', solid: '', outline: 'border' },
      tone: { neutral: '', accent: '', success: '', warning: '', danger: '', info: '' },
    },
    compoundVariants: [
      { variant: 'soft', tone: 'neutral', class: 'bg-neutral-soft text-text' },
      { variant: 'soft', tone: 'accent', class: 'bg-accent-soft text-accent' },
      { variant: 'soft', tone: 'success', class: 'bg-success-soft text-success' },
      { variant: 'soft', tone: 'warning', class: 'bg-warning-soft text-warning' },
      { variant: 'soft', tone: 'danger', class: 'bg-danger-soft text-danger' },
      { variant: 'soft', tone: 'info', class: 'bg-info-soft text-info' },
      { variant: 'solid', tone: 'neutral', class: 'bg-text text-surface' },
      { variant: 'solid', tone: 'accent', class: 'bg-accent text-on-accent' },
      { variant: 'solid', tone: 'success', class: 'bg-success text-on-success' },
      { variant: 'solid', tone: 'warning', class: 'bg-warning text-surface' },
      { variant: 'solid', tone: 'danger', class: 'bg-danger text-on-danger' },
      { variant: 'solid', tone: 'info', class: 'bg-info text-surface' },
      { variant: 'outline', tone: 'neutral', class: 'border-line-input text-text' },
      { variant: 'outline', tone: 'accent', class: 'border-accent text-accent' },
      { variant: 'outline', tone: 'success', class: 'border-success text-success' },
      { variant: 'outline', tone: 'warning', class: 'border-warning text-warning' },
      { variant: 'outline', tone: 'danger', class: 'border-danger text-danger' },
      { variant: 'outline', tone: 'info', class: 'border-info text-info' },
    ],
    defaultVariants: { variant: 'soft', tone: 'neutral' },
  },
);
