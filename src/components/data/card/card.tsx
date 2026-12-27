'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva } from 'class-variance-authority';
import { createContext, useContext, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

export type CardVariant = 'elevated' | 'soft' | 'outlined' | 'flat';

export const cardVariants = cva(
  'flex flex-col gap-2 rounded-xl p-5 text-left text-text outline-hidden motion-state',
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

// A button may only hold phrasing content, so its title and text are spans.
const InButtonContext = createContext(false);

export interface CardProps extends useRender.ComponentProps<'div'> {
  /** @default 'elevated' */
  variant?: CardVariant;
  /**
   * Makes the whole card one control, with hover, press and focus states: a
   * button, or a link with `render={<a href="…" />}`. Do not put other controls
   * inside it.
   * @default false
   */
  interactive?: boolean;
  /** For an interactive card that is a button. */
  disabled?: boolean;
}

/** A plain surface, unless it is `interactive`. */
export function Card({
  className,
  variant = 'elevated',
  interactive = false,
  render,
  ref,
  ...props
}: CardProps) {
  const button =
    interactive && (!render || (typeof render === 'object' && render.type === 'button'));
  const element = useRender({
    defaultTagName: interactive ? 'button' : 'div',
    render,
    ref,
    props: mergeProps<'div'>(
      {
        // A button is only as wide as its content; a card fills its place.
        className: cn(cardVariants({ variant, interactive }), button && 'w-full', className),
        ...(button && !render ? ({ type: 'button' } as object) : {}),
      },
      props,
    ),
  });
  return <InButtonContext.Provider value={button}>{element}</InButtonContext.Provider>;
}

export function CardTitle({ className, render, ref, ...props }: useRender.ComponentProps<'h3'>) {
  const inButton = useContext(InButtonContext);
  return useRender({
    defaultTagName: inButton ? 'span' : 'h3',
    render,
    ref,
    props: mergeProps<'h3'>({ className: cn('text-heading-h5', className) }, props),
  });
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  const Text = useContext(InButtonContext) ? 'span' : 'p';
  return <Text {...props} className={cn('text-body-md text-text-muted', className)} />;
}

/** The action row. Put buttons in it, but not in an interactive card. */
export function CardActions({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={cn('flex flex-wrap items-center gap-2 pt-2', className)} />;
}
