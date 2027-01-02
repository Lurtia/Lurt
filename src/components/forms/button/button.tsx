'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { mergeProps } from '@base-ui/react/merge-props';
import { LoaderCircle } from 'lucide-react';
import { useContext, type CSSProperties, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { useUnavailable } from '../../overlays/tooltip/use-unavailable';
import { ButtonGroupContext } from './button-group-context';
import { iconSlot, type ButtonSize, type ButtonVariant } from './button-styles';
import { buttonVariants } from './button-variants';
import { IconSwap } from './icon-swap';
import { useLoadingAnnouncement } from './use-loading-announcement';

const gap: Record<ButtonSize, string> = {
  '2xs': 'var(--lurt-spacing, 0.25rem)',
  xs: 'var(--lurt-spacing, 0.25rem)',
  sm: 'calc(var(--lurt-spacing, 0.25rem) * 1.5)',
  md: 'calc(var(--lurt-spacing, 0.25rem) * 2)',
  lg: 'calc(var(--lurt-spacing, 0.25rem) * 2)',
};

// A word this long may not fit on any line, so this one may break anywhere.
const longWord = /\S{20,}/;

/** Besides these, takes every prop of a `<button>` and of Base UI's `Button`. */
export interface ButtonProps extends Omit<BaseButton.Props, 'className'> {
  /** Merged with the button's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /**
   * `ghost` is accent-coloured; `ghost-neutral` and `ghost-danger` are the same
   * without a fill, in the muted text colour and in the danger colour.
   * @default 'primary'
   */
  variant?: ButtonVariant;
  /**
   * 24, 28, 32, 40 or 48px high. The two compact ones are for dense toolbars and
   * table rows.
   * @default 'sm'
   */
  size?: ButtonSize;
  /**
   * Icon before the label, which is on the right in right-to-left text. Another
   * icon cross-fades in; give two icons of the same component a `key` each.
   */
  leadingIcon?: ReactNode;
  /**
   * Icon after the label, which is on the left in right-to-left text. Mirror one
   * that points somewhere yourself, with `rtl:rotate-180`. Another icon
   * cross-fades in, as with `leadingIcon`.
   */
  trailingIcon?: ReactNode;
  /**
   * Why the button cannot be used now, such as `Needs a connection`. It then
   * looks disabled and does nothing, but stays in the Tab order; the reason is
   * its description, and shows under hover, keyboard focus or a press. Wins
   * over `disabled`.
   */
  unavailable?: string;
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
  variant: ownVariant,
  size: ownSize,
  leadingIcon,
  trailingIcon,
  loading = false,
  loadingLabel = 'Loading',
  disabled,
  focusableWhenDisabled,
  unavailable,
  children,
  'aria-busy': busy,
  ...props
}: ButtonProps) {
  const group = useContext(ButtonGroupContext);
  const variant = ownVariant ?? group?.variant ?? 'primary';
  const size = ownSize ?? group?.size ?? 'sm';
  const spinner = useLoadingAnnouncement(loading, loadingLabel);
  // While it loads, that is what holds it.
  const reason = loading ? undefined : unavailable;
  const why = useUnavailable(reason, { describedBy: props['aria-describedby'] });
  const hasLabel = children != null && typeof children !== 'boolean' && children !== '';
  const breaks = [children].flat().some((part) => typeof part === 'string' && longWord.test(part));
  // Alone in the button, a slot has no gap to close.
  const slotStyle = (hasNeighbour: boolean) =>
    ({ '--collapse-gap': hasNeighbour ? gap[size] : '0px' }) as CSSProperties;

  const button = (
    <BaseButton
      {...(why.props ? mergeProps<'button'>(props as object, why.props) : props)}
      className={cn(
        buttonVariants({ variant, size }),
        // In a row that is too narrow, the labels of a group wrap.
        group && 'shrink',
        breaks && 'wrap-anywhere',
        className,
      )}
      disabled={disabled || group?.disabled || loading || Boolean(reason)}
      focusableWhenDisabled={reason ? true : (focusableWhenDisabled ?? loading)}
      aria-busy={loading || busy}
      data-loading={loading ? '' : undefined}
    >
      <Presence present={loading || Boolean(leadingIcon)}>
        <span
          aria-hidden
          className={cn(iconSlot[size], 'motion-collapse-x')}
          style={slotStyle(hasLabel || Boolean(trailingIcon))}
        >
          <span className="motion-swap" data-inactive={loading || undefined}>
            <IconSwap>{leadingIcon}</IconSwap>
          </span>
          <Presence present={loading}>
            <span ref={spinner} className="motion-swap">
              <LoaderCircle className="animate-spinner" />
            </span>
          </Presence>
        </span>
      </Presence>
      {children}
      <Presence present={Boolean(trailingIcon)}>
        <span
          aria-hidden
          className={cn(iconSlot[size], 'motion-collapse-x')}
          style={slotStyle(hasLabel || loading || Boolean(leadingIcon))}
        >
          <IconSwap>{trailingIcon}</IconSwap>
        </span>
      </Presence>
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
