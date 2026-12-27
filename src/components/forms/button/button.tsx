'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { LoaderCircle } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { iconSlot, type ButtonSize, type ButtonVariant } from './button-styles';
import { buttonVariants } from './button-variants';

const gap: Record<ButtonSize, string> = { sm: '6px', md: '8px', lg: '8px' };

// A word this long may not fit on any line, so this one may break anywhere.
const longWord = /\S{20,}/;

export interface ButtonProps extends Omit<BaseButton.Props, 'className'> {
  className?: string;
  /** @default 'primary' */
  variant?: ButtonVariant;
  /** @default 'sm' */
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  /** Shows a spinner in place of the left icon and ignores clicks. Stays focusable. */
  loading?: boolean;
}

export function Button({
  className,
  variant = 'primary',
  size = 'sm',
  leftIcon,
  rightIcon,
  loading = false,
  disabled,
  focusableWhenDisabled,
  children,
  ...props
}: ButtonProps) {
  const breaks = [children].flat().some((part) => typeof part === 'string' && longWord.test(part));

  return (
    <BaseButton
      {...props}
      className={cn(buttonVariants({ variant, size }), breaks && 'wrap-anywhere', className)}
      disabled={disabled || loading}
      focusableWhenDisabled={focusableWhenDisabled ?? loading}
      aria-busy={loading || undefined}
      data-loading={loading ? '' : undefined}
    >
      <Presence present={loading || Boolean(leftIcon)}>
        <span
          aria-hidden
          className={cn(iconSlot[size], 'motion-collapse-x')}
          style={{ '--collapse-gap': gap[size] } as CSSProperties}
        >
          <span className="motion-swap" data-inactive={loading || undefined}>
            {leftIcon}
          </span>
          <span className="motion-swap" data-inactive={!loading || undefined}>
            <LoaderCircle className="animate-spinner" />
          </span>
        </span>
      </Presence>
      {children}
      {rightIcon ? (
        <span aria-hidden className={iconSlot[size]}>
          {rightIcon}
        </span>
      ) : null}
    </BaseButton>
  );
}
