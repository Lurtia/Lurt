'use client';

import { Avatar as BaseAvatar } from '@base-ui/react/avatar';
import { Image as ImageIcon, User } from 'lucide-react';
import { isValidElement, useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { useListKey } from '../internal/list-motion';
import { useAvatarGroup } from './avatar-group-context';
import { avatarVariants } from './avatar-variants';
import { Layers } from './layers';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type AvatarColor = 'blue' | 'violet' | 'pink' | 'green' | 'amber' | 'cyan';
export type AvatarStatus = 'online' | 'away' | 'busy' | 'offline';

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

const statuses: Record<AvatarStatus, { label: string; color: string }> = {
  online: { label: 'Online', color: 'bg-success' },
  away: { label: 'Away', color: 'bg-warning' },
  busy: { label: 'Busy', color: 'bg-danger' },
  // A ring rather than a disc, so that it is told apart without its colour.
  offline: { label: 'Offline', color: 'bg-text-muted after:opacity-100' },
};

/** Tells one icon from another, so that a new one fades over the old. */
function iconId(icon: ReactNode) {
  if (!isValidElement(icon)) return `:icon:${String(icon)}`;
  // By name, not by the component itself: one declared during render is new every time.
  const { displayName, name } = icon.type as { displayName?: string; name?: string };
  return `:icon:${icon.key ?? displayName ?? name ?? String(icon.type)}`;
}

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
  /**
   * Names the whole avatar, which is then read as an image. Leave it out where
   * the name is written next to it: the initials are then not read. In an
   * `AvatarGroup` without it they are, as nothing else says who is there. `''`
   * hides them there too.
   */
  alt?: string;
  /** Up to three letters, or a count such as `+5`. */
  initials?: string | undefined;
  /** Shown when there are no initials. @default <User /> */
  icon?: ReactNode;
  /**
   * Shows the status dot: `'online'` green, `'away'` amber, `'busy'` red,
   * `'offline'` a grey ring. None without it.
   */
  status?: AvatarStatus | undefined;
  /**
   * What the dot says to a screen reader, such as a translation or "In a
   * meeting". @default 'Online', 'Away', 'Busy' or 'Offline', after `status`
   */
  statusLabel?: string | undefined;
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
  status,
  statusLabel,
  imageProps,
  ...props
}: AvatarProps) {
  const group = useAvatarGroup();
  const size = sizeProp ?? group?.size ?? 'xs';
  const listKey = useListKey();
  const [loaded, setLoaded] = useState<string[]>([]);

  const picture = src || imageProps?.srcSet;
  const isLoaded = picture !== undefined && loaded.includes(picture);
  const unload = (gone: string) => setLoaded((list) => list.filter((entry) => entry !== gone));
  // Read once: a name already says who this is, here or written next to it. In a
  // group without one they stay read, also under a picture, which has no name.
  const unread = alt !== undefined || !group || !initials;
  // A dot on its way out keeps the look it had.
  const [lastStatus, setLastStatus] = useState(status);
  if (status && status !== lastStatus) setLastStatus(status);
  const dot = statuses[status ?? lastStatus ?? 'online'];
  const said = statusLabel ?? dot.label;
  const content = initials || (icon ? iconId(icon) : picture ? ':picture' : ':user');
  // The grey circle of an avatar without a colour. It has to stand out on a table
  // row, which is as dark as the surface greys, and there muted initials would be
  // too faint to read.
  const neutral = cn('bg-neutral-soft', initials ? 'text-text' : 'text-text-muted', onSelectedRow);
  return (
    <BaseAvatar.Root
      data-list-key={listKey}
      role={alt ? 'img' : undefined}
      aria-label={alt ? (status ? `${alt}, ${said}` : alt) : undefined}
      {...props}
      className={cn(
        avatarVariants({ size }),
        color ? avatarVariants({ size, color }) : neutral,
        group
          ? 'after:pointer-events-none after:absolute after:inset-0 after:rounded-full after:border-2 after:border-surface'
          : // The fill that draws the circle is dropped in forced colours.
            'forced-colors:after:pointer-events-none forced-colors:after:absolute forced-colors:after:inset-0 forced-colors:after:rounded-full forced-colors:after:border',
        className,
      )}
    >
      <span
        className={cn(
          'motion-fade absolute inset-0 grid place-content-center place-items-center overflow-hidden rounded-full whitespace-nowrap',
          iconSize[size],
          isLoaded && 'opacity-0',
        )}
        aria-hidden={unread || undefined}
      >
        <Layers
          id={content}
          marked
          // Or "+5" reads "5+" in a right-to-left page.
          dir={initials ? 'auto' : undefined}
          className="motion-fade [grid-area:1/1]"
        >
          {initials || icon || (picture ? <ImageIcon /> : <User />)}
        </Layers>
      </span>
      {/* A layer each, so that the old one stays drawn while it fades out. */}
      <Layers
        id={picture ?? null}
        appear={false}
        onGone={unload}
        className="motion-fade absolute inset-0 rounded-full"
      >
        <BaseAvatar.Image
          {...imageProps}
          src={src}
          alt=""
          // With `keepMounted` it is there before it has loaded: unseen until then,
          // or what has arrived of it would show and then fade in from nothing.
          className="motion-fade size-full rounded-full object-cover data-error:opacity-0 data-loading:opacity-0"
          onLoadingStatusChange={(next) => {
            if (!picture) return;
            if (next === 'loaded') setLoaded((list) => [...list, picture]);
            else unload(picture);
            imageProps?.onLoadingStatusChange?.(next);
          }}
        />
      </Layers>
      <Presence present={Boolean(status)}>
        <span
          data-slot="avatar-status"
          data-status={status ?? lastStatus}
          className={cn(
            'motion-fade absolute end-0 bottom-0 z-10 rounded-full border-surface',
            // Background colours are dropped there.
            'forced-colors:border-[Canvas]',
            dotSize[size],
          )}
        >
          {/* Its own box, so that the colour eases while the dot fades by itself. */}
          <span
            className={cn(
              'absolute inset-0 rounded-full motion-state',
              // The hole of the ring.
              'after:absolute after:inset-1/4 after:rounded-full after:bg-surface after:opacity-0 after:motion-state',
              dot.color,
              'forced-colors:bg-[CanvasText] forced-colors:after:bg-[Canvas]',
            )}
          />
          {alt ? null : <span className="sr-only">{said}</span>}
        </span>
      </Presence>
    </BaseAvatar.Root>
  );
}
