'use client';

import { Folder, Search, TriangleAlert } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { Crossfade } from '../shared/crossfade';

export type EmptyStateSize = 'default' | 'compact';
export type EmptyStateType = 'no-data' | 'no-results' | 'error';

const icons = { 'no-data': Folder, 'no-results': Search, error: TriangleAlert };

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

export interface EmptyStateProps extends Omit<ComponentProps<'div'>, 'title' | 'children'> {
  /** @default 'default' */
  size?: EmptyStateSize;
  /** Picks the icon; `error` also turns it red. @default 'no-data' */
  type?: EmptyStateType;
  title: ReactNode;
  description?: ReactNode;
  /** What to do next: a Button, `md` in the default size and `sm` in compact. */
  action?: ReactNode;
  /** Replaces the icon of the type. */
  icon?: ReactNode;
}

/**
 * What to show when there is nothing yet. It fades in by itself and cross-fades
 * when `type` changes. To fade it out, wrap it in `Presence`.
 */
export function EmptyState({
  size = 'default',
  type = 'no-data',
  title,
  description,
  action,
  icon,
  className,
  ...props
}: EmptyStateProps) {
  const style = sizes[size];
  const Icon = icons[type];

  return (
    <div
      {...props}
      data-size={size}
      data-type={type}
      className={cn('w-full text-center motion-fade starting:opacity-0', style.root, className)}
    >
      <Crossfade swapKey={type}>
        <span className={cn('flex flex-col items-center', style.stack)}>
          <span
            aria-hidden
            className={cn(
              'grid shrink-0 place-items-center rounded-full',
              type === 'error' ? 'bg-danger-soft text-danger' : 'bg-row text-text-muted',
              style.circle,
            )}
          >
            {icon ?? <Icon />}
          </span>
          <span className={cn('block text-text', style.title)}>{title}</span>
          {description ? (
            <span className={cn('block self-stretch text-text-muted', style.description)}>
              {description}
            </span>
          ) : null}
          {action ? <span className="flex justify-center pt-1">{action}</span> : null}
        </span>
      </Crossfade>
    </div>
  );
}
