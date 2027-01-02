'use client';

import { Separator } from '@base-ui/react/separator';
import { Children, useLayoutEffect, useState, type ReactNode } from 'react';

import { cn } from '../../../lib/cn';
import { CrossFade } from '../internal/cross-fade';

/** The Figma "Type" property. */
export type DividerVariant = 'full' | 'inset' | 'label';

export interface DividerProps extends Omit<Separator.Props, 'className'> {
  /** Merged last: a class here wins over the divider's own. */
  className?: string;
  /**
   * The Figma "Type" property. `label` without a label draws a full line.
   * @default 'label' with children, else 'full'
   */
  variant?: DividerVariant;
  /**
   * `vertical` is a line between things in a row. It has no words, and no
   * `variant`.
   * @default 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';
  /**
   * The words between the two lines. Only the label variant shows them. A label
   * that changes, comes or goes eases while the divider stays mounted.
   */
  children?: ReactNode;
}

// Lines are background colours, which forced colours drop unless they are
// system colours. The plain horizontal one is a pseudo-element, so that the
// divider has no children and can be rendered as an <hr>.
const horizontal =
  'h-auto w-full shrink-0 border-0 before:block before:h-px before:bg-divider forced-colors:before:bg-[CanvasText]';
const upright =
  'h-10 w-px shrink-0 self-center border-0 bg-divider forced-colors:bg-[CanvasText]';
// With a label, or room for one: a line on each side.
const split = 'flex w-full items-center border-0';
const splitLine = 'h-px min-w-4 flex-1 bg-divider forced-colors:bg-[CanvasText]';

/**
 * Separates content without boxes. A `separator`, except with a label, where it
 * is plain text between two hidden lines.
 */
export function Divider({
  variant,
  orientation = 'horizontal',
  children,
  className,
  ...props
}: DividerProps) {
  const parts = Children.toArray(children).filter((child) => child !== '');
  const vertical = orientation === 'vertical';
  const wanted = variant ?? (parts.length > 0 ? 'label' : 'full');
  const look = wanted === 'label' && parts.length === 0 ? 'full' : wanted;
  const labelled = !vertical && look === 'label';

  // Once there was a label, its two lines stay, so that it can ease out again.
  // One that arrives later first gets an empty room between them to grow from.
  const [ready, setReady] = useState(labelled);
  useLayoutEffect(() => {
    if (labelled) setReady(true);
  }, [labelled]);
  const isSplit = !vertical && (labelled || ready);

  // Text put together from several parts is one label.
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const id = labelled && ready ? (isText ? `text:${parts.join('')}` : 'node') : '';

  return (
    <Separator
      // Not a separator with words: that role would hide them from a screen reader.
      {...(labelled ? { role: undefined, 'aria-orientation': undefined } : null)}
      {...props}
      orientation={orientation}
      className={cn(
        vertical ? upright : isSplit ? split : horizontal,
        !vertical && look === 'inset' && 'px-4',
        className,
      )}
    >
      {isSplit ? (
        <>
          <span aria-hidden className={splitLine} />
          {/* The old words fade where they are, not at the top of the new room. */}
          <CrossFade inline id={id} className="items-center justify-center [&>[inert]]:top-auto!">
            {id ? (
              <span className="flex min-h-5 min-w-0 flex-col justify-center px-3 whitespace-normal">
                <span className="text-center text-label-xs wrap-anywhere text-text-muted">
                  {children}
                </span>
              </span>
            ) : null}
          </CrossFade>
          <span aria-hidden className={splitLine} />
        </>
      ) : null}
    </Separator>
  );
}
