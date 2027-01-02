'use client';

import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';

import { BeforeUpdate } from '../../../lib/before-update';
import { cn } from '../../../lib/cn';
import { motionTiming, prefersReducedMotion } from '../../../lib/motion-timing';
import { CrossFade } from '../internal/cross-fade';
import { contentKey } from './content-key';

/** The props of a `div`. */
export type TableContainerProps = ComponentProps<'div'>;

/** The card around a table of tiles and its toolbar, selection bar and footer. */
export function TableContainer({ className, ...props }: TableContainerProps) {
  return (
    <div
      {...props}
      className={cn(
        '@container flex w-full min-w-0 flex-col rounded-xl bg-surface-raised p-surface shadow-soft-4',
        // The card's edge, where forced colours drop its shadow.
        'outline-hidden',
        className,
      )}
    />
  );
}

export interface TableToolbarProps extends Omit<ComponentProps<'div'>, 'title'> {
  /** The heading over the table, an `h3`. */
  title: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
}

/** The title, with search and actions as children. They wrap under it when narrow. */
export function TableToolbar({
  title,
  description,
  className,
  children,
  ...props
}: TableToolbarProps) {
  return (
    <div
      {...props}
      className={cn(
        'flex flex-wrap items-center gap-3 pt-1 pb-4 ps-4 @max-md:px-1 @max-md:pb-3',
        className,
      )}
    >
      <div className="flex min-w-48 flex-1 flex-col gap-1 wrap-anywhere">
        <h3 className="text-heading-h4 text-text">{title}</h3>
        {description ? <p className="text-body-sm text-text-muted">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

export interface TableFooterProps extends ComponentProps<'div'> {
  /**
   * "Showing 4 of 24 members". Screen readers hear it when it changes. Pass `''`
   * while there is nothing to say yet, to keep its place.
   */
  summary?: ReactNode;
}

/** Slides what follows the summary from where it was before the summary took its place. */
function useMakingRoom(made: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const before = useRef<Map<HTMLElement, { x: number; y: number }>>(null);
  const was = useRef(made);
  const others = () =>
    Array.from(ref.current?.children ?? [], (child) => child as HTMLElement).filter(
      (child) => child.getAttribute('role') !== 'status',
    );
  // Read at the last moment, while the footer is still laid out without it.
  const measure = () => {
    if (was.current) return;
    before.current = new Map(
      others().map((child) => [child, { x: child.offsetLeft, y: child.offsetTop }]),
    );
  };

  useLayoutEffect(() => {
    if (!made || was.current) return;
    was.current = true;
    if (prefersReducedMotion()) return;
    for (const child of others()) {
      const from = before.current?.get(child);
      if (!from || typeof child.animate !== 'function') continue;
      const x = from.x - child.offsetLeft;
      const y = from.y - child.offsetTop;
      if (!x && !y) continue;
      child.animate(
        [{ translate: `${x}px ${y}px` }, { translate: '0 0' }],
        motionTiming(child, 'base', 'standard'),
      );
    }
  });

  return { ref, measure };
}

/** Holds a summary and, as children, the pagination. */
export function TableFooter({ summary, className, children, ref, ...props }: TableFooterProps) {
  // Once there has been a summary its place stays, or the rest would jump.
  const given = summary !== undefined && summary !== null && summary !== false;
  const [kept, setKept] = useState(given);
  if (given && !kept) setKept(true);
  const room = useMakingRoom(kept);
  useImperativeHandle(ref, () => room.ref.current as HTMLDivElement, [room.ref]);

  return (
    <div
      {...props}
      ref={room.ref}
      className={cn('relative flex flex-wrap items-center justify-center gap-1 pt-3', className)}
    >
      <BeforeUpdate take={room.measure} />
      {/* There before it has anything to say, or it is not announced. */}
      <div
        role="status"
        className={cn(
          'ps-4 text-body-sm wrap-anywhere text-text-muted',
          // Out of the way until then, at full width: its text never grows from nothing.
          // Clipped while it narrows to its place, so it never covers the rest.
          kept
            ? 'min-w-32 flex-1 [overflow-clip-margin:4px] [overflow:clip]'
            : 'absolute inset-x-0',
        )}
      >
        {/* A new text fades in over the old one. */}
        <CrossFade id={contentKey(summary)}>{summary}</CrossFade>
      </div>
      {children}
    </div>
  );
}
