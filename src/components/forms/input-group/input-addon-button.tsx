'use client';

import { Children, useContext } from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../../data/internal/cross-fade';
import { Button, type ButtonProps } from '../button/button';
import { IconButton, type IconButtonProps } from '../button/icon-button';
import type { FieldSize } from '../field/field-styles';
import { addonCrossFade, addonHeights, InputGroupContext } from './input-group-context';

// A <fieldset> disables a button without telling it, so these go by :disabled.
const fieldsetDisabled = 'disabled:pointer-events-none disabled:text-disabled-text';

const buttonSizes: Record<FieldSize, string> = {
  sm: 'min-h-6 py-1',
  md: '',
  lg: '',
};

/** Besides these, takes what `Button` takes. */
export interface InputAddonButtonProps extends Omit<
  ButtonProps,
  'size' | 'loading' | 'loadingLabel'
> {
  /** @default 'soft' */
  // `ButtonProps['variant']` of an optional prop holds `undefined`, which the
  // interface it extends does not take under `exactOptionalPropertyTypes`.
  variant?: NonNullable<ButtonProps['variant']>;
}

/** A button inside the pill of an `InputGroup`, such as "Copy". */
export function InputAddonButton({
  className,
  variant = 'soft',
  disabled,
  children,
  ...props
}: InputAddonButtonProps) {
  const group = useContext(InputGroupContext);
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const text = isText ? parts.join('') : '';

  return (
    <Button
      {...props}
      variant={variant}
      size={group.size === 'lg' ? 'md' : 'sm'}
      disabled={group.disabled || disabled}
      className={cn(
        'whitespace-nowrap',
        buttonSizes[group.size],
        fieldsetDisabled,
        'disabled:bg-disabled-bg',
        className,
      )}
    >
      {/* A new label cross-fades and the button eases to its width. */}
      {isText ? (
        <CrossFade inline id={text} className={addonCrossFade}>
          <span>{text}</span>
        </CrossFade>
      ) : (
        children
      )}
    </Button>
  );
}

type Without<Props, Key extends PropertyKey> = Props extends unknown ? Omit<Props, Key> : never;

/** Besides these, takes what `IconButton` takes. It is a ghost button. */
export type InputAddonIconButtonProps = Without<
  IconButtonProps,
  'variant' | 'size' | 'loading' | 'loadingLabel'
>;

/** A grey button with an icon alone inside the pill of an `InputGroup`. Name it. */
export function InputAddonIconButton({ className, disabled, ...props }: InputAddonIconButtonProps) {
  const group = useContext(InputGroupContext);

  return (
    <IconButton
      {...props}
      variant="ghost"
      size={group.size === 'lg' ? 'md' : 'sm'}
      disabled={group.disabled || disabled}
      className={cn(
        addonHeights[group.size],
        { sm: 'w-6', md: '', lg: '' }[group.size],
        // Grey as the design draws it, so hover and press stay grey too.
        'text-text-muted not-data-disabled:hover:bg-surface-hover not-data-disabled:hover:text-text',
        'not-data-disabled:active:bg-surface-pressed not-data-disabled:active:text-text',
        fieldsetDisabled,
        className,
      )}
    />
  );
}
