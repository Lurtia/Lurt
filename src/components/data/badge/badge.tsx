'use client';

import { Children, type ComponentProps, type CSSProperties, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Presence } from '../../../lib/presence';
import { CrossFade } from '../internal/cross-fade';
import { badgeVariants } from './badge-variants';

export type BadgeVariant = 'soft' | 'solid' | 'outline';
export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends ComponentProps<'span'> {
  /** @default 'soft' */
  variant?: BadgeVariant;
  /** @default 'neutral' */
  tone?: BadgeTone;
  /** A dot in the text colour before the label. @default false */
  dot?: boolean;
  /**
   * The label. Plain text cross-fades when it changes and ends in an ellipsis
   * when it does not fit; elements are shown as they are.
   */
  children?: ReactNode;
}

export function Badge({
  className,
  variant = 'soft',
  tone = 'neutral',
  dot = false,
  children,
  ...props
}: BadgeProps) {
  // Text put together from several parts is one label.
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const label = isText ? parts.join('') : '';
  return (
    <span {...props} className={cn(badgeVariants({ variant, tone }), className)}>
      <Presence present={dot}>
        <span
          aria-hidden
          // Under reduced motion it keeps its width while it fades.
          className="size-1.5 shrink-0 rounded-full bg-current motion-collapse-x motion-reduce:data-ending-style:me-0 motion-reduce:data-ending-style:w-1.5 forced-colors:bg-[CanvasText]"
          style={{ '--collapse-gap': '6px' } as CSSProperties}
        />
      </Presence>
      {/* As high as a line even without a label, or the text would sink while it fades. */}
      <CrossFade inline clip={false} id={label} className="min-h-4">
        {/* One box, so that spaces between parts stay; an icon sits in the line. */}
        <span className="truncate [&>svg]:inline">{label || children}</span>
      </CrossFade>
    </span>
  );
}
