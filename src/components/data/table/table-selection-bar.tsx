'use client';

import { Collapsible } from '@base-ui/react/collapsible';
import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../internal/cross-fade';
import { focusAround } from './table-focus';

export interface TableSelectionBarProps extends ComponentProps<'div'> {
  /**
   * How many rows are selected. The bar opens above zero; at zero it closes, and
   * focus inside it moves on to the control after it.
   */
  count: number;
  /** The bar's text, also said by screen readers. @default "1 selected on this page" */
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

  const panel = useRef<HTMLDivElement>(null);
  const open = count > 0;
  useLayoutEffect(() => {
    const element = panel.current;
    if (!element) return;
    // "Clear" or "Remove" closes the bar from under the focus.
    if (!open && element.contains(element.ownerDocument.activeElement)) focusAround(element);
    element.inert = !open;
  }, [open]);

  return (
    <>
      {/* There before it has anything to say, or it is not announced. */}
      <span role="status" className="sr-only">
        {count > 0 ? formatCount(count) : ''}
      </span>
      <Collapsible.Root open={open}>
        <Collapsible.Panel
          ref={panel}
          className="motion-collapse [overflow-clip-margin:4px] [overflow:clip]!"
        >
          <div className="pb-0.5">
            <div
              {...props}
              className={cn(
                // 24px is a pill at one line, and stays clear of the text when it wraps.
                'flex min-h-12 flex-wrap items-center gap-2 rounded-lg bg-row-selected py-2 ps-4 pe-2',
                'table-bar-contrast outline-hidden',
                className,
              )}
            >
              {/* Never squeezed to a few letters: the actions wrap under it instead. */}
              <div
                aria-hidden
                className="min-w-[min(10rem,100%)] flex-1 text-body-sm-semibold wrap-anywhere text-text"
              >
                {/* One number fades into the next. */}
                <CrossFade id={String(shown)}>{formatCount(shown)}</CrossFade>
              </div>
              {children}
            </div>
          </div>
        </Collapsible.Panel>
      </Collapsible.Root>
    </>
  );
}
