'use client';

import type { ComponentProps } from 'react';

import { cn } from '../../../lib/cn';
import { useListMotion } from '../internal/list-motion';
import type { AvatarSize } from './avatar';
import { AvatarGroupContext } from './avatar-group-context';

export interface AvatarGroupProps extends ComponentProps<'div'> {
  /** The size of every avatar that does not set its own. @default 'md' */
  size?: AvatarSize;
}

/**
 * Overlapping avatars. Give each a `key`: they are animated in and out. For the
 * rest of a long list, end with `<Avatar initials="+5" />`.
 */
export function AvatarGroup({ size = 'md', className, children, ...props }: AvatarGroupProps) {
  const list = useListMotion<HTMLDivElement>(children, { axis: 'x', gap: -8 });
  return (
    <AvatarGroupContext.Provider value={{ size }}>
      <div
        role="group"
        {...props}
        ref={list.ref}
        className={cn('flex items-center -space-x-2', className)}
      >
        {list.children}
      </div>
    </AvatarGroupContext.Provider>
  );
}
