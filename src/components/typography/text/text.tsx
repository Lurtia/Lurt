'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';

import { cn } from '../../../lib/cn';
import { textVariants } from './text-variants';

/** The Figma "Size" of a text. */
export type TextSize = 'xl' | 'lg' | 'md' | 'sm' | 'xs' | '2xs';

/** The Figma "Weight" of a text. */
export type TextWeight = 'regular' | 'medium' | 'semibold';

/** The Figma "Tone" of a text. */
export type TextTone =
  'default' | 'muted' | 'subtle' | 'accent' | 'success' | 'warning' | 'danger' | 'disabled';

/** Besides these, takes every prop of a `<p>`. */
export interface TextProps extends useRender.ComponentProps<'p'> {
  /**
   * Merged last: a class here wins over the text's own, such as
   * `text-overline-md` for a style the sizes do not have, or `truncate`.
   */
  className?: string;
  /** @default 'xl' */
  size?: TextSize;
  /** @default 'regular' */
  weight?: TextWeight;
  /**
   * The colour. It is not announced: let the words say what a success or danger
   * tone shows. `disabled` is for the text of something that is disabled.
   * @default 'default'
   */
  tone?: TextTone;
}

/** Running text, a `p` unless `render` says otherwise: `render={<span />}`. */
export function Text({
  className,
  size = 'xl',
  weight = 'regular',
  tone = 'default',
  render,
  ref,
  ...props
}: TextProps) {
  return useRender({
    defaultTagName: 'p',
    render,
    ref,
    props: mergeProps<'p'>(
      { className: cn(textVariants({ size, weight, tone }), className) },
      props,
    ),
  });
}
