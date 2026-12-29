'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { mergeProps } from '@base-ui/react/merge-props';
import { LoaderCircle } from 'lucide-react';
import { useContext } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { useUnavailable } from '../../overlays/tooltip/use-unavailable';
import { ButtonGroupContext, groupedIconButton } from './button-group-context';
import { iconSlot, type ButtonSize, type ButtonVariant } from './button-styles';
import { iconButtonVariants } from './button-variants';
import { IconSwap } from './icon-swap';
import { useLoadingAnnouncement } from './use-loading-announcement';

/** An icon alone has no text, so the button must be named. */
type Named =
  { 'aria-label': string } | { 'aria-labelledby': string; 'aria-label'?: string | undefined };

/** Besides these, takes every prop of a `<button>` and of Base UI's `Button`. */
export type IconButtonProps = Omit<BaseButton.Props, 'className'> &
  Named & {
    /** Merged with the button's classes; a conflicting class wins over the built-in one. */
    className?: string;
    /**
     * `ghost` is accent-coloured; `ghost-neutral` and `ghost-danger` are the same
     * without a fill, in the muted text colour and in the danger colour.
     * @default 'primary'
     */
    variant?: ButtonVariant;
    /**
     * 24, 28, 32, 40 or 48px square.
     * @default 'sm'
     */
    size?: ButtonSize;
    /**
     * Why the button cannot be used now, such as `Needs a connection`. It then
     * looks disabled and does nothing, but stays in the Tab order; the reason is
     * its description, and shows under hover, keyboard focus or a press. Wins
     * over `disabled`.
     */
    unavailable?: string;
    /**
     * Swaps the icon for a spinner and ignores clicks. Stays focusable.
     * @default false
     */
    loading?: boolean;
    /**
     * What a screen reader announces when loading starts. An empty string says nothing.
     * @default 'Loading'
     */
    loadingLabel?: string;
  };

/**
 * A round button holding one icon, its child. Another icon cross-fades in; give
 * two icons of the same component a `key` each.
 */
export function IconButton({
  className,
  variant: ownVariant,
  size: ownSize,
  loading = false,
  loadingLabel = 'Loading',
  disabled,
  focusableWhenDisabled,
  unavailable,
  children,
  'aria-busy': busy,
  ...props
}: IconButtonProps) {
  const group = useContext(ButtonGroupContext);
  const variant = ownVariant ?? group?.variant ?? 'primary';
  const size = ownSize ?? group?.size ?? 'sm';
  const spinner = useLoadingAnnouncement(loading, loadingLabel);
  // While it loads, that is what holds it.
  const reason = loading ? undefined : unavailable;
  const why = useUnavailable(reason, { describedBy: props['aria-describedby'] });

  const button = (
    <BaseButton
      {...(why.props ? mergeProps<'button'>(props as object, why.props) : props)}
      className={cn(
        iconButtonVariants({ variant, size }),
        group && groupedIconButton[size],
        className,
      )}
      disabled={disabled || group?.disabled || loading || Boolean(reason)}
      focusableWhenDisabled={reason ? true : (focusableWhenDisabled ?? loading)}
      aria-busy={loading || busy}
      data-loading={loading ? '' : undefined}
    >
      <span aria-hidden className={iconSlot[size]}>
        <span className="motion-swap" data-inactive={loading || undefined}>
          <IconSwap>{children}</IconSwap>
        </span>
        <Presence present={loading}>
          <span ref={spinner} className="motion-swap">
            <LoaderCircle className="animate-spinner" />
          </span>
        </Presence>
      </span>
      {why.description}
    </BaseButton>
  );
  // Always a fragment: becoming unavailable must not mount the button again.
  return (
    <>
      {button}
      {why.hint}
    </>
  );
}
