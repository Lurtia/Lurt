'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, type ComponentProps, type CSSProperties } from 'react';

import { cn } from '../../../lib/cn';
import { TransitionList } from '../transition-list';
import { paginationRange } from './pagination-range';

export type PaginationItemType = 'number' | 'previous' | 'next';

export interface PaginationItemProps extends Omit<BaseButton.Props, 'className' | 'type'> {
  className?: string;
  /** @default 'number' */
  type?: PaginationItemType;
  current?: boolean;
}

const arrows = {
  previous: { label: 'Previous page', icon: <ChevronLeft className="size-4" /> },
  next: { label: 'Next page', icon: <ChevronRight className="size-4" /> },
};

/** One round item of a pager: a page number or an arrow. */
export function PaginationItem({
  className,
  type = 'number',
  current = false,
  children,
  ...props
}: PaginationItemProps) {
  const arrow = type === 'number' ? undefined : arrows[type];
  return (
    <BaseButton
      aria-label={arrow?.label}
      aria-current={current ? 'page' : undefined}
      focusableWhenDisabled
      {...props}
      className={cn(
        'relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-full select-none',
        'text-label-md text-text outline-hidden',
        'motion-state focus-visible:shadow-focus-accent',
        'data-disabled:cursor-not-allowed data-disabled:text-disabled-text',
        current
          ? 'bg-accent text-on-accent'
          : 'not-data-disabled:hover:bg-surface-hover not-data-disabled:active:bg-surface-pressed',
        className,
      )}
    >
      {children ?? arrow?.icon}
    </BaseButton>
  );
}

export interface PaginationProps extends Omit<ComponentProps<'nav'>, 'children'> {
  /** How many pages there are. */
  count: number;
  /** The current page, from 1, when controlled. */
  page?: number;
  /** @default 1 */
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Pages shown on each side of the current one. @default 1 */
  siblingCount?: number;
  disabled?: boolean;
}

export function Pagination({
  count,
  page,
  defaultPage = 1,
  onPageChange,
  siblingCount = 1,
  disabled = false,
  className,
  ...props
}: PaginationProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultPage);
  const total = Math.max(1, Math.floor(count));
  const current = Math.min(total, Math.max(1, page ?? uncontrolled));
  const items = paginationRange(current, total, siblingCount);

  const go = (next: number) => {
    if (next === current) return;
    if (page === undefined) setUncontrolled(next);
    onPageChange?.(next);
  };

  // The items are a fixed size, so where the pill goes is arithmetic: no
  // measuring while numbers are still growing in and out.
  const pill = {
    '--indicator-left': `calc(${items.indexOf(current) + 1} * 2.5rem)`,
    '--indicator-width': '2.25rem',
    '--indicator-height': '2.25rem',
  } as CSSProperties;

  const filled = 'aria-[current=page]:bg-transparent';

  return (
    <nav aria-label="Pagination" {...props} className={cn('w-max', className)}>
      <ul className="relative flex items-center gap-1">
        <li
          aria-hidden
          className={cn('motion-indicator rounded-full', disabled ? 'bg-disabled-bg' : 'bg-accent')}
          style={pill}
        />
        <li>
          <PaginationItem
            type="previous"
            disabled={disabled || current === 1}
            onClick={() => go(current - 1)}
          />
        </li>
        <TransitionList itemClassName="[--collapse-gap:0.25rem]">
          {items.map((item) =>
            typeof item === 'number' ? (
              <PaginationItem
                key={item}
                aria-label={`Page ${item}`}
                current={item === current}
                disabled={disabled}
                className={filled}
                onClick={() => go(item)}
              >
                {item}
              </PaginationItem>
            ) : (
              <span
                key={item}
                className="grid size-9 place-items-center text-label-md text-text select-none"
              >
                …
              </span>
            ),
          )}
        </TransitionList>
        <li>
          <PaginationItem
            type="next"
            disabled={disabled || current === total}
            onClick={() => go(current + 1)}
          />
        </li>
      </ul>
    </nav>
  );
}
