'use client';

import { cn } from '../../../lib/cn';
import { Avatar, type AvatarColor } from '../avatar/avatar';
import { Label } from './tag';
import { TagPill, type TagBaseProps } from './tag-pill';
import { tagVariants } from './tag-variants';

export interface PersonTagProps extends TagBaseProps {
  /** The person's name, the text of the tag. */
  name: string;
  /** In the avatar. @default the first letters of the first and last word of `name` */
  initials?: string | undefined;
  /** The picture, shown over the initials once it has loaded. */
  src?: string | undefined;
  /** An avatar colour, so people in a list differ. The accent tint without it. */
  color?: AvatarColor | undefined;
}

function initialsOf(name: string) {
  const words = name.split(/\s+/).filter(Boolean);
  const ends = words.length > 1 ? [words[0]!, words.at(-1)!] : words;
  return ends.map((word) => Array.from(word)[0]!.toLocaleUpperCase()).join('');
}

/** A tag for a person: their avatar and name. With `onOpenChange` it can be removed. */
export function PersonTag({ className, name, initials, src, color, ...props }: PersonTagProps) {
  return (
    <TagPill
      {...props}
      size="lg"
      className={cn(tagVariants({ tone: 'neutral', size: 'lg' }), 'ps-1', className)}
      leading={
        <Avatar
          size="sm"
          alt=""
          aria-hidden
          initials={initials ?? initialsOf(name)}
          src={src}
          color={color}
          className={color ? undefined : 'bg-accent-soft text-accent'}
        />
      }
      renderLabel={(id) => (
        <span className="flex min-w-0 ps-0.5">
          <Label id={id}>{name}</Label>
        </span>
      )}
    />
  );
}
