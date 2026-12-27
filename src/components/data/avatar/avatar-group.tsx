'use client';

import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';
import type { AvatarSize } from './avatar';
import { AvatarGroupContext } from './avatar-group-context';
import { useStackMotion } from './use-stack-motion';

export interface AvatarGroupProps extends ComponentProps<'div'> {
  /** The size of every avatar that does not set its own. @default 'md' */
  size?: AvatarSize;
}

/**
 * Overlapping avatars. Give each a `key`: they are animated in and out. For the
 * rest of a long list, end with `<Avatar initials="+5" />`.
 */
export function AvatarGroup({ size = 'md', className, children, ...props }: AvatarGroupProps) {
  const stack = useStackMotion<HTMLDivElement>(children);
  return (
    <AvatarGroupContext.Provider value={{ size }}>
      <div
        role="group"
        {...props}
        ref={stack.ref}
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
