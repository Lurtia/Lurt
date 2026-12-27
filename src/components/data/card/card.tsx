'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

export type CardVariant = 'elevated' | 'soft' | 'outlined' | 'flat';

export const cardVariants = cva(
  'flex flex-col gap-2 rounded-xl p-5 text-left text-text outline-hidden motion-state focus-visible:shadow-focus-accent [&:is(a,button)]:cursor-pointer',
  {
    variants: {
      // The Figma "Type" property.
      variant: {
        elevated: 'bg-surface-raised shadow-elevation-1 hover:shadow-elevation-4',
        soft: 'bg-surface-raised shadow-soft-3 hover:shadow-soft-5',
        outlined: 'border border-line bg-surface-raised hover:border-line-input',
        flat: 'bg-surface-hover',
      },
    },
    defaultVariants: { variant: 'elevated' },
  },
);

export interface CardProps extends useRender.ComponentProps<'div'> {
  /** @default 'elevated' */
  variant?: CardVariant;
}

/** `render={<a href="…" />}` makes the whole card a link. */
export function Card({ className, variant = 'elevated', render, ref, ...props }: CardProps) {
  return useRender({
    defaultTagName: 'div',
    render,
    ref,
    props: mergeProps<'div'>({ className: cn(cardVariants({ variant }), className) }, props),
  });
}

export function CardTitle({ className, render, ref, ...props }: useRender.ComponentProps<'h3'>) {
  return useRender({
    defaultTagName: 'h3',
    render,
    ref,
    props: mergeProps<'h3'>({ className: cn('text-heading-h5', className) }, props),
  });
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p {...props} className={cn('text-body-md text-text-muted', className)} />;
}

/** The action row. Put buttons in it. */
export function CardActions({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={cn('flex flex-wrap items-center gap-2 pt-2', className)} />;
}
