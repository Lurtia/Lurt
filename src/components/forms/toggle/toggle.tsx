'use client';

import { Toggle as BaseToggle } from '@base-ui/react/toggle';
import { Children, useContext, type ReactNode, type Ref } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { CrossFade } from '../../data/internal/cross-fade';
import { useListKey } from '../../data/internal/list-motion';
import { IconSwap } from '../button/icon-swap';
import { ToggleGroupContext } from './toggle-group-context';
import { toggleVariants, type ToggleSize, type ToggleVariant } from './toggle-variants';

const iconSizes: Record<ToggleSize, string> = {
  xs: 'size-3.5 [&_svg]:size-3.5',
  sm: 'size-4 [&_svg]:size-4',
  md: 'size-4 [&_svg]:size-4',
  lg: 'size-5 [&_svg]:size-5',
};

const labelPadding: Record<ToggleSize, string> = {
  xs: 'ps-1 pe-[calc(--spacing(1)-1px)]',
  sm: 'ps-1.5 pe-1',
  md: 'ps-1.5 pe-1',
  lg: 'ps-2 pe-1.5',
};

// A word this long may not fit on any line, so this one may break anywhere.
const longWord = /\S{20,}/;

/**
 * Besides these, takes every prop of a `<button>` and of Base UI's `Toggle`,
 * such as `pressed`, `defaultPressed`, `onPressedChange` and, in a group,
 * `value`.
 */
export interface ToggleProps extends Omit<BaseToggle.Props<string>, 'className' | 'ref'> {
  /** The element of the toggle. */
  ref?: Ref<HTMLButtonElement>;
  /** Merged with the toggle's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /** In a `ToggleGroup` the group's `variant` decides, and this is ignored. @default 'ghost' */
  variant?: ToggleVariant;
  /** In a `ToggleGroup` the group's `size` decides, and this is ignored. @default 'xs' */
  size?: ToggleSize;
  /**
   * Icon before the label, which is on the right in right-to-left text. Another
   * icon cross-fades in; give two icons of the same component a `key` each. A
   * toggle with no label needs `aria-label`.
   */
  icon?: ReactNode;
}

/**
 * A button that stays pressed. Its name must not change with its state: a screen
 * reader already says whether it is pressed.
 */
export function Toggle({ className, variant, size, icon, children, ...props }: ToggleProps) {
  const group = useContext(ToggleGroupContext);
  const listKey = useListKey();
  const look = {
    variant: group?.variant ?? variant ?? 'ghost',
    size: group?.size ?? size ?? 'xs',
    joined: group?.joined ?? false,
  };

  // Text cross-fades when it changes; anything else is left as the caller built it.
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const text = isText ? parts.join('') : '';
  const hasLabel = !isText || text !== '';
  // One or two letters with no icon, such as a day of the week, make a circle.
  const short = !icon && text.length <= 2;

  return (
    <BaseToggle
      {...props}
      data-label={hasLabel ? '' : undefined}
      data-list-key={group ? listKey : undefined}
      className={cn(toggleVariants(look), longWord.test(text) && 'wrap-anywhere', className)}
    >
      <Presence present={Boolean(icon)}>
        <span
          aria-hidden
          className={cn(
            'grid shrink-0 place-items-center motion-collapse-x *:col-start-1 *:row-start-1',
            iconSizes[look.size],
          )}
        >
          <IconSwap>{icon}</IconSwap>
        </span>
      </Presence>
      {isText ? (
        <CrossFade inline id={text}>
          {/* A line high even when empty, or a leaving label would sink as the box closed. */}
          <span
            className={cn(
              'min-h-[1lh] min-w-0 whitespace-normal',
              text && !short && labelPadding[look.size],
            )}
          >
            {text}
          </span>
        </CrossFade>
      ) : (
        <span className={cn('min-w-0', labelPadding[look.size])}>{children}</span>
      )}
    </BaseToggle>
  );
}
