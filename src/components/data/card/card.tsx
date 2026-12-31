'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { createContext, useContext, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';
import { cardVariants } from './card-variants';

/** The Figma "Type" of a card. */
export type CardVariant = 'elevated' | 'soft' | 'outlined' | 'flat';

// A button may only hold phrasing content, so its title and text are spans.
const InButtonContext = createContext(false);
// How many cards are around this one.
const DepthContext = createContext(0);
// A card in a card takes the next corner down, so the two stay concentric when
// the outer one is padded with `p-surface`.
const nestedCorners = ['', 'rounded-lg', 'rounded-md'];

/** Besides these, takes every prop of a `<div>`. */
export interface CardProps extends useRender.ComponentProps<'div'> {
  /** @default 'elevated' */
  variant?: CardVariant;
  /**
   * Makes the whole card one control, with hover, press and focus states: a
   * button, or a link with `render={<a href="…" />}`. Do not put other controls
   * inside it. To open a dialog or a menu from a card, give the card to the
   * trigger (`<ModalTrigger render={<Card interactive />}>`), not the trigger
   * to the card, which cannot tell that it becomes a button.
   * @default false
   */
  interactive?: boolean;
  /**
   * Disables an interactive card that is a button. A link cannot be disabled:
   * render a plain card instead.
   * @default false
   */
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
  const depth = useContext(DepthContext);
  const button =
    interactive && (!render || (typeof render === 'object' && render.type === 'button'));
  const element = useRender({
    defaultTagName: interactive ? 'button' : 'div',
    render,
    ref,
    props: mergeProps<'div'>(
      {
        ...({ 'data-slot': 'card' } as object),
        // A button is only as wide as its content; a card fills its place.
        className: cn(
          cardVariants({ variant, interactive }),
          nestedCorners[Math.min(depth, nestedCorners.length - 1)],
          button && 'w-full',
          className,
        ),
        ...(button && !render ? ({ type: 'button' } as object) : {}),
      },
      props,
    ),
  });
  return (
    <InButtonContext.Provider value={button}>
      <DepthContext.Provider value={depth + 1}>{element}</DepthContext.Provider>
    </InButtonContext.Provider>
  );
}

/** The props of an `h3`, `render` included. */
export type CardTitleProps = useRender.ComponentProps<'h3'>;

/**
 * The heading of a card, an `h3`. Pick the level that fits the page with
 * `render={<h2 />}`. In a button card it is a `span`, part of the button's name.
 */
export function CardTitle({ className, render, ref, ...props }: CardTitleProps) {
  const inButton = useContext(InButtonContext);
  return useRender({
    defaultTagName: inButton ? 'span' : 'h3',
    render,
    ref,
    // An empty one takes no room and is no empty heading.
    props: mergeProps<'h3'>(
      { className: cn('text-heading-h5 wrap-anywhere empty:hidden', className) },
      props,
    ),
  });
}

/** The props of a `p`. */
export type CardDescriptionProps = ComponentProps<'p'>;

/** Muted text under the title, a `p`, or a `span` in a button card. */
export function CardDescription({ className, ...props }: CardDescriptionProps) {
  const Text = useContext(InButtonContext) ? 'span' : 'p';
  return (
    <Text
      {...props}
      className={cn('text-body-md wrap-anywhere text-text-muted empty:hidden', className)}
    />
  );
}

/** The props of a `div`. */
export type CardActionsProps = ComponentProps<'div'>;

/** The action row. Put buttons in it, but not in an interactive card. */
export function CardActions({ className, ...props }: CardActionsProps) {
  return (
    <div
      {...props}
      className={cn('flex flex-wrap items-center gap-2 pt-2 empty:hidden', className)}
    />
  );
}
