'use client';

import { Avatar as BaseAvatar } from '@base-ui/react/avatar';
import { cva } from 'class-variance-authority';
import { Image as ImageIcon, User } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { useListKey } from '../internal/list-motion';
import { useAvatarGroup } from './avatar-group-context';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type AvatarColor = 'blue' | 'violet' | 'pink' | 'green' | 'amber' | 'cyan';

export const avatarVariants = cva(
  'relative isolate inline-flex shrink-0 select-none rounded-full align-middle font-semibold leading-none motion-state',
  {
    variants: {
      size: {
        xs: 'size-5 text-[0.5rem]',
        sm: 'size-6 text-[0.5625rem]',
        md: 'size-8 text-[0.75rem]',
        lg: 'size-10 text-[0.875rem]',
        xl: 'size-14 text-[1.25rem]',
        '2xl': 'size-18 text-[1.625rem]',
      },
      color: {
        blue: 'bg-avatar-blue-bg text-avatar-blue-fg',
        violet: 'bg-avatar-violet-bg text-avatar-violet-fg',
        pink: 'bg-avatar-pink-bg text-avatar-pink-fg',
        green: 'bg-avatar-green-bg text-avatar-green-fg',
        amber: 'bg-avatar-amber-bg text-avatar-amber-fg',
        cyan: 'bg-avatar-cyan-bg text-avatar-cyan-fg',
      },
    },
    defaultVariants: { size: 'xs' },
  },
);

const iconSize: Record<AvatarSize, string> = {
  xs: '[&_svg]:size-[11px]',
  sm: '[&_svg]:size-[13px]',
  md: '[&_svg]:size-[18px]',
  lg: '[&_svg]:size-[22px]',
  xl: '[&_svg]:size-[31px]',
  '2xl': '[&_svg]:size-10',
};

const dotSize: Record<AvatarSize, string> = {
  xs: 'size-1.5 border',
  sm: 'size-[7px] border',
  md: 'size-[9px] border',
  lg: 'size-[11px] border-2',
  xl: 'size-4 border-2',
  '2xl': 'size-5 border-[3px]',
};

// On a selected table row the circle would sink into the row.
const onSelectedRow = 'in-[[data-slot=table-row][data-selected]]:bg-surface-raised';

export interface AvatarProps extends Omit<
  BaseAvatar.Root.Props,
  'className' | 'children' | 'color'
> {
  className?: string;
  /** @default 'xs' */
  size?: AvatarSize;
  /** One of the avatar colours, so people in a list differ. Grey without it. */
  color?: AvatarColor | undefined;
  /** The picture. It fades in over the initials or the icon once it has loaded. */
  src?: string | undefined;
  /** Names the whole avatar. Leave it out where the name is written next to it. */
  alt?: string;
  initials?: string;
  /** Shown when there are no initials. @default <User /> */
  icon?: ReactNode;
  /** Shows the status dot. */
  status?: boolean;
  /** What the dot says to a screen reader. @default 'Online' */
  statusLabel?: string;
  /** For `crossOrigin`, `referrerPolicy`, `onLoadingStatusChange` and the like. */
  imageProps?: Omit<BaseAvatar.Image.Props, 'className' | 'src' | 'alt'>;
}

export function Avatar({
  className,
  size: sizeProp,
  color,
  src,
  alt,
  initials,
  icon,
  status = false,
  statusLabel = 'Online',
  imageProps,
  ...props
}: AvatarProps) {
  const group = useAvatarGroup();
  const size = sizeProp ?? group?.size ?? 'xs';
  const listKey = useListKey();
  const [loaded, setLoaded] = useState(false);

  const placeholder = !initials && !icon && Boolean(src);
  // The grey circle of an avatar without a colour. It has to stand out on a table
  // row, which is as dark as the surface greys, and there muted initials would be
  // too faint to read.
  const neutral = cn('bg-neutral-soft', initials ? 'text-text' : 'text-text-muted', onSelectedRow);
  return (
    <BaseAvatar.Root
      data-list-key={listKey}
      role={alt ? 'img' : undefined}
      aria-label={alt ? (status ? `${alt}, ${statusLabel}` : alt) : undefined}
      {...props}
      className={cn(
        avatarVariants({ size }),
        color ? avatarVariants({ size, color }) : neutral,
        group &&
          'after:pointer-events-none after:absolute after:inset-0 after:rounded-full after:border-2 after:border-surface',
        className,
      )}
    >
      <span
        className={cn(
          'motion-fade absolute inset-0 grid place-items-center',
          iconSize[size],
          loaded && 'opacity-0',
        )}
        aria-hidden={loaded || undefined}
      >
        {initials ?? <span aria-hidden>{icon ?? (placeholder ? <ImageIcon /> : <User />)}</span>}
      </span>
      {/* Always there, so that taking `src` away fades the picture out. */}
      <BaseAvatar.Image
        {...imageProps}
        src={src}
        alt=""
        className="motion-fade absolute inset-0 size-full rounded-full object-cover"
        onLoadingStatusChange={(next) => {
          setLoaded(next === 'loaded');
          imageProps?.onLoadingStatusChange?.(next);
        }}
      />
      <Presence present={status}>
        <span
          className={cn(
            'motion-fade absolute right-0 bottom-0 z-10 rounded-full border-surface bg-success',
            dotSize[size],
          )}
        >
          {alt ? null : <span className="sr-only">{statusLabel}</span>}
        </span>
      </Presence>
    </BaseAvatar.Root>
  );
}
