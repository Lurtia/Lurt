'use client';

import { useCallback, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';
import type { AvatarSize } from './avatar';
import { AvatarGroupContext } from './avatar-group-context';
import { useStackMotion } from './use-stack-motion';

export interface AvatarGroupProps extends ComponentProps<'div'> {
  /** The size of every avatar that does not set its own. @default 'md' */
  size?: AvatarSize;
}

/**
 * Overlapping avatars in one row, which does not wrap. Give each a `key`: they
 * are animated in and out, wrapped ones too, such as in a link. End a long list with how many more there are:
 * `<Avatar initials="+5" alt="5 more" />`. Name the group with `aria-label`.
 */
export function AvatarGroup({
  size = 'md',
  className,
  children,
  ref,
  ...props
}: AvatarGroupProps) {
  const stack = useStackMotion<HTMLDivElement>(children);
  const row = stack.ref;
  // The row's own ref, and the caller's.
  const setRow = useCallback(
    (element: HTMLDivElement | null) => {
      row.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
    },
    [row, ref],
  );
  return (
    <AvatarGroupContext.Provider value={{ size }}>
      <div
        role="group"
        {...props}
        ref={setRow}
        // The overlap goes on whoever follows another, not counting those on their
        // way out: they are already out of the row.
        className={cn(
          'relative flex items-center [&>:not([data-exiting])~:not([data-exiting])]:-ms-2',
          className,
        )}
      >
        {stack.children}
      </div>
    </AvatarGroupContext.Provider>
  );
}
