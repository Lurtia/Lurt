'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { ChevronDown } from 'lucide-react';
import type { ComponentProps, ComponentPropsWithRef, CSSProperties, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../../data/internal/cross-fade';
import { Menu, MenuContent, MenuTrigger, type MenuContentProps } from '../../overlays/menu';
import { Button, type ButtonProps } from '../button/button';
import { iconSlot } from '../button/button-styles';
import { iconButtonVariants } from '../button/button-variants';
import { ButtonGroup, type ButtonGroupVariant } from './button-group';
import { groupedIconButton } from '../button/button-group-context';

// The menu button stays pressed while its menu is open, under the pointer too.
const openStyles: Record<ButtonGroupVariant, string> = {
  primary: cn(
    'data-popup-open:bg-accent-pressed',
    'data-popup-open:not-data-disabled:hover:bg-accent-pressed',
  ),
  secondary: cn(
    'data-popup-open:bg-button-secondary-pressed data-popup-open:not-focus-visible:shadow-none',
    'data-popup-open:not-data-disabled:hover:bg-button-secondary-pressed',
  ),
  soft: cn(
    'data-popup-open:bg-accent-soft-pressed data-popup-open:text-accent-pressed',
    'data-popup-open:not-data-disabled:hover:bg-accent-soft-pressed',
    'data-popup-open:not-data-disabled:hover:text-accent-pressed',
  ),
};

// A word this long may not fit on any line, so this one may break anywhere.
const longWord = /\S{20,}/;

/**
 * Besides these, takes every prop of `Button` for the main action, `aria-label`
 * among them. `className`, `style` and `groupProps` go to the group around the
 * two buttons.
 */
export interface SplitButtonProps
  extends
    Omit<ButtonProps, 'variant' | 'style'>,
    // Of the menu.
    Pick<ComponentProps<typeof Menu>, 'open' | 'defaultOpen' | 'onOpenChange'> {
  /** @default 'primary' */
  variant?: ButtonGroupVariant;
  /** Added to the classes of the group. */
  className?: string;
  /** Styles of the group. */
  style?: CSSProperties;
  /**
   * Other props of the group, such as the `aria-label` or `aria-labelledby`
   * that names it.
   */
  groupProps?: Omit<ComponentPropsWithRef<'div'>, 'children' | 'className' | 'style'>;
  /** The other actions: `MenuItem`s and the other parts of a `Menu`. */
  menu: ReactNode;
  /**
   * The name of the button that opens the menu.
   * @default 'More options'
   */
  menuLabel?: string;
  /** Props of the menu's popup, such as `placement` or `container`. */
  menuProps?: Omit<MenuContentProps, 'children'>;
}

/**
 * A button for the main action and a menu button with the other ones. While the
 * main action is `loading` the menu does not open. `disabled` disables both.
 */
export function SplitButton({
  variant = 'primary',
  size = 'sm',
  className,
  style,
  groupProps,
  menu,
  menuLabel = 'More options',
  menuProps,
  open,
  defaultOpen,
  onOpenChange,
  disabled,
  loading = false,
  children,
  ...props
}: SplitButtonProps) {
  // A new text cross-fades in and the button eases to its width.
  const text = typeof children === 'string' || typeof children === 'number';

  return (
    <Menu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <ButtonGroup
        {...groupProps}
        variant={variant}
        size={size}
        disabled={disabled ?? false}
        className={className}
        style={style}
      >
        <Button
          {...props}
          loading={loading}
          className={longWord.test(String(children)) && text ? 'wrap-anywhere' : ''}
        >
          {text ? (
            <CrossFade inline id={String(children)} className="*:whitespace-normal">
              {children}
            </CrossFade>
          ) : (
            children
          )}
        </Button>
        <MenuTrigger
          render={
            <BaseButton
              // Loading, it ignores the pointer but keeps the focus the menu gives back.
              disabled={disabled || loading}
              focusableWhenDisabled={loading}
              data-loading={loading ? '' : undefined}
              aria-label={menuLabel}
            />
          }
          className={cn(
            'group/trigger',
            iconButtonVariants({ variant, size }),
            groupedIconButton[size],
            openStyles[variant],
          )}
        >
          <span
            aria-hidden
            // Never pressed itself, so it turns at one pace wherever the press lands.
            className={cn(
              iconSlot[size],
              'pointer-events-none motion-state group-data-popup-open/trigger:rotate-180',
            )}
          >
            <ChevronDown />
          </span>
        </MenuTrigger>
      </ButtonGroup>
      {/* Not under the group: the menu's buttons keep their own looks. */}
      <MenuContent align="end" {...menuProps} className={cn('w-60', menuProps?.className)}>
        {menu}
      </MenuContent>
    </Menu>
  );
}
