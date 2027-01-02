'use client';

import { Field } from '@base-ui/react/field';
import { Children, useContext, type ComponentProps, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../../data/internal/cross-fade';
import { IconSwap } from '../button/icon-swap';
import {
  addonCrossFade,
  addonHeights,
  addonText,
  addonWidths,
  groupDisabledText,
  InputGroupContext,
} from './input-group-context';

/** Besides these, takes every prop of a `<span>`. */
export interface InputAddonProps extends ComponentProps<'span'> {
  /**
   * `text` is a prefix or suffix on a tinted pill, which describes the input to
   * screen readers. `icon` is a decorative icon.
   * @default 'text'
   */
  variant?: 'text' | 'icon';
  /** The text, or the icon. A new one cross-fades in. */
  children?: ReactNode;
}

const iconPadding = { sm: 'px-1', md: 'px-2', lg: 'px-3' };

/** A text or an icon inside the pill of an `InputGroup`. */
export function InputAddon({ variant = 'text', className, children, ...props }: InputAddonProps) {
  const { size, disabled, inField } = useContext(InputGroupContext);

  if (variant === 'icon') {
    return (
      <span
        aria-hidden
        data-addon-icon=""
        {...props}
        className={cn(
          'grid shrink-0 place-items-center text-text-muted motion-state [&_svg]:size-4',
          addonHeights[size],
          iconPadding[size],
          groupDisabledText,
          className,
        )}
      >
        <IconSwap>{children}</IconSwap>
      </span>
    );
  }

  // Text cross-fades when it changes; anything else is left as the caller built it.
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const text = isText ? parts.join('') : '';

  const pill = {
    // Disabled text may be faint only if it says that it is disabled.
    'aria-disabled': disabled || undefined,
    className: cn(
      'flex select-none items-center justify-center rounded-control bg-row px-2.5 whitespace-nowrap',
      'text-text-muted motion-state',
      addonHeights[size],
      addonWidths[size],
      addonText[size],
      'group-has-[[data-input-group-input]:disabled]/field:bg-transparent',
      groupDisabledText,
      // No text, no pill.
      isText && !text && 'min-w-0 bg-transparent px-0',
      className,
    ),
    children: isText ? (
      <CrossFade inline id={text} className={addonCrossFade}>
        {/* Its own direction: "https://" stays in order in right-to-left text. */}
        <bdi className="min-w-0 truncate">{text}</bdi>
      </CrossFade>
    ) : (
      children
    ),
  };

  if (!inField) return <span {...props} {...pill} />;
  // A description of the field: the input points to it with aria-describedby.
  // Typed for the <p> it renders by default.
  return <Field.Description {...(props as Field.Description.Props)} {...pill} render={<span />} />;
}
