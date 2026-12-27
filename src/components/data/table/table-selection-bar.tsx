'use client';

import { Collapsible } from '@base-ui/react/collapsible';
import { useState, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';

export interface TableSelectionBarProps extends ComponentProps<'div'> {
  /** How many rows are selected. The bar opens above zero. */
  count: number;
  /** @default "1 selected on this page" */
  formatCount?: (count: number) => string;
}

const format = (count: number) => `${count} selected on this page`;

/** Bulk actions for the selected rows, as children. */
export function TableSelectionBar({
  count,
  formatCount = format,
  className,
  children,
  ...props
}: TableSelectionBarProps) {
  // While it closes, the bar keeps the last number rather than showing zero.
  const [shown, setShown] = useState(count);
  if (count > 0 && count !== shown) setShown(count);

  return (
    <>
      {/* There before it has anything to say, or it is not announced. */}
      <span role="status" className="sr-only">
        {count > 0 ? formatCount(count) : ''}
      </span>
      <Collapsible.Root open={count > 0}>
        <Collapsible.Panel className="motion-collapse [overflow-clip-margin:4px] [overflow:clip]!">
          <div className="pb-0.5">
            <div
              {...props}
              className={cn(
                'flex min-h-12 flex-wrap items-center gap-2 rounded-full bg-row-selected py-2 pr-2 pl-4',
                'table-bar-contrast',
                className,
              )}
            >
              <span aria-hidden className="flex-1 text-body-sm-semibold text-text">
                {formatCount(shown)}
              </span>
              {children}
            </div>
          </div>
        </Collapsible.Panel>
      </Collapsible.Root>
    </>
  );
}
