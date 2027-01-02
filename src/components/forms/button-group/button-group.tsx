'use client';

import { useCallback, useMemo, useRef, type ComponentPropsWithRef } from 'react';

import { cn } from '../../../lib/cn';
import type { ButtonSize, ButtonVariant } from '../button/button-styles';
import { ButtonGroupContext } from '../button/button-group-context';
import { useMemberMotion } from './use-member-motion';

/** The variants a button group is designed for. */
export type ButtonGroupVariant = Extract<ButtonVariant, 'primary' | 'secondary' | 'soft'>;

export interface ButtonGroupProps extends ComponentPropsWithRef<'div'> {
  /**
   * The variant of the buttons in the group; one set on a button wins.
   * @default 'primary'
   */
  variant?: ButtonGroupVariant;
  /**
   * The size of the buttons, which also sets the corners of the group. Give it
   * here rather than on each button.
   * @default 'sm'
   */
  size?: ButtonSize;
  /**
   * A row, or a column of buttons as wide as the group.
   * @default 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';
  /**
   * Disables every button in the group.
   * @default false
   */
  disabled?: boolean;
}

/**
 * Related actions that sit together: a pill outside, small corners between.
 * Its children are `Button`, `IconButton` or elements styled like one, each a
 * stop of the Tab key; one that is added or removed folds open or shut. Name the
 * group with `aria-label` when its buttons do not say what they act on.
 *
 * `variant`, `size` and `disabled` reach every `Button` and `IconButton` written
 * inside it, those in a popup of its own too.
 */
export function ButtonGroup({
  variant = 'primary',
  size = 'sm',
  orientation = 'horizontal',
  disabled = false,
  className,
  ref,
  ...props
}: ButtonGroupProps) {
  const group = useRef<HTMLDivElement>(null);
  const setRefs = useCallback(
    (element: HTMLDivElement) => {
      group.current = element;
      const cleanup = typeof ref === 'function' ? ref(element) : undefined;
      if (ref && typeof ref === 'object') ref.current = element;
      return () => {
        group.current = null;
        if (typeof cleanup === 'function') cleanup();
        else if (typeof ref === 'function') ref(null);
        else if (ref) ref.current = null;
      };
    },
    [ref],
  );
  const vertical = orientation === 'vertical';
  useMemberMotion(group, vertical, size);
  const context = useMemo(() => ({ variant, size, disabled }), [variant, size, disabled]);

  return (
    <ButtonGroupContext value={context}>
      <div
        role="group"
        {...props}
        ref={setRefs}
        data-orientation={orientation}
        data-size={size}
        className={cn(
          'button-group isolate inline-flex w-fit max-w-full gap-0.5 align-middle',
          vertical && 'flex-col',
          className,
        )}
      />
    </ButtonGroupContext>
  );
}
