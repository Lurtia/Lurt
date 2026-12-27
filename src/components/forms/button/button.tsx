'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { LoaderCircle } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { iconSlot, type ButtonSize, type ButtonVariant } from './button-styles';
import { buttonVariants } from './button-variants';
import { useLoadingAnnouncement } from './use-loading-announcement';

const gap: Record<ButtonSize, string> = { sm: '6px', md: '8px', lg: '8px' };

// An icon or spinner joining or leaving the row. Under reduced motion it keeps
// its size, or the width would drop to 0 at once and cut the fade short.
const collapsing = [
  'motion-collapse-x',
  'motion-reduce:data-starting-style:w-auto motion-reduce:data-starting-style:me-0',
  'motion-reduce:data-ending-style:w-auto motion-reduce:data-ending-style:me-0',
];

// A word this long may not fit on any line, so this one may break anywhere.
const longWord = /\S{20,}/;

/** Besides these, takes every prop of a `<button>` and of Base UI's `Button`. */
export interface ButtonProps extends Omit<BaseButton.Props, 'className'> {
  /** Merged with the button's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /** @default 'primary' */
  variant?: ButtonVariant;
  /** @default 'sm' */
  size?: ButtonSize;
  /** Icon before the label, which is on the right in right-to-left text. */
  leftIcon?: ReactNode;
  /**
   * Icon after the label, which is on the left in right-to-left text. Mirror one
   * that points somewhere yourself, with `rtl:rotate-180`.
   */
  rightIcon?: ReactNode;
  /**
   * Shows a spinner in place of the left icon and ignores clicks. Stays focusable.
   * @default false
   */
  loading?: boolean;
  /**
   * What a screen reader announces when loading starts. An empty string says nothing.
   * @default 'Loading'
   */
  loadingLabel?: string;
}

/**
 * A button with a label. It does not submit a form unless given `type="submit"`.
 * For an icon alone use `IconButton`, and for a link `buttonVariants`.
 */
export function Button({
  className,
  variant = 'primary',
  size = 'sm',
  leftIcon,
  rightIcon,
  loading = false,
  loadingLabel = 'Loading',
  disabled,
  focusableWhenDisabled,
  children,
  'aria-busy': busy,
  ...props
}: ButtonProps) {
  const spinner = useLoadingAnnouncement(loading, loadingLabel);
  const hasLabel = children != null && typeof children !== 'boolean' && children !== '';
  const breaks = [children].flat().some((part) => typeof part === 'string' && longWord.test(part));
  // Alone in the button, a slot has no gap to close.
  const slotStyle = (hasNeighbour: boolean) =>
    ({ '--collapse-gap': hasNeighbour ? gap[size] : '0px' }) as CSSProperties;

  return (
    <BaseButton
      {...props}
      className={cn(buttonVariants({ variant, size }), breaks && 'wrap-anywhere', className)}
      disabled={disabled || loading}
      focusableWhenDisabled={focusableWhenDisabled ?? loading}
      aria-busy={loading || busy}
      data-loading={loading ? '' : undefined}
    >
      <Presence present={loading || Boolean(leftIcon)}>
        <span
          aria-hidden
          className={cn(iconSlot[size], collapsing)}
          style={slotStyle(hasLabel || Boolean(rightIcon))}
        >
          <span className="motion-swap" data-inactive={loading || undefined}>
            {leftIcon}
          </span>
          <Presence present={loading}>
            <span ref={spinner} className="motion-swap">
              <LoaderCircle className="animate-spinner" />
            </span>
          </Presence>
        </span>
      </Presence>
      {children}
      <Presence present={Boolean(rightIcon)}>
        <span
          aria-hidden
          className={cn(iconSlot[size], collapsing)}
          style={slotStyle(hasLabel || loading || Boolean(leftIcon))}
        >
          {rightIcon}
        </span>
      </Presence>
    </BaseButton>
  );
}
