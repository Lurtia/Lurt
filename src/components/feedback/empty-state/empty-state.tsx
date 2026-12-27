'use client';

import { Folder, Search, TriangleAlert } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../shared/crossfade';

export type EmptyStateSize = 'default' | 'compact';
export type EmptyStateType = 'no-data' | 'no-results' | 'error';
export type EmptyStateTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const icons = { 'no-data': Folder, 'no-results': Search, error: TriangleAlert };

const tones: Record<EmptyStateTone, string> = {
  neutral: 'bg-row text-text-muted',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
};

// Line heights are the drawn ones, so the block is 255px and 180px high.
const sizes = {
  default: {
    root: 'p-8',
    stack: 'gap-3',
    circle: 'size-18 [&_svg]:size-8',
    title: 'text-heading-h4 leading-[22px]',
    description: 'text-body-md leading-[17px]',
  },
  compact: {
    root: 'p-5',
    stack: 'gap-2',
    circle: 'size-12 [&_svg]:size-5.5',
    title: 'text-body-md-semibold leading-[17px]',
    description: 'text-body-xs leading-[15px]',
  },
};

export interface EmptyStateProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** @default 'default' */
  size?: EmptyStateSize;
  /** A preset for the icon and its tone. @default 'no-data' */
  type?: EmptyStateType;
  /** Colours the icon and its circle. @default 'danger' for `error`, else 'neutral' */
  tone?: EmptyStateTone;
  /** Any CSS colour for the icon, its circle a pale tint of it. Wins over `tone`. */
  iconColor?: string;
  /** Replaces the icon of the type; `null` drops the icon and its circle. */
  icon?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** Your own content, between the description and the action. */
  children?: ReactNode;
  /** What to do next: a Button, `md` in the default size and `sm` in compact. */
  action?: ReactNode;
  /**
   * The content cross-fades, and the height follows, when this changes. Give it
   * your own value to switch between states of one `type`. @default type
   */
  swapKey?: string;
}

/**
 * What to show when there is nothing yet. It fades in by itself and cross-fades
 * when `type` (or `swapKey`) changes. To fade it out, wrap it in `Presence`.
 */
export function EmptyState({
  size = 'default',
  type = 'no-data',
  tone = type === 'error' ? 'danger' : 'neutral',
  iconColor,
  icon,
  title,
  description,
  children,
  action,
  swapKey = type,
  className,
  ...props
}: EmptyStateProps) {
  const style = sizes[size];
  const Icon = icons[type];
  const glyph = icon === undefined ? <Icon /> : icon;

  return (
    <div
      {...props}
      data-size={size}
      data-type={type}
      data-tone={tone}
      className={cn('w-full text-center motion-fade starting:opacity-0', style.root, className)}
    >
      <Crossfade as="div" resize swapKey={swapKey}>
        <div className={cn('flex flex-col items-center', style.stack)}>
          {glyph ? (
            <span
              aria-hidden
              className={cn(
                'grid shrink-0 place-items-center rounded-full motion-state',
                tones[tone],
                style.circle,
              )}
              style={
                iconColor
                  ? {
                      color: iconColor,
                      backgroundColor: `color-mix(in oklab, ${iconColor} 14%, transparent)`,
                    }
                  : undefined
              }
            >
              {glyph}
            </span>
          ) : null}
          {title ? <span className={cn('block text-text', style.title)}>{title}</span> : null}
          {description ? (
            <span className={cn('block self-stretch text-text-muted', style.description)}>
              {description}
            </span>
          ) : null}
          {children != null && typeof children !== 'boolean' ? (
            <div className="self-stretch">{children}</div>
          ) : null}
          {action ? <div className="flex justify-center pt-1">{action}</div> : null}
        </div>
      </Crossfade>
    </div>
  );
}
