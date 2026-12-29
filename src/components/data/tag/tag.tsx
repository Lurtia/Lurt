'use client';

import type { ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { swapKey } from '../../feedback/alert/swap-key';
import { CrossFade } from '../internal/cross-fade';
import { LabelDot } from '../internal/label-dot';
import { TagPill, type TagBaseProps, type TagSize } from './tag-pill';
import { tagVariants } from './tag-variants';

export type TagTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface TagProps extends TagBaseProps {
  /** @default 'neutral' */
  tone?: TagTone;
  /** 24, 28 or 32px high. @default 'sm' */
  size?: TagSize;
  /** A decorative icon before the label. */
  icon?: ReactNode;
  /** A dot in the text colour before the label and the icon. @default false */
  dot?: boolean;
  /**
   * A dot in this CSS colour, for a label whose colour the user picks:
   * `'#7c3aed'`. It shows the dot without `dot`. A disabled tag greys it, and
   * forced colours draw it in the text colour, so the label has to say what the
   * colour means.
   */
  dotColor?: string;
  /**
   * The label. It cross-fades when it changes. Text that does not fit ends in an
   * ellipsis; in a flex row that should squeeze the tag, add `min-w-0 shrink`.
   */
  children?: ReactNode;
}

const iconSize: Record<TagSize, string> = {
  sm: 'size-3 [&_svg]:size-3',
  md: 'size-3.5 [&_svg]:size-3.5',
  lg: 'size-4 [&_svg]:size-4',
};

export function Tag({
  className,
  tone = 'neutral',
  size = 'sm',
  icon,
  dot = false,
  dotColor,
  children,
  ...props
}: TagProps) {
  return (
    <TagPill
      {...props}
      data-tone={tone}
      size={size}
      className={cn(tagVariants({ tone, size }), className)}
      leading={
        <>
          <Presence present={dot || Boolean(dotColor)}>
            <span
              aria-hidden
              className={cn('grid shrink-0 place-items-center motion-tag-slot', iconSize[size])}
            >
              <LabelDot color={props.disabled ? undefined : dotColor} />
            </span>
          </Presence>
          <Presence present={Boolean(icon)}>
            <span
              aria-hidden
              className={cn('grid shrink-0 place-items-center motion-tag-slot', iconSize[size])}
            >
              {icon}
            </span>
          </Presence>
        </>
      }
      renderLabel={(id) => <Label id={id}>{children}</Label>}
    />
  );
}

/** The text of a tag: a new one fades over the old and the pill eases to it. */
export function Label({ id, children }: { id: string; children: ReactNode }) {
  return (
    <span id={id} className="min-w-0 px-1">
      <CrossFade inline id={swapKey(children)} className="min-h-4 max-w-full">
        <span className="truncate in-data-collapsing:text-clip [&>svg]:inline">{children}</span>
      </CrossFade>
    </span>
  );
}
