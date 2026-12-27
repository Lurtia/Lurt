'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { LoaderCircle } from 'lucide-react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { iconSlot, type ButtonSize, type ButtonVariant } from './button-styles';
import { iconButtonVariants } from './button-variants';

/** An icon alone has no text, so the button must be named. */
type Named =
  { 'aria-label': string } | { 'aria-labelledby': string; 'aria-label'?: string | undefined };

export type IconButtonProps = Omit<BaseButton.Props, 'className'> &
  Named & {
    className?: string;
    /** @default 'primary' */
    variant?: ButtonVariant;
    /** @default 'sm' */
    size?: ButtonSize;
    /** Swaps the icon for a spinner and ignores clicks. Stays focusable. */
    loading?: boolean;
  };

export function IconButton({
  className,
  variant = 'primary',
  size = 'sm',
  loading = false,
  disabled,
  focusableWhenDisabled,
  children,
  'aria-busy': busy,
  ...props
}: IconButtonProps) {
  return (
    <BaseButton
      {...props}
      className={cn(iconButtonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      focusableWhenDisabled={focusableWhenDisabled ?? loading}
      aria-busy={loading || busy}
      data-loading={loading ? '' : undefined}
    >
      <span aria-hidden className={iconSlot[size]}>
        <span className="motion-swap" data-inactive={loading || undefined}>
          {children}
        </span>
        <Presence present={loading}>
          <span className="motion-swap">
            <LoaderCircle className="animate-spinner" />
          </span>
        </Presence>
      </span>
    </BaseButton>
  );
}
