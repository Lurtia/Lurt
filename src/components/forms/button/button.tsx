'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { cva } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import {
  buttonBase,
  buttonVariantStyles,
  iconSlot,
  type ButtonSize,
  type ButtonVariant,
} from './button-styles';

export const buttonVariants = cva(buttonBase, {
  variants: {
    variant: buttonVariantStyles,
    size: {
      sm: 'h-8 gap-1.5 px-3 text-label-sm',
      md: 'h-10 gap-2 px-4 text-label-md',
      lg: 'h-12 gap-2 px-5 text-label-xl',
    },
  },
  defaultVariants: { variant: 'primary', size: 'sm' },
});

const gap: Record<ButtonSize, string> = { sm: '6px', md: '8px', lg: '8px' };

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
  return (
    <BaseButton
      {...props}
      className={cn(buttonVariants({ variant, size }), className)}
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
