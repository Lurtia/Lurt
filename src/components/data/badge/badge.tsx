'use client';

import { cva } from 'class-variance-authority';
import type { ComponentProps, CSSProperties } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { CrossFade } from '../internal/cross-fade';

export type BadgeVariant = 'soft' | 'solid' | 'outline';
export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export const badgeVariants = cva(
  'inline-flex h-6 w-max shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-label-xs motion-state',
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

export interface BadgeProps extends ComponentProps<'span'> {
  /** @default 'soft' */
  variant?: BadgeVariant;
  /** @default 'neutral' */
  tone?: BadgeTone;
  /** A dot in the text colour before the label. */
  dot?: boolean;
}

export function Badge({
  className,
  variant = 'soft',
  tone = 'neutral',
  dot = false,
  children,
  ...props
}: BadgeProps) {
  // A label that is plain text cross-fades when it changes.
  const label = typeof children === 'string' || typeof children === 'number' ? `${children}` : '';
  return (
    <span {...props} className={cn(badgeVariants({ variant, tone }), className)}>
      <Presence present={dot}>
        <span
          aria-hidden
          className="size-1.5 shrink-0 rounded-full bg-current motion-collapse-x"
          style={{ '--collapse-gap': '6px' } as CSSProperties}
        />
      </Presence>
      <CrossFade inline id={label}>
        {children}
      </CrossFade>
    </span>
  );
}
